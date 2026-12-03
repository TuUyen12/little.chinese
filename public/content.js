import { hsk1 } from './hsk1.js';
import { hsk23 } from './hsk23.js';
import { examSituations } from './exam-hsk23.js';
import { extraExamSituations } from './exam-practice.js';
import { exerciseSentences } from './exercise-sentences.js';
import { hsk2Extra } from './exercise-hsk2-extra.js';
import { hsk3Extra } from './exercise-hsk3-extra.js';
import { extraGrammarLessons } from './grammar-lessons.js';
import { flashExamples } from './flashcard-examples.js';

export const levels = [
  { id: '1', name: 'HSK 1', title: 'Bắt đầu từ cơ bản', description: 'Chào hỏi, gia đình và sinh hoạt hằng ngày.', color: 'orange' },
  { id: '2', name: 'HSK 2', title: 'Giao tiếp sơ cấp', description: 'Trò chuyện về sở thích, đi lại và thời gian.', color: 'green' },
  { id: '3', name: 'HSK 3', title: 'Mở rộng giao tiếp', description: 'Nêu lý do, kể trải nghiệm và diễn đạt ý kiến.', color: 'purple' },
];

export const goals = ['Thi chứng chỉ HSK', 'Giao tiếp hằng ngày', 'Củng cố nền tảng'];
export const currentLevels = [
  { id: '0', name: 'Chưa biết gì', completed: 0 },
  { id: 'basic', name: 'Sơ cấp (chưa hoàn thành HSK 1)', completed: 0 },
  ...levels.map(level => ({ id: level.id, name: level.name, completed: Number(level.id) })),
];

export function studyLevels(plan) {
  const current = currentLevels.find(level => level.id === plan?.currentLevel)?.completed ?? 0;
  const target = Number(plan?.level ?? '1');
  return levels.filter(level => Number(level.id) >= Math.min(current + 1, target) && Number(level.id) <= target);
}
export const learnedSheetTitle = 'Danh sách các từ vựng đã học';
export const learnedColumnLabels = ['STT', 'Từ vựng', 'Từ loại', 'Pinyin', 'Nghĩa', 'Note', 'Status'];
export const learnedWorkbookName = 'tu-vung-da-hoc.xlsx';

const lesson = (id, title, terms, grammar, question) => ({
  id, level: id[0], title,
  words: terms.map(([han, pinyin, meaning, example, translation], index) =>
    ({ id: id + '-' + (index + 1), han, pinyin, meaning, example, translation })),
  grammar: { title: grammar[0], explanation: grammar[1], pattern: grammar[2], example: grammar[3], translation: grammar[4] },
  question: { prompt: question[0], options: question[1], answer: question[2] },
});

