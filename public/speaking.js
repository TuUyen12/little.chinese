import { sentenceBank } from './content.js';
import { icon } from './icons.js';
import { pinyinHint } from './pinyin.js';

const roundSize = 8;
const recordingLimit = 18_000;

async function encodeRecording(blob) {
  // Decoding into a 16 kHz context resamples both WebM and MP4 recordings.
  const context = new OfflineAudioContext(1, 1, 16_000);
  const decoded = await context.decodeAudioData(await blob.arrayBuffer());
  const channels = Array.from({ length: decoded.numberOfChannels }, (_, channel) => decoded.getChannelData(channel));
  const pcm = new DataView(new ArrayBuffer(decoded.length * 2));
  for (let i = 0; i < decoded.length; i++) {
    const sample = channels.reduce((sum, channel) => sum + channel[i], 0) / channels.length;
    pcm.setInt16(i * 2, Math.round(Math.max(-1, Math.min(1, sample)) * 32767), true);
  }
  return pcm.buffer;
}

function resultView(result, escape) {
  const labels = { match: 'Khớp', missing: 'Thiếu', different: 'Khác câu mẫu' };
  return `<h3>${result.score}<small>/100</small></h3>
    <p class="muted">Khớp ${result.matched}/${result.total} chữ trong câu mẫu</p>
    <div class="speech-transcript"><strong>Hệ thống nghe được</strong> <span lang="zh-Hans">${escape(result.transcript)}</span></div>${pinyinHint(result.transcript)}
    <ul class="speech-words" aria-label="Đối chiếu từng từ">${result.words.map(word => `
      <li class="speech-word speech-word-${word.status}"><b lang="zh-Hans">${escape(word.expected)}</b>${pinyinHint(word.expected)}
        <span>${labels[word.status]}${word.status === 'different' && word.heard ? ` <span lang="zh-Hans">(${escape(word.heard)})</span>${pinyinHint(word.heard)}` : ''}</span></li>`).join('')}</ul>
    ${result.extra ? `<p>Nghe thêm <b lang="zh-Hans">${escape(result.extra)}</b>${pinyinHint(result.extra)}</p>` : ''}
    <p class="muted">Điểm dựa trên mức khớp của bản nhận dạng với câu mẫu.</p>`;
}

