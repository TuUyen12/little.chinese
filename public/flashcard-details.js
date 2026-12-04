import { practiceExampleFor, vocabulary, wordById } from './content.js';
import { flashExamples } from './flashcard-examples.js';

const cedictSource = 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict';
const radicalSource = 'https://www.unicode.org/reports/tr38/#kRSUnicode';
const shapeSource = 'https://github.com/skishore/makemeahanzi#dictionary-data';
const moeLove = 'https://dict.concised.moe.edu.tw/dictView.jsp?ID=39542&la=0&powerMode=0';
let dictionary;
let loading;
let unavailable = false;

export function loadFlashDictionary() {
  if (!loading) {
    loading = Promise.all(['/flashcard-cedict.json', '/flashcard-hanzi.json'].map(async path => {
      const response = await fetch(path);
      if (!response.ok) throw Error('Chưa tải được dữ liệu từ điển.');
      return response.json();
    })).then(([words, characters]) => {
      dictionary = { words, characters };
      unavailable = false;
    }).catch(error => {
      unavailable = true;
      loading = undefined;
      throw error;
    });
  }
  return loading;
}

const usageNotes = new Map(Object.entries({
  爱: 'Dùng với người, vật hoặc hoạt động mà mình yêu thích. Trước một động từ, 爱 cũng có thể nói về thói quen, như 爱忘事 (hay quên việc).',
  吧: 'Đọc nhẹ ba khi đứng cuối câu. Dùng để gợi ý, rủ rê hoặc làm lời nói bớt trực tiếp.',
  爸爸: 'Âm đầu bà có thanh 4. Âm ba thứ hai đọc nhẹ trong cách nói thông dụng.',
  妈妈: 'Âm đầu mā có thanh 1. Âm ma thứ hai đọc nhẹ trong cách nói thông dụng.',
  半: 'Trong cách nói giờ, đặt sau 点 để chỉ 30 phút, như 七点半 (bảy giờ rưỡi). 一半 có nghĩa là một nửa.',
  本: 'Trong bài này, 本 là lượng từ đứng giữa số và sách hoặc vở. Chữ này còn có nghĩa gốc, vốn hoặc bản thân trong những cách dùng khác.',
  边: 'Đặt sau danh từ để nói bên cạnh hoặc mép, như 窗边 (bên cửa sổ). Cũng dùng trong 这边 (bên này).',
  病: 'Có thể là danh từ chỉ bệnh hoặc động từ chỉ việc bị bệnh. Cụm 生病 thường dùng để nói ai đó bị ốm.',
  不: 'Dùng để phủ định thói quen, ý muốn hoặc tính chất. Trước một âm thanh 4, bù thường đổi thành bú khi nói.',
  不客气: 'Lời đáp lịch sự khi ai đó cảm ơn. Âm 不 chuyển thành bú trước kè.',
  不要: 'Trước động từ, có thể dùng để bảo ai đó đừng làm gì. Trước danh từ, có thể diễn đạt không muốn thứ đó.',
  菜: 'Có thể chỉ rau hoặc món ăn đã chế biến. Dựa vào ngữ cảnh, 买菜 thường là đi mua thức ăn để nấu.',
  的: 'Đọc nhẹ de trong cách dùng này. Nối người sở hữu hoặc phần bổ nghĩa với danh từ ở sau.',
  第: 'Đặt trước số để tạo số thứ tự, như 第一 (thứ nhất).',
  点: 'Sau số, 点 chỉ giờ trên đồng hồ. 一点儿 là một cách nói lượng nhỏ.',
  都: 'Đặt trước động từ hoặc tính từ để nói tất cả chủ thể đã nhắc đến đều như vậy. Cách đọc của bài này là dōu.',
  读书: 'Có thể là đọc sách hoặc theo học. Câu ví dụ dùng nghĩa theo học.',
  对: 'Dùng để nói một câu trả lời đúng. Trong cấu trúc 对某人, nó có thể mang nghĩa đối với ai đó.',
  多: 'Có thể chỉ nhiều hoặc đứng trước tính từ để hỏi mức độ, như 多大 (bao lớn, bao nhiêu tuổi).',
  多少: 'Dùng để hỏi số lượng hoặc giá, chẳng hạn 多少钱 (bao nhiêu tiền).',
  二: 'Thường dùng khi đếm, đọc số hoặc nói thứ tự. Trước nhiều lượng từ, cách dùng thông thường là 两, như 两本书.',
  饭: 'Có thể chỉ cơm đã nấu hoặc cả bữa ăn. 吃饭 có thể dịch là ăn cơm hoặc dùng bữa.',
  给: 'Khi là động từ, 给 nghĩa là đưa hoặc cho. Trước người nhận, 给 còn có thể dẫn đối tượng nhận một hành động.',
  还: 'Đọc hái khi mang nghĩa vẫn, còn hoặc cũng. Nghĩa trả lại thường đọc huán.',
  好: 'Đọc hǎo khi nói tốt, khỏe hoặc ổn. Cách đọc hào dùng trong các từ như 爱好 (sở thích).',
  号: 'Đọc hào khi chỉ số hoặc ngày trong tháng, ví dụ 八号 (ngày tám).',
  会: 'Trước động từ, có thể nói về kỹ năng đã học được hoặc dự đoán một việc sẽ xảy ra.',
  几: 'Dùng để hỏi một số lượng thường nhỏ, chẳng hạn 几个人. Cũng có thể mang nghĩa vài.',
  家: 'Có thể chỉ nhà hoặc gia đình. Trong 一家公司, 家 là lượng từ dùng cho doanh nghiệp.',
  件: 'Lượng từ cho quần áo hoặc sự việc, chẳng hạn 一件衣服 và 一件事.',
  可以: 'Dùng để nói có thể hoặc được phép, chẳng hạn khi hỏi xin chỗ ngồi.',
  口: 'Ngoài nghĩa miệng, 口 còn là lượng từ để đếm số người trong gia đình.',
  块: 'Có thể chỉ một miếng hoặc khối. Trong khẩu ngữ về tiền, 块 thường tương đương với 元 (tệ).',
  了: 'Đọc nhẹ le trong cách dùng này. Sau động từ, thường đánh dấu sự việc đã xảy ra. Cuối câu, có thể báo tình huống đã thay đổi.',
  两: 'Thường dùng trước lượng từ, như 两个人 (hai người). 二 dùng khi đọc chữ số hoặc trong số thứ tự.',
  吗: 'Đọc nhẹ ma ở cuối câu. Biến câu trần thuật thành câu hỏi có hoặc không.',
  们: 'Đọc nhẹ men. Hậu tố số nhiều cho đại từ và một số danh từ chỉ người, như 我们 và 老师们.',
  呢: 'Đọc nhẹ ne. Sau chủ đề đã biết, 呢 có thể dùng để hỏi tiếp, như 你呢 (còn bạn thì sao).',
  那里: 'Nghĩa là ở đó. Chữ đầu 那 đọc nà và chỉ một nơi đã biết hoặc ở xa.',
  哪里: 'Nghĩa là ở đâu. Chữ đầu 哪 đọc nǎ trong câu hỏi.',
  您: 'Cách xưng hô lịch sự, tương ứng với 你 trong ngữ cảnh trang trọng.',
  上: 'Có thể đứng sau danh từ để nói phía trên, hoặc làm động từ với nghĩa lên hay tham gia một hoạt động.',
  谁: 'Hai cách đọc shéi và shuí đều dùng để hỏi ai. Shéi thường gặp trong hội thoại.',
  他: 'Đọc tā, cùng âm với 她 và 它. Chữ 他 thường chỉ nam hoặc người chưa xác định giới trong một số ngữ cảnh.',
  她: 'Đọc tā, cùng âm với 他 và 它. Chữ 她 chỉ người nữ.',
  它: 'Đọc tā, cùng âm với 他 và 她. Chữ 它 thường chỉ vật hoặc động vật.',
  想: 'Trước động từ, thường diễn đạt điều muốn làm. Trong ngữ cảnh khác, có thể là nghĩ hoặc nhớ ai.',
  一: 'Khi đọc riêng, 一 đọc yī. Trong lời nói, thanh có thể đổi theo âm tiết kế tiếp.',
  一下: 'Đặt sau động từ để nói làm một lát, một chút hoặc làm cho lời nhờ nhẹ hơn.',
  一点儿: 'Dùng để nói một lượng nhỏ. Đuôi 儿 tạo âm cuốn lưỡi, viết r trong pinyin diǎnr.',
  面条儿: 'Đuôi 儿 làm âm cuối cuốn lưỡi, viết r trong pinyin tiáor. 面条 và 面条儿 đều chỉ mì sợi.',
  好玩儿: 'Đuôi 儿 làm âm cuối cuốn lưỡi, viết r trong pinyin wánr. Từ này khen một hoạt động hoặc đồ chơi thú vị.',
  有点儿: 'Thường đặt trước tính từ, chẳng hạn 有点儿冷 (hơi lạnh). 一点儿 thường đứng trước danh từ khi chỉ một lượng nhỏ.',
  再: 'Dùng cho việc lặp lại ở hiện tại hoặc tương lai. Trong 请再说一遍, người nói nhờ lặp lại một lần.',
  在: 'Có thể chỉ vị trí của người hay vật. Trước động từ, 在 còn có thể đánh dấu hành động đang diễn ra.',
  只: 'Đọc zhī khi làm lượng từ, như 一只猫. Đọc zhǐ khi mang nghĩa chỉ, chỉ có.',
}));
const glosses = new Map();
for (const word of vocabulary) {
  if (Array.from(word.han).length === 1 && (word.official || !glosses.has(word.han))) glosses.set(word.han, word.meaning);
}
const characterGlosses = '东 đông;中 giữa, trung tâm;为 làm, vì tùy cách đọc;么 trợ từ trong từ hỏi;习 học, luyện;亮 sáng;什 thành phần trong 什么;今 hiện tại, nay;以 dùng, theo, lấy;休 nghỉ;作 làm, sáng tác;便 thuận tiện, hoặc rẻ trong 便宜;候 đợi, thời điểm trong 时候;儿 con, hậu tố cuốn lưỡi;先 trước;公 chung, công;关 đóng, liên quan;兴 phát triển, vui tùy cách đọc;决 quyết định;准 chuẩn, cho phép;出 ra ngoài;办 làm, xử lý;加 thêm;动 chuyển động;包 gói, bao;化 biến đổi;医 chữa bệnh, y;午 buổi trưa;参 tham gia, sâm tùy cách đọc;友 bạn;变 thay đổi;可 có thể, được phép;司 phụ trách;同 cùng, giống;名 tên;哥 anh trai;商 buôn bán, thương mại;喜 vui, thích;城 thành, thành phố;士 người, sĩ;备 chuẩn bị;奶 sữa;妈 mẹ;妹 em gái;始 bắt đầu;姐 chị gái;子 con, hạt, hậu tố danh từ;孩 trẻ con;定 định, xác định;宜 thích hợp;客 khách;容 chứa, dung mạo;工 việc, lao động;已 đã;市 chợ, thành phố;师 thầy, người có chuyên môn;常 thường, thông thường;床 giường;弟 em trai;当 làm, giữ vai trò, đương lúc;影 bóng, hình ảnh;得 đạt được, hoặc trợ từ tùy cách đọc;怎 sao, thế nào;息 nghỉ, hơi thở, tin tức;意 ý, ý định;房 nhà, phòng;手 tay;打 đánh, làm hoặc gọi tùy cụm;据 dựa vào, căn cứ;提 nâng, đề cập;文 chữ viết, văn;时 lúc, thời gian;明 sáng, rõ;易 dễ, thay đổi;星 sao;昨 hôm qua;朋 bạn;服 quần áo, phục, dùng thuốc;期 kỳ, thời hạn;机 máy, cơ hội;条 dải, điều khoản;杯 cốc, lượng từ chất lỏng;果 quả, kết quả;校 trường;样 kiểu, dáng;根 rễ, gốc;桌 bàn;椅 ghế;欢 vui;正 thẳng, đúng, đang;气 khí, hơi;汉 người Hán, tiếng Hán;没 không, chưa khi đọc méi;法 luật, cách;泳 bơi;游 đi đây đó, bơi;漂 trôi hoặc tẩy tùy cách đọc;火 lửa;然 như vậy, hậu tố trong một số từ;爸 bố;牛 bò, trâu tùy ngữ cảnh;现 hiện ra, hiện tại;班 lớp, ca;生 sinh, sống;电 điện;白 trắng, rõ;知 biết;租 thuê;算 tính, tính toán;米 gạo;系 liên hệ, hệ;经 qua, trải qua, kinh;老 già, lâu năm;脑 não;舞 múa;苹 thành phần trong 苹果 (táo);蛋 trứng;衣 áo, quần áo;西 tây;视 nhìn, xem;觉 cảm thấy hoặc giấc ngủ tùy cách đọc;解 cởi, giải, hiểu;认 nhận, nhận ra;识 biết, nhận ra;话 lời nói;语 lời, ngôn ngữ;谢 cảm ơn, từ chối lịch sự;起 đứng lên, bắt đầu;超 vượt, siêu;跳 nhảy;运 vận chuyển, vận động;道 đường, cách;重 nặng hoặc lặp lại tùy cách đọc;钟 đồng hồ, chuông;间 giữa, khoảng, gian;附 kề, gắn;院 sân, viện;非 không, phi;面 mặt, phía, bột hoặc mì tùy cụm;题 đề, câu hỏi;飞 bay;饺 bánh sủi cảo;鸡 gà';
for (const entry of characterGlosses.split(';')) {
  if (!glosses.has(entry[0])) glosses.set(entry[0], entry.slice(2));
}