const sampleLessons = [
  lesson('1-1', 'Chào hỏi và làm quen', [
    ['你', 'nǐ', 'bạn', '你好！', 'Chào bạn!'],
    ['好', 'hǎo', 'tốt, khỏe', '你好吗？', 'Bạn khỏe không?'],
    ['我', 'wǒ', 'tôi', '我是学生。', 'Tôi là học sinh.'],
    ['谢谢', 'xièxie', 'cảm ơn', '谢谢你！', 'Cảm ơn bạn!'],
  ], ['Câu hỏi với 吗', 'Thêm 吗 vào cuối một câu trần thuật để tạo câu hỏi có hoặc không.', 'Câu trần thuật + 吗？', '你是学生吗？', 'Bạn là học sinh phải không?'],
  ['Chọn câu hỏi “Bạn khỏe không?”', ['你很好。', '你好吗？', '我很好。'], 1]),
  lesson('1-2', 'Gia đình của mình', [
    ['爸爸', 'bàba', 'bố', '这是我爸爸。', 'Đây là bố tôi.'],
    ['妈妈', 'māma', 'mẹ', '那是我妈妈。', 'Kia là mẹ tôi.'],
    ['家', 'jiā', 'nhà, gia đình', '我在家。', 'Tôi ở nhà.'],
    ['人', 'rén', 'người', '我家有三个人。', 'Gia đình tôi có ba người.'],
  ], ['Diễn đạt sở hữu với 的', 'Đặt 的 sau người sở hữu. Với người thân, có thể lược bỏ 的.', 'Người sở hữu + 的 + danh từ', '那是我的书。', 'Kia là sách của tôi.'],
  ['Điền từ vào 我的___ để nói “nhà của tôi”.', ['好', '人', '家'], 2]),
  lesson('1-3', 'Một ngày thường', [
    ['今天', 'jīntiān', 'hôm nay', '今天我去学校。', 'Hôm nay tôi đến trường.'],
    ['吃', 'chī', 'ăn', '我吃米饭。', 'Tôi ăn cơm.'],
    ['喝', 'hē', 'uống', '你喝茶吗？', 'Bạn uống trà không?'],
    ['水', 'shuǐ', 'nước', '我想喝水。', 'Tôi muốn uống nước.'],
  ], ['Đặt thời gian trong câu', 'Có thể đặt thời gian ở đầu câu hoặc sau chủ ngữ, trước động từ.', 'Chủ ngữ + thời gian + động từ', '我今天不去学校。', 'Hôm nay tôi không đến trường.'],
  ['Chọn câu diễn đạt “Hôm nay tôi uống trà”.', ['我今天喝茶。', '我今天吃茶。', '我明天喝茶。'], 0]),
  lesson('1-4', 'Sách vở và học tập', [
    ['书', 'shū', 'sách', '这是我的书。', 'Đây là sách của tôi.'],
    ['学习', 'xuéxí', 'học tập', '我学习汉语。', 'Tôi học tiếng Trung.'],
    ['写', 'xiě', 'viết', '我会写汉字。', 'Tôi biết viết chữ Hán.'],
    ['老师', 'lǎoshī', 'giáo viên', '她是我的老师。', 'Cô ấy là giáo viên của tôi.'],
  ], ['Khả năng với 会', 'Đặt 会 trước động từ để diễn đạt một kỹ năng đã học được.', 'Chủ ngữ + 会 + động từ', '我会写汉字。', 'Tôi biết viết chữ Hán.'],
  ['Điền từ để nói “Tôi biết viết chữ Hán”. 我___写汉字。', ['有', '会', '在'], 1]),

  lesson('2-1', 'Sở thích cuối tuần', [
    ['运动', 'yùndòng', 'vận động, tập thể thao', '我每天都运动。', 'Tôi tập thể thao mỗi ngày.'],
    ['游泳', 'yóuyǒng', 'bơi', '我喜欢游泳。', 'Tôi thích bơi.'],
    ['唱歌', 'chànggē', 'hát', '她喜欢唱歌。', 'Cô ấy thích hát.'],
    ['跳舞', 'tiàowǔ', 'nhảy múa', '我们一起跳舞。', 'Chúng ta cùng nhảy nhé.'],
  ], ['Rủ ai đó với 一起', 'Đặt 一起 trước động từ để nói hai hay nhiều người cùng làm một việc.', 'Chủ ngữ + 一起 + động từ', '我们一起游泳吧。', 'Chúng ta cùng đi bơi nhé.'],
  ['Chọn câu “Chúng ta cùng hát nhé”.', ['我们一起唱歌吧。', '我们不唱歌。', '她喜欢跳舞。'], 0]),
  lesson('2-2', 'Đi lại trong thành phố', [
    ['路', 'lù', 'đường', '这条路很长。', 'Con đường này rất dài.'],
    ['近', 'jìn', 'gần', '学校离我家很近。', 'Trường rất gần nhà tôi.'],
    ['远', 'yuǎn', 'xa', '这里离机场很远。', 'Chỗ này rất xa sân bay.'],
    ['走', 'zǒu', 'đi bộ, đi', '我们走吧。', 'Chúng ta đi thôi.'],
  ], ['Nói về khoảng cách với 离', 'Dùng 离 để giới thiệu địa điểm làm mốc khi nói gần hoặc xa.', 'A + 离 + B + 近 / 远', '学校离我家很近。', 'Trường rất gần nhà tôi.'],
  ['Điền từ để nói “Trường rất gần nhà tôi”. 学校___我家很近。', ['比', '往', '离'], 2]),
  lesson('2-3', 'Thời gian và kế hoạch', [
    ['时间', 'shíjiān', 'thời gian', '你有时间吗？', 'Bạn có thời gian không?'],
    ['开始', 'kāishǐ', 'bắt đầu', '电影八点开始。', 'Phim bắt đầu lúc tám giờ.'],
    ['准备', 'zhǔnbèi', 'chuẩn bị, dự định', '我准备明天去。', 'Tôi dự định đi ngày mai.'],
    ['已经', 'yǐjīng', 'đã', '他已经到了。', 'Anh ấy đã đến rồi.'],
  ], ['Việc đã xảy ra với 已经', 'Đặt 已经 trước động từ. Câu thường có 了 để báo rằng việc đã xảy ra hoặc tình huống đã thay đổi.', 'Chủ ngữ + 已经 + động từ + 了', '电影已经开始了。', 'Phim đã bắt đầu rồi.'],
  ['Từ nào điền đúng trong “Phim đã bắt đầu rồi”? 电影___开始了。', ['一起', '已经', '可能'], 1]),
  lesson('2-4', 'So sánh và lựa chọn', [
    ['便宜', 'piányi', 'rẻ', '这件衣服很便宜。', 'Bộ quần áo này rất rẻ.'],
    ['贵', 'guì', 'đắt', '这本书太贵了。', 'Quyển sách này đắt quá.'],
    ['高', 'gāo', 'cao', '哥哥比我高。', 'Anh trai cao hơn tôi.'],
    ['快', 'kuài', 'nhanh', '他跑得很快。', 'Anh ấy chạy rất nhanh.'],
  ], ['So sánh với 比', 'Đặt đối tượng so sánh sau 比, rồi dùng tính từ nêu điểm khác biệt.', 'A + 比 + B + tính từ', '这本书比那本书便宜。', 'Quyển sách này rẻ hơn quyển kia.'],
  ['Câu nào nói “Anh trai cao hơn tôi”?', ['我比哥哥高。', '哥哥和我一样高。', '哥哥比我高。'], 2]),

  lesson('3-1', 'Diễn đạt lý do', [
    ['根据', 'gēnjù', 'dựa theo, căn cứ vào', '根据天气预报，明天会下雨。', 'Theo dự báo thời tiết, ngày mai trời sẽ mưa.'],
    ['打算', 'dǎsuàn', 'dự định', '因为下雨，我打算在家学习。', 'Vì trời mưa nên tôi định học ở nhà.'],
    ['决定', 'juédìng', 'quyết định', '我决定学汉语。', 'Tôi quyết định học tiếng Trung.'],
    ['重要', 'zhòngyào', 'quan trọng', '这件事很重要。', 'Chuyện này rất quan trọng.'],
  ], ['Nguyên nhân và kết quả', '因为 đưa ra nguyên nhân và 所以 dẫn vào kết quả. Có thể lược một trong hai từ nối khi ngữ cảnh rõ.', '因为 + nguyên nhân，所以 + kết quả', '因为下雨，所以我没出门。', 'Vì trời mưa nên tôi không ra ngoài.'],
  ['Chọn từ nối diễn đạt kết quả. 因为下雨，___我没出门。', ['虽然', '只要', '所以'], 2]),
  lesson('3-2', 'Chuyến đi và trải nghiệm', [
    ['参加', 'cānjiā', 'tham gia', '我参加过这个活动。', 'Tôi từng tham gia hoạt động này.'],
    ['机会', 'jīhuì', 'cơ hội', '这是一个好机会。', 'Đây là một cơ hội tốt.'],
    ['城市', 'chéngshì', 'thành phố', '我喜欢这个城市。', 'Tôi thích thành phố này.'],
    ['附近', 'fùjìn', 'gần đó, vùng lân cận', '附近有一家商店。', 'Gần đó có một cửa hàng.'],
  ], ['Kể trải nghiệm với 过', 'Đặt 过 sau động từ để nói rằng mình từng có một trải nghiệm. Dùng 没 ở dạng phủ định.', 'Chủ ngữ + động từ + 过 + tân ngữ', '我去过北京。', 'Tôi đã từng đến Bắc Kinh.'],
  ['Điền từ để nói “Tôi từng đến Bắc Kinh”. 我去___北京。', ['过', '着', '得'], 0]),
  lesson('3-3', 'Trao đổi ý kiến', [
    ['同意', 'tóngyì', 'đồng ý', '我同意你的看法。', 'Tôi đồng ý với quan điểm của bạn.'],
    ['认为', 'rènwéi', 'cho rằng', '我认为这个办法很好。', 'Tôi cho rằng cách này rất hay.'],
    ['办法', 'bànfǎ', 'cách, biện pháp', '你有什么好办法？', 'Bạn có cách nào hay không?'],
    ['当然', 'dāngrán', 'đương nhiên', '当然可以。', 'Tất nhiên là được.'],
  ], ['Nêu ý kiến với 认为', 'Theo sau 认为 là nội dung nhận định. Mẫu này thường dùng khi nêu đánh giá hay quan điểm.', 'Chủ ngữ + 认为 + nhận định', '我认为这本书很好。', 'Tôi cho rằng quyển sách này rất hay.'],
  ['Câu nào nêu ý kiến của người nói?', ['你有什么办法？', '我认为这个办法很好。', '他什么时候来？'], 1]),
  lesson('3-4', 'Khó khăn và thay đổi', [
    ['解决', 'jiějué', 'giải quyết', '虽然很难，但是我会解决这个问题。', 'Tuy khó, tôi sẽ giải quyết vấn đề này.'],
    ['变化', 'biànhuà', 'thay đổi, sự thay đổi', '这里的变化很大。', 'Nơi đây thay đổi rất nhiều.'],
    ['提高', 'tígāo', 'nâng cao', '我想提高汉语水平。', 'Tôi muốn nâng cao trình độ tiếng Trung.'],
    ['容易', 'róngyì', 'dễ', '这个问题很容易。', 'Câu hỏi này rất dễ.'],
  ], ['Nhượng bộ với 虽然 và 但是', 'Dùng 虽然 để nêu tình huống và 但是 để đưa ra kết quả hoặc ý trái với điều có thể dự đoán.', '虽然 + tình huống，但是 + ý đối lập', '虽然很难，但是我想试一试。', 'Tuy rất khó nhưng tôi muốn thử.'],
  ['Điền từ diễn đạt ý đối lập. 虽然很难，___我想试一试。', ['因为', '所以', '但是'], 2]),
];