export function mountSpeaking(container, { level, escape, saveProgress, showToast, button }) {
  const bank = sentenceBank(level);
  const groups = Array.from({ length: Math.ceil(bank.length / roundSize) }, (_, number) =>
    bank.slice(number * roundSize, (number + 1) * roundSize));
  let group = 0, index = 0, recorder, stream, clipUrl, timer, pendingCheck, pcm, revision = 0;
  const endpoint = action => `/api/speaking/${action}?level=${level}&index=${group * roundSize + index}`;
  const isCurrent = token => token === revision && container.isConnected;

  function release() {
    revision++;
    clearTimeout(timer);
    pendingCheck?.abort();
    container.querySelector('[data-speech-sample]')?.pause();
    container.querySelector('[data-speech-recording]')?.pause();
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach(track => track.stop());
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    recorder = stream = clipUrl = pendingCheck = pcm = undefined;
  }

  function draw() {
    const prompts = groups[group];
    const sample = prompts[index];
    container.innerHTML = `<div class="library-controls"><label><span class="visually-hidden">Chọn nhóm câu</span>
      <select data-speech-group>${groups.map((rows, number) =>
        `<option value="${number}" ${number === group ? 'selected' : ''}>Câu ${number * roundSize + 1}–${number * roundSize + rows.length}</option>`).join('')}</select>
      </label><p class="muted">${bank.length} câu mẫu HSK ${level}</p></div>
      <article class="panel panel-pad speaking-card">
      <span class="muted">Câu ${index + 1}/${prompts.length} trong nhóm</span>
      <h2 lang="zh-Hans">${escape(sample.text)}</h2>${pinyinHint(sample.text)}<p>${escape(sample.vietnamese)}</p>
      <div class="speaking-controls">
        <button type="button" data-speech="listen" class="button secondary">${icon('volume', 20)} Nghe mẫu</button>
        <button type="button" data-speech="slow" class="button secondary">Nghe chậm</button>
        <button type="button" data-speech="record" class="button primary">${icon('mic', 20)} <span>Thu âm và chấm</span></button>
      </div>
      <audio data-speech-sample preload="none" hidden src="${endpoint('sample')}"></audio>
      <audio data-speech-recording controls hidden aria-label="Nghe lại bản thu"></audio>
      <p role="status" data-speech-status class="muted"></p>
      <button type="button" data-speech="retry" class="button secondary" hidden>Chấm lại bản thu</button>
      <section class="speech-result" aria-label="Kết quả luyện nói" data-speech-result hidden></section></article>
      <div class="lesson-footer"><button type="button" data-speech="prev" class="button secondary" ${index === 0 ? 'disabled' : ''}>Câu trước</button>
      <button type="button" data-speech="next" class="button primary">${index + 1 === prompts.length ? 'Lưu hoạt động' : 'Câu tiếp theo'} ${icon('arrow', 18)}</button></div>`;
  }

  async function checkRecording(token, status) {
    const retry = container.querySelector('[data-speech="retry"]');
    const result = container.querySelector('[data-speech-result]');
    const request = new AbortController();
    const timeout = setTimeout(() => request.abort(), 90_000);
    pendingCheck = request;
    retry.hidden = true;
    status.textContent = 'Đang nhận dạng và chấm bản thu…';
    try {
      const response = await fetch(endpoint('check'), {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: pcm,
        signal: request.signal,
      });
      const data = await response.json();
      if (!isCurrent(token)) return;
      if (!response.ok) {
        status.textContent = data.error;
        retry.hidden = response.status < 429;
        return;
      }
      result.innerHTML = resultView(data, escape);
      result.hidden = false;
      status.textContent = `Đã chấm. Bạn đạt ${data.score}/100 điểm.`;
      pcm = undefined;
    } catch {
      if (!isCurrent(token)) return;
      status.textContent = 'Kết nối chấm điểm bị gián đoạn. Bạn có thể chấm lại bản thu.';
      retry.hidden = false;
    } finally {
      clearTimeout(timeout);
      if (pendingCheck === request) pendingCheck = undefined;
    }
  }

  async function record(control, status) {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.OfflineAudioContext) {
      status.textContent = 'Trình duyệt này chưa hỗ trợ thu âm. Hãy mở trang bằng trình duyệt khác để luyện nói.';
      return;
    }
    if (recorder?.state === 'recording') return recorder.stop();
    release();
    const token = revision;
    const playback = container.querySelector('[data-speech-recording]');
    const result = container.querySelector('[data-speech-result]');
    const retry = container.querySelector('[data-speech="retry"]');
    const listenControls = container.querySelectorAll('[data-speech="listen"], [data-speech="slow"]');
    const label = control.querySelector('span');
    playback.hidden = result.hidden = retry.hidden = true;
    playback.removeAttribute('src');
    control.disabled = true;
    status.textContent = 'Đang mở micrô…';
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      if (!isCurrent(token)) {
        microphone.getTracks().forEach(track => track.stop());
        return;
      }
      stream = microphone;
      recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.addEventListener('dataavailable', event => chunks.push(event.data));
      recorder.addEventListener('error', () => {
        if (!isCurrent(token)) return;
        release();
        listenControls.forEach(button => { button.disabled = false; });
        label.textContent = 'Thu lại';
        control.disabled = false;
        status.textContent = 'Thu âm bị gián đoạn. Hãy thử lại.';
      });
      recorder.addEventListener('stop', async () => {
        if (!isCurrent(token)) return;
        clearTimeout(timer);
        microphone.getTracks().forEach(track => track.stop());
        listenControls.forEach(button => { button.disabled = false; });
        control.disabled = true;
        label.textContent = 'Thu lại';
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType });
          clipUrl = URL.createObjectURL(blob);
          playback.src = clipUrl;
          playback.hidden = false;
          status.textContent = 'Đang chuẩn bị bản thu…';
          const audio = await encodeRecording(blob);
          if (!isCurrent(token)) return;
          pcm = audio;
          await checkRecording(token, status);
        } catch {
          if (isCurrent(token)) status.textContent = 'Chưa đọc được bản thu. Hãy nói lại và chờ một chút trước khi dừng.';
        } finally {
          if (isCurrent(token)) control.disabled = false;
        }
      });
      container.querySelector('[data-speech-sample]').pause();
      recorder.start();
      timer = setTimeout(() => { if (recorder?.state === 'recording') recorder.stop(); }, recordingLimit);
      listenControls.forEach(button => { button.disabled = true; });
      label.textContent = 'Dừng và chấm';
      status.textContent = 'Đang thu âm. Hãy đọc câu mẫu rồi bấm Dừng và chấm.';
    } catch (error) {
      if (!isCurrent(token)) return;
      release();
      status.textContent = error.name === 'NotAllowedError'
        ? 'Hãy cấp quyền micrô cho trang rồi thử lại.' : 'Chưa mở được micrô. Hãy kiểm tra thiết bị rồi thử lại.';
    } finally {
      control.disabled = false;
    }
  }

  container.addEventListener('change', event => {
    if (!event.target.matches('[data-speech-group]')) return;
    release();
    group = Number(event.target.value);
    index = 0;
    draw();
    container.querySelector('[data-speech-group]').focus();
  });
  container.addEventListener('click', async event => {
    const control = event.target.closest('[data-speech]');
    if (!control) return;
    const action = control.dataset.speech;
    const status = container.querySelector('[data-speech-status]');
    if (action === 'listen' || action === 'slow') {
      const sample = container.querySelector('[data-speech-sample]');
      container.querySelector('[data-speech-recording]').pause();
      sample.playbackRate = action === 'slow' ? .75 : 1;
      sample.currentTime = 0;
      try { await sample.play(); }
      catch (error) { if (error.name !== 'AbortError' && status.isConnected) status.textContent = 'Chưa phát được giọng mẫu. Hãy thử lại.'; }
      return;
    }
    if (action === 'record') return record(control, status);
    if (action === 'retry') {
      const recordButton = container.querySelector('[data-speech="record"]');
      recordButton.disabled = true;
      await checkRecording(revision, status);
      recordButton.disabled = false;
      return;
    }
    const prompts = groups[group];
    if (action === 'next' && index === prompts.length - 1) {
      const token = revision;
      control.disabled = true;
      try {
        await saveProgress();
        if (!isCurrent(token)) return;
        release();
        container.innerHTML = `<section class="panel result-card"><span class="result-icon">${icon('check', 28)}</span><h2>Đã lưu hoạt động luyện nói</h2>
          <p class="muted">Bạn đã đi qua ${prompts.length} câu mẫu.</p>
          <div class="result-actions">${button('Về trang luyện tập', '/luyen-tap', 'secondary')}
          ${group + 1 < groups.length ? '<button type="button" data-speech="more" class="button primary">Nhóm câu tiếp theo</button>' : ''}</div></section>`;
      } catch (error) { showToast(error.message); }
      finally { control.disabled = false; }
      return;
    }
    release();
    if (action === 'more') { group++; index = 0; }
    else index += action === 'next' ? 1 : -1;
    draw();
  });
  draw();
  return release;
}
