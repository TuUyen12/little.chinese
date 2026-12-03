import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import sherpa from 'sherpa-onnx';

const forms = {
  A: [.02,.55,0], B: [.23,.72,.38], C: [.49,.83,.51],
  D: [.84,.84,.45], E: [.51,.38,.3], F: [.31,.13,.09],
  G: [.13,.65,.85], H: [.4,.65,.52], X: [0,.5,0],
};
const seconds = value => Number(value.toFixed(3));

export function mouthAt(turn, t) {
  const relative = t - turn.voiceStart;
  const index = turn.mouth.findIndex(cue => relative >= cue.start && relative < cue.end);
  const cue = turn.mouth[index];
  if (!cue) return { open: 0, width: .5, teeth: 0 };
  const shape = forms[cue.value];
  const previous = forms[turn.mouth[index-1]?.value ?? 'X'];
  const blend = Math.min(1, (relative - cue.start) / .044);
  const [open,width,teeth] = shape.map((value,i) => previous[i] + (value - previous[i]) * blend);
  return { open,width,teeth };
}

function trim(samples, rate) {
  const threshold = .011;
  const head = samples.findIndex(sample => Math.abs(sample) > threshold);
  const tail = samples.findLastIndex(sample => Math.abs(sample) > threshold);
  if (head<0 || tail-head<rate*.22) throw new Error('Synthesized line contains too little speech');
  const padded = samples.slice(Math.max(0,head-Math.round(rate*.065)), tail+Math.round(rate*.061));
  let power=0, peak=0;
  for (const value of padded) {
    power += value*value;
    peak = Math.max(peak,Math.abs(value));
  }
  const gain=Math.min(14,.117/Math.sqrt(power/padded.length),.91/peak);
  return padded.map(value=>value*gain);
}

function wave(path,samples,rate) {
  const pcm=Buffer.alloc(44+samples.length*2);
  pcm.write('RIFF',0); pcm.writeUInt32LE(pcm.length-8,4); pcm.write('WAVEfmt ',8);
  pcm.writeUInt32LE(16,16); pcm.writeUInt16LE(1,20); pcm.writeUInt16LE(1,22);
  pcm.writeUInt32LE(rate,24); pcm.writeUInt32LE(rate*2,28);
  pcm.writeUInt16LE(2,32); pcm.writeUInt16LE(16,34); pcm.write('data',36);
  pcm.writeUInt32LE(samples.length*2,40);
  for(let i=0;i<samples.length;i++) pcm.writeInt16LE(Math.round(samples[i]*32767),44+i*2);
  writeFileSync(path,pcm);
}

export function buildSpeech(episode, cast, tools, folder) {
  const engine=sherpa.createOfflineTts({
    offlineTtsModelConfig:{
      offlineTtsKokoroModelConfig:{
        model:join(tools.model,'model.int8.onnx'), voices:join(tools.model,'voices.bin'),
        tokens:join(tools.model,'tokens.txt'),
        lexicon:['lexicon-us-en.txt','lexicon-zh.txt'].map(file=>join(tools.model,file)).join(','),
      },
      numThreads:1, provider:'cpu',
    },
    ruleFsts:['phone-zh.fst','date-zh.fst','number-zh.fst'].map(file=>join(tools.model,file)).join(','),
    maxNumSentences:1,
  });
  const rate=engine.sampleRate;
  const starts=tools.sourceDuration?episode.referenceTiming.voiceStarts:null;
  let cursor=Math.round(episode.opening*rate);
  const clips=[];
  try {
    for(const [index, turn] of episode.turns.entries()) {
      const actor=cast[turn.actor];
      const synthesize=speed=>{
        const audio=engine.generateWithConfig(turn.han,{sid:actor.voice,speed,silenceScale:.27});
        if(audio.sampleRate!==rate) throw new Error('Dialogue audio sample rate changed');
        return trim(audio.samples,rate);
      };
      const baseSpeed=starts?1.05:.95;
      let samples=synthesize(baseSpeed);
      const speechStart=starts?Math.round(starts[index]*rate):cursor+Math.round(rate*.1);
      if (starts) {
        const windowEnd=starts[index+1]??tools.sourceDuration;
        const limit=Math.floor((windowEnd-starts[index]-.25)*rate);
        if (samples.length>limit) samples=synthesize(baseSpeed*samples.length/limit+.045);
        if (samples.length>limit) throw new Error('Line '+(index+1)+' exceeds its reference clip slot');
      }
      const speechEnd=speechStart+samples.length;
      const capEnd=speechEnd+Math.round(rate*.17);
      const clipPath=join(folder,'line-'+(index+1)+'.wav');
      const cuePath=join(folder,'line-'+(index+1)+'.json');
      wave(clipPath,samples,rate);
      let mouthCues=[];
      if (!starts) {
        const recognitionPath=join(folder,'line-'+(index+1)+'-16k.wav');
        execFileSync(tools.ffmpeg,['-v','error','-y','-i',clipPath,'-ar','16000',recognitionPath],{encoding:'utf8',windowsHide:true});
        // Analyze each voice separately so the listener holds a resting mouth.
        execFileSync(tools.rhubarb,['-r','phonetic','-f','json','--extendedShapes','GHX','-o',cuePath,recognitionPath],{encoding:'utf8',stdio:'pipe',windowsHide:true});
        ({ mouthCues }=JSON.parse(readFileSync(cuePath,'utf8')));
        if(!mouthCues.some(cue=>forms[cue.value]?.[0]>=.23)) throw new Error('No speaking mouth shapes for line '+(index+1));
      }
      clips.push({
        samples,speechStart,
        turn:{...turn,start:seconds(starts?starts[index]-.08:cursor/rate),end:seconds(capEnd/rate),
          voiceStart:speechStart/rate,voiceEnd:speechEnd/rate,mouth:mouthCues},
      });
      cursor=capEnd+Math.round(rate*.28);
    }
  } finally {
    engine.free();
  }
  const duration=tools.sourceDuration??seconds(cursor/rate+episode.closing);
  const combined = new Float32Array(Math.round(duration*rate));
  for(const clip of clips) combined.set(clip.samples,clip.speechStart);
  const audio=join(folder,'dialogue.wav');
  wave(audio,combined,rate);
  return {audio,duration,turns:clips.map(clip=>clip.turn)};
}