const sampleParts = [
  'Đại từ,Tính từ,Đại từ,Động từ',
  'Danh từ,Danh từ,Danh từ,Danh từ',
  'Danh từ,Động từ,Động từ,Danh từ',
  'Danh từ,Động từ,Động từ,Danh từ',
  'Động từ,Động từ,Động từ,Động từ',
  'Danh từ,Tính từ,Tính từ,Động từ',
  'Danh từ,Động từ,Động từ,Phó từ',
  'Tính từ,Tính từ,Tính từ,Tính từ',
  'Giới từ,Động từ,Động từ,Tính từ',
  'Động từ,Danh từ,Danh từ,Danh từ chỉ vị trí',
  'Động từ,Động từ,Danh từ,Phó từ',
  'Động từ,Danh từ,Động từ,Tính từ',
];
for (const [index, unit] of sampleLessons.entries()) {
  unit.words.forEach((word, order) => { word.pos = sampleParts[index].split(',')[order]; });
}
const examples = new Map(sampleLessons.flatMap(unit => unit.words).map(word => [word.han, word]));
const batchSize = 12;
// Keep syllabus groups intact so existing lesson and progress IDs retain their meaning.
const groupTopics = {
  12: 'Từ chỉ định và vị trí',
  13: 'Xưng hô và các mối quan hệ',
  17: 'Đại từ và sinh hoạt hằng ngày',
  19: 'Hỏi đáp và sinh hoạt hằng ngày',
  20: 'Trường học và thời gian',
  21: 'Học tập và các ngày trong tuần',
  24: 'Chỉ định đồ vật và nơi chốn',
};
const officialRows = { '1': hsk1.map((row, index) => [index + 1, ...row]), ...hsk23 };
const officialUnits = Object.entries(officialRows).flatMap(([level, rows]) =>
  Array.from({ length: Math.ceil(rows.length / batchSize) }, (_, index) => {
    const first = index * batchSize;
    const group = index + 1;
    const id = 'hsk' + level + '-' + group;
    return {
      id, level, official: true,
      title: (level === '1' ? groupTopics[group] : null) ?? ('Từ vựng ' + (first + 1) + '–' + Math.min(rows.length, first + batchSize)),
      words: rows.slice(first, first + batchSize).map(([syllabusId, han, pinyin, pos, meaning], order) => {
        const sample = examples.get(han);
        const sameReading = sample?.pinyin === pinyin;
        return { id: id + '-' + (order + 1), syllabusId, han, pinyin, pos, meaning,
          example: sameReading ? sample.example : undefined, translation: sameReading ? sample.translation : undefined };
      }),
    };
  }));