function source(url, name) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;
}

function characterDetails(han, escape) {
  const data = dictionary?.characters[han];
  const radical = !data?.radical.length ? 'Chưa xác minh' : `<span lang="zh-Hans">${escape(data.radical.join(' / '))}</span>`;
  const parts = !data?.parts.length ? 'Nguồn cấu tạo chưa ghi cách tách cho chữ này' : `<span lang="zh-Hans">${escape(data.parts.join(' + '))}</span>`;
  return `<div class="flash-char"><strong lang="zh-Hans">${han}</strong><div>
    ${data?.pinyin?.length ? `<div>Âm tra riêng <b>${escape(data.pinyin.join(', '))}</b></div>` : ''}
    ${glosses.has(han) ? `<div>${escape(glosses.get(han))}</div>` : data?.definition ? `<div lang="en">${escape(data.definition)}</div>` : ''}
    <div>Bộ thủ tra cứu ${radical}</div><div>Thành phần mặt chữ ${parts}</div>
  </div></div>`;
}

export function flashDefinition(word, escape, sound) {
  const level = wordById.get(word.id)?.level;
  const example = (level === '1' ? flashExamples.get(word.han) : practiceExampleFor(word)) ?? [word.example, word.translation];
  const references = dictionary?.words[word.han + '|' + word.pinyin];
  const referenceLabel = { 好玩儿: 'CC-CEDICT đối chiếu ở mục 好玩 (hǎowán).', 面条儿: 'CC-CEDICT đối chiếu ở mục 面条 (miàntiáo).',
    一点儿: 'CC-CEDICT đối chiếu ở mục 一点 (yīdiǎn).', 那里: 'CC-CEDICT ghi cách đọc nàli với âm nhẹ cuối.' }[word.han];
  const notes = level === '1' ? usageNotes.get(word.han) : undefined;
  const glyphs = [...new Set(Array.from(word.han).filter(char => /\p{Script=Han}/u.test(char)))];
  const mdbgEntry = 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=' + encodeURIComponent(word.han);
  return `<div class="flash-definition">
    <h2>${escape(word.meaning)}</h2>
    <p class="flash-reading"><span lang="zh-Hans">${escape(word.han)}</span> <b>${escape(word.pinyin)}</b> <span>${escape(word.pos)}</span></p>
    ${notes ? `<p class="flash-usage">${textWithPinyin(notes)}</p>` : ''}
    ${example[0] ? `<div class="flash-example"><strong lang="zh-Hans">${escape(example[0])}</strong> ${sound(example[0], 'Nghe câu ví dụ')}${pinyinHint(example[0])}<p>${escape(example[1])}</p></div>` : ''}
    <details class="flash-dictionary"><summary>Nghĩa tham khảo và cấu tạo chữ</summary>
      <div class="flash-dict-content">
        <div><h3>Nghĩa Anh theo CC-CEDICT</h3>
          ${referenceLabel ? `<p class="muted">${referenceLabel}</p>` : ''}
          ${references ? `<ul lang="en">${references.map(gloss => `<li>${escape(gloss)}</li>`).join('')}</ul>` :
            `<p class="muted">${dictionary ? 'Chưa xác minh được mục từ khớp cách đọc này trong bản dữ liệu.' : unavailable ? 'Chưa tải được dữ liệu đối chiếu.' : 'Đang tải dữ liệu đối chiếu…'}</p>`}</div>
        <div><h3>Giải thích từng chữ</h3><p class="muted">Bộ thủ dùng để tra cứu. Thành phần mô tả hình chữ hiện đại. Ngữ nguyên chưa được đối chiếu ở đây.</p>${glyphs.map(han => characterDetails(han, escape)).join('')}</div>
        <p class="flash-sources">Nguồn tra cứu ${source(mdbgEntry, 'MDBG / CC-CEDICT')}, ${source(radicalSource, 'Unicode Unihan')}, ${source(shapeSource, 'Make Me a Hanzi')}${word.han === '爱' ? ', ' + source(moeLove, 'Từ điển Bộ Giáo dục Đài Loan (愛)') : ''}. ${source(cedictSource, 'Giấy phép dữ liệu CC-CEDICT')}.</p>
      </div>
    </details>
  </div>`;
}

import { pinyinHint, textWithPinyin } from './pinyin.js';
