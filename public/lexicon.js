import { vocabulary } from './content.js';

const entries = new Map();
for (const word of [...vocabulary.filter(word => word.official), ...vocabulary.filter(word => !word.official)]) {
  const variants = entries.get(word.han) ?? [];
  if (!variants.length || (word.official && !variants.some(item => item.pinyin === word.pinyin && item.pos === word.pos && item.meaning === word.meaning))) {
    variants.push(word);
    entries.set(word.han, variants);
  }
}

const extraWords = [
  ['比如', 'bǐrú', 'động từ', 'ví dụ như'], ['班', 'bān', 'danh từ', 'lớp, ca'],
  ['不去', 'bú qù', 'cụm động từ', 'không đi'], ['北京', 'Běijīng', 'danh từ riêng', 'Bắc Kinh'],
  ['办法', 'bànfǎ', 'danh từ', 'cách, biện pháp'], ['比', 'bǐ', 'giới từ', 'so với'],
  ['吧', 'ba', 'trợ từ', 'nhé, chứ'], ['才', 'cái', 'phó từ', 'mới, chỉ mới'],
  ['长', 'cháng', 'tính từ', 'dài'], ['出门', 'chūmén', 'động từ', 'ra ngoài, ra khỏi nhà'],
  ['但是', 'dànshì', 'liên từ', 'nhưng'], ['得', 'de', 'trợ từ', 'đứng trước bổ ngữ'],
  ['电影', 'diànyǐng', 'danh từ', 'phim'], ['对方', 'duìfāng', 'danh từ', 'đối phương'],
  ['多', 'duō', 'tính từ', 'nhiều'], ['还', 'hái', 'phó từ', 'vẫn, còn'],
  ['敢', 'gǎn', 'động từ', 'dám'], ['过', 'guo', 'trợ từ', 'chỉ trải nghiệm từng có'],
  ['还是', 'háishi', 'phó từ, liên từ', 'vẫn, hay là'], ['很难', 'hěn nán', 'cụm tính từ', 'rất khó'],
  ['活动', 'huódòng', 'danh từ, động từ', 'hoạt động'], ['机场', 'jīchǎng', 'danh từ', 'sân bay'],
  ['件事', 'jiàn shì', 'cụm danh từ', 'việc, chuyện'], ['看法', 'kànfǎ', 'danh từ', 'cách nhìn, quan điểm'],
  ['可以', 'kěyǐ', 'động từ', 'có thể, được phép'], ['离', 'lí', 'giới từ', 'cách (một nơi)'],
  ['每天', 'měitiān', 'cụm danh từ', 'mỗi ngày'], ['明天', 'míngtiān', 'danh từ', 'ngày mai'],
  ['哪条', 'nǎ tiáo', 'cụm đại từ', 'đường hoặc vật dài nào'], ['难', 'nán', 'tính từ', 'khó'],
  ['跑', 'pǎo', 'động từ', 'chạy'], ['认为', 'rènwéi', 'động từ', 'cho rằng'],
  ['如果', 'rúguǒ', 'liên từ', 'nếu'], ['说话', 'shuōhuà', 'động từ', 'nói chuyện'],
  ['水平', 'shuǐpíng', 'danh từ', 'trình độ, mức độ'], ['虽然', 'suīrán', 'liên từ', 'mặc dù'],
  ['所以', 'suǒyǐ', 'liên từ', 'cho nên'], ['太', 'tài', 'phó từ', 'quá'],
  ['条', 'tiáo', 'lượng từ', 'lượng từ cho đường hoặc vật dài'], ['天气预报', 'tiānqì yùbào', 'cụm danh từ', 'dự báo thời tiết'],
  ['挺', 'tǐng', 'phó từ', 'khá, rất'], ['为什么', 'wèishénme', 'đại từ nghi vấn', 'tại sao'],
  ['往', 'wǎng', 'giới từ', 'hướng về, đi về'], ['下雨', 'xià yǔ', 'cụm động từ', 'trời mưa'],
  ['现在', 'xiànzài', 'danh từ', 'bây giờ'], ['想去', 'xiǎng qù', 'cụm động từ', 'muốn đi'],
  ['一起', 'yìqǐ', 'phó từ', 'cùng nhau'], ['因为', 'yīnwèi', 'liên từ', 'bởi vì'],
  ['只要', 'zhǐyào', 'liên từ', 'chỉ cần'], ['这个', 'zhège', 'đại từ', 'cái này, người này'],
  ['这么', 'zhème', 'đại từ', 'như thế này, đến thế'], ['着', 'zhe', 'trợ từ', 'chỉ trạng thái đang tiếp diễn'],
  ['一试', 'yí shì', 'cụm động từ', 'thử một lần'], ['试一试', 'shì yi shì', 'cụm động từ', 'thử xem'],
  ['试', 'shì', 'động từ', 'thử'], ['预报', 'yùbào', 'động từ, danh từ', 'dự báo'],
  ['没', 'méi', 'phó từ', 'chưa, đã không'], ['又', 'yòu', 'phó từ', 'lại, nữa'],
  ['前面', 'qiánmiàn', 'danh từ chỉ vị trí', 'phía trước'], ['后面', 'hòumiàn', 'danh từ chỉ vị trí', 'phía sau'],
  ['已经', 'yǐjīng', 'phó từ', 'đã'], ['可能', 'kěnéng', 'động từ, phó từ', 'có thể, có lẽ'],
  ['比较', 'bǐjiào', 'phó từ, động từ', 'tương đối, so sánh'], ['解决', 'jiějué', 'động từ', 'giải quyết'],
  ['一样', 'yíyàng', 'tính từ', 'giống nhau, như nhau'], ['在家', 'zài jiā', 'cụm động từ', 'ở nhà'],
  ['什么时候', 'shénme shíhou', 'cụm nghi vấn', 'khi nào, lúc nào'],
  ['个人', 'gèrén', 'danh từ', 'cá nhân'], ['喝茶', 'hē chá', 'cụm động từ', 'uống trà'],
  ['喝水', 'hē shuǐ', 'cụm động từ', 'uống nước'], ['很好', 'hěn hǎo', 'cụm tính từ', 'rất tốt, rất khỏe'],
  ['很快', 'hěn kuài', 'cụm tính từ', 'rất nhanh'], ['很大', 'hěn dà', 'cụm tính từ', 'rất lớn'],
  ['面条', 'miàntiáo', 'danh từ', 'mì sợi'], ['好玩', 'hǎowán', 'tính từ', 'vui, thú vị'],
  ['一点', 'yìdiǎn', 'cụm số lượng', 'một chút, một ít'], ['点儿', 'diǎnr', 'lượng từ', 'một chút'],
  ['出租', 'chūzū', 'động từ', 'cho thuê'], ['院', 'yuàn', 'danh từ', 'sân, viện, cơ sở'],
  ['儿', 'ér', 'danh từ, hậu tố', 'con, trẻ; hậu tố cuốn lưỡi'],
  ['样', 'yàng', 'danh từ, lượng từ', 'kiểu, loại, dáng vẻ'],
];
for (const [han, pinyin, part, meaning] of extraWords) {
  const variants = entries.get(han);
  if (!variants) entries.set(han, [{ han, pinyin, pos: part[0].toUpperCase() + part.slice(1), meaning }]);
}