const grammarLessons = [...sampleLessons, ...extraGrammarLessons];
export const lessons = [...grammarLessons, ...officialUnits];
export const lessonById = new Map(lessons.map(unit => [unit.id, unit]));
export const vocabulary = lessons.flatMap(unit => unit.words.map(word => ({
  ...word, level: unit.level, unitId: unit.id, lesson: unit.title, official: unit.official,
})));
export const wordById = new Map(vocabulary.map(word => [word.id, word]));
export function courseLessons(level, kind) {
  return (kind === 'grammar' ? grammarLessons : officialUnits).filter(unit => unit.level === level);
}
export function studyWords(level) {
  return courseLessons(level, 'words').flatMap(unit => unit.words);
}
export const syllabusCount = level => officialRows[level]?.length ?? 0;

export const writingSets = {
  '1': ['人', '口', '木', '水', '你', '好', '我', '书', '写'],
  '2': ['路', '近', '远', '走', '高', '快', '贵'],
  '3': ['因', '为', '机', '会', '同', '意', '法'],
};

export const activityNames = { words: 'Từ vựng', review: 'Luyện từ', grammar: 'Ngữ pháp', writing: 'Luyện viết', speaking: 'Luyện nói', prep: 'Luyện thi', mock: 'Thi thử' };

export function activitiesFor(level) {
  return [
    ...['words', 'review', 'grammar'].flatMap(kind => courseLessons(level, kind).map(item => kind + ':' + item.id)),
    'writing:' + level, 'speaking:' + level, 'prep:' + level, 'mock:' + level,
  ];
}

function wordQuestion(word, pool, index) {
  const neutral = value => value.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,/]/).map(item => item.trim()).filter(Boolean);
  const senses = neutral(word.meaning);
  const others = [...new Set(pool.filter(item => item.han !== word.han && item.meaning !== word.meaning &&
    !neutral(item.meaning).some(sense => senses.includes(sense))).map(item => item.meaning))].slice(0, 3);
  const answer = index % (others.length + 1);
  others.splice(answer, 0, word.meaning);
  const hasHomograph = vocabulary.some(item => item.syllabusId && item.han === word.han && item.meaning !== word.meaning);
  const hint = word.pinyin + (hasHomograph ? ' / ' + word.pos : '');
  return { prompt: 'Chọn nghĩa tiếng Việt.', text: word.han, hint, disambiguate: hasHomograph, options: others, answer, kind: 'Từ vựng', word };
}

function modernExam(kind, level) {
  const newer = kind === 'mock';
  const pool = studyWords(level);
  const numbers = newer ? [5, 31, 63, 96, 122, 145, 173, 191] : [3, 25, 57, 81, 108, 133];
  const questions = numbers.map((position, i) => {
    const index = Math.floor(position * pool.length / 200);
    const word = pool[index];
    const options = pool.slice(Math.max(0, index - 12), index + 12);
    return wordQuestion(word, options, i + (newer ? 1 : 0));
  });
  const situations = examSituations[level][kind];
  return [...situations.slice(0, 3), ...questions, ...situations.slice(3)];
}