export const findWord = han => entries.get(han.trim())?.[0];
export const dictionaryEntryUrl = han => 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=' + encodeURIComponent(han);

const pronunciationPhrases = {
  '还|hái': '还有', '还|huán': '还书', '长|cháng': '很长', '长|zhǎng': '长大',
  '得|de': '跑得快', '得|dé': '得到', '得|děi': '我得走了', '地|de': '慢慢地走', '地|dì': '地面',
  '只|zhī': '一只猫', '只|zhǐ': '只有', '行|xíng': '不行', '行|háng': '银行',
  '着|zhe': '穿着', '着|zháo': '着火', '着|zhuó': '着陆',
  '了|le': '吃完了', '了|liǎo': '了解', '好|hǎo': '很好', '好|hào': '好奇',
  '教|jiāo': '教汉语', '教|jiào': '教育', '给|gěi': '给我', '给|jǐ': '供给',
  '种|zhǒng': '一种', '种|zhòng': '种菜', '没|méi': '没有', '没|mò': '淹没',
  '空|kōng': '天空', '空|kòng': '有空', '为|wèi': '为了', '为|wéi': '成为',
  '乐|lè': '快乐', '乐|yuè': '音乐', '便|biàn': '方便', '便|pián': '便宜',
  '干|gān': '干杯', '干|gàn': '干活', '转|zhuǎn': '转身', '转|zhuàn': '转圈',
};
export const pronunciationFor = ({ han, pinyin }) => pronunciationPhrases[han + '|' + pinyin] ?? han;

export function lookupWords(selection) {
  const segments = selection.match(/\p{Script=Han}+/gu) ?? [];
  const matches = new Set();
  for (const segment of segments) {
    let remaining = segment;
    while (remaining) {
      const chars = Array.from(remaining);
      let size = Math.min(chars.length, 10);
      while (size > 0 && !entries.has(chars.slice(0, size).join(''))) size--;
      if (size) matches.add(chars.slice(0, size).join(''));
      remaining = chars.slice(size || 1).join('');
    }
  }
  return [...matches].flatMap(han => entries.get(han));
}