function shuffledExam(values, seed) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(seed / 0x100000000 * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function expandedExam(kind, level, variant) {
  const words = shuffledExam(studyWords(level), Number(level) * 10007 + (kind === 'mock' ? 51 : 5) + variant);
  const selected = [...new Map(words.map(word => [word.han, word])).values()].slice(0, 10);
  const vocab = selected.map((word, index) => wordQuestion(word, words, index + variant));
  const situations = [...(examSituations[level]?.[kind] ?? []), ...extraExamSituations[level][kind]];
  return [...situations.filter(q => q.audio), ...vocab, ...situations.filter(q => !q.audio)];
}

export function questionsFor(kind, id, examVersion = 2, variant = 0) {
  if (kind === 'grammar') {
    const item = lessonById.get(id);
    return (item?.questions ?? (item?.question ? [item.question] : [])).map(question => ({ ...question, kind: 'Ngữ pháp' }));
  }
  if (kind === 'review') {
    const item = lessons.find(value => value.id === id);
    return item ? item.words.map((word, index) => wordQuestion(word, [...item.words, ...studyWords(item.level)], index)) : [];
  }
  if (['prep', 'mock'].includes(kind) && levels.some(level => level.id === id)) {
    if (examVersion === 2) return expandedExam(kind, id, variant);
    if (examVersion === 1 && id !== '1') return modernExam(kind, id);
  }
  const units = sampleLessons.filter(item => item.level === id);
  const pool = units.flatMap(item => item.words);
  const vocab = (kind === 'mock' ? [1, 6, 9, 14] : [0, 5, 8, 13])
    .filter(index => pool[index]).map((index, order) => oldWordQuestion(pool[index], pool, order));
  const grammar = units.map(item => ({ ...item.question, kind: 'Ngữ pháp' }));
  if (kind === 'prep') return [...vocab, ...grammar];
  if (kind !== 'mock') return [];
  const reading = units.slice(0, 2).map((item, index) => {
    const word = item.words[2];
    const answer = index + 1;
    const options = pool.filter(option => option.id !== word.id).slice(4, 7).map(option => option.translation);
    options.splice(answer, 0, word.translation);
    return { kind: 'Đọc hiểu', prompt: 'Chọn bản dịch phù hợp.', text: word.example, options, answer };
  });
  return [...vocab, ...grammar, ...reading];
}

function oldWordQuestion(word, pool, index) {
  const options = [...new Set(pool.filter(item => item.meaning !== word.meaning).map(item => item.meaning))].slice(0, 3);
  const answer = index % (options.length + 1);
  options.splice(answer, 0, word.meaning);
  return { prompt: 'Chọn nghĩa tiếng Việt.', text: word.han, hint: word.pinyin, options, answer, kind: 'Từ vựng', word };
}

export const mockMinutes = 12;
const practiceSentences = {
  '1': [
    ['书', '我买了一本书，是昨天在书店买的。', 'Tôi mua một quyển sách, mua hôm qua ở hiệu sách.'],
    ['学校', '小朋友和妈妈一起去学校。', 'Bạn nhỏ cùng mẹ đến trường.'],
    ['电话', '弟弟在家等你的电话。', 'Em trai đang ở nhà chờ điện thoại của bạn.'],
    ['苹果', '我的早饭是苹果和牛奶。', 'Bữa sáng của tôi là táo và sữa bò.'],
    ['面包', '她买了面包和两个包子。', 'Cô ấy mua bánh mì và hai cái bánh bao.'],
    ['早上', '星期天早上，我和弟弟去买水果。', 'Sáng Chủ nhật, tôi và em trai đi mua trái cây.'],
  ],
  '2': [
    ['已经', '我已经在网上买了机票。', 'Tôi đã mua vé máy bay trên mạng rồi.'],
    ['可能', '他可能还在电影院。', 'Có lẽ anh ấy vẫn đang ở rạp chiếu phim.'],
    ['车站', '爷爷在公交车站等公交车。', 'Ông đang đợi xe buýt ở trạm xe.'],
    ['因为', '因为下雨，比赛改到星期六。', 'Vì trời mưa, trận đấu được dời sang thứ Bảy.'],
    ['可以', '我们可以坐地铁去机场。', 'Chúng ta có thể đi tàu điện ngầm đến sân bay.'],
    ['药', '我先买药，再回来吃饭。', 'Tôi mua thuốc trước, rồi về ăn cơm.'],
  ],
  '3': [
    ['护照', '等一下，我把护照忘在候车室了。', 'Đợi một lát, tôi để quên hộ chiếu trong phòng chờ.'],
    ['方向', '售票员给我指了去站台的方向。', 'Nhân viên bán vé chỉ cho tôi hướng đi đến sân ga.'],
    ['办公室', '请把这份名单送到经理的办公室。', 'Vui lòng đem danh sách này đến văn phòng của quản lý.'],
    ['如果', '如果想借阅这本词典，请先填表。', 'Nếu muốn mượn cuốn từ điển này, vui lòng điền mẫu trước.'],
    ['检查', '带孩子看病前，记得检查一下体温。', 'Trước khi đưa trẻ đi khám, nhớ kiểm tra thân nhiệt.'],
    ['决定', '因为站台换了，我们决定先去服务台问问。', 'Vì đã đổi sân ga, chúng tôi quyết định đến quầy hỗ trợ hỏi trước.'],
  ],
};

const sentenceExamples = new Map();
const extraSentences = { '2': hsk2Extra, '3': hsk3Extra };
const practiceBanks = Object.fromEntries(levels.map(({ id: level }) => {
  const existing = sampleLessons.filter(unit => unit.level === level).flatMap(unit => unit.words)
    .filter(word => word.example.includes(word.han))
    .map(word => ({ ...word, text: word.example, vietnamese: word.translation }));
  const official = new Map(vocabulary.filter(word => word.official && Number(word.level) <= Number(level)).map(word => [word.han, word]));
  const levelWords = studyWords(level);
  const authored = [...exerciseSentences[level], ...(extraSentences[level] ?? [])];
  const curated = authored.map(([han, text, vietnamese, vietnameseAlternates, chineseAlternates]) => {
    const candidates = levelWords.filter(word => word.han === han);
    const word = candidates.length === 1 ? candidates[0] : undefined;
    if (word && !sentenceExamples.has(word.id)) sentenceExamples.set(word.id, [text, vietnamese]);
    return { ...word, han, text, vietnamese, vietnameseAlternates, chineseAlternates };
  });
  const base = (practiceSentences[level] ?? []).map(([han, text, vietnamese]) => ({
    ...official.get(han), han, text, vietnamese, ...(han === '书' && level === '1' ? { blankIndex: text.indexOf(han) } : {}),
  }));
  const flashcards = level === '1' ? Array.from(flashExamples, ([han, [text, vietnamese]]) =>
    ({ ...official.get(han), han, text, vietnamese })).filter(row => official.has(row.han)) : [];
  const rows = [...curated, ...base, ...existing, ...flashcards];
  const bySentence = new Map();
  for (const row of rows) {
    const key = row.text.replace(/[\p{P}\s]/gu, '');
    if (!bySentence.has(key)) bySentence.set(key, row);
  }
  return [level, [...bySentence.values()]];
}));

export const sentenceBank = level => practiceBanks[level] ?? [];
export const practiceExampleFor = word => sentenceExamples.get(word.id);
export const dayMs = 86400000;
export const dateInVietnam = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
export const dayOffset = (date, amount) => new Date(Date.parse(date + 'T00:00:00Z') + amount * dayMs).toISOString().slice(0, 10);
export function calendarDaysBetween(start, target) {
  if (typeof target !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(target)) return NaN;
  const days = (Date.parse(target + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / dayMs;
  return Number.isInteger(days) && dayOffset(start, days) === target ? days : NaN;
}
export const daysLeft = date => Math.max(0, calendarDaysBetween(dateInVietnam(), date));

