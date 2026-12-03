// Each row follows the reading order of its 6 × 6 illustration sheet.
const sheets = [
  {
    name: 'food-and-animals',
    cells: [
      ['Táo', '苹果'], ['Chuối', '香蕉'], ['Dưa hấu', '西瓜'], ['Nho', '葡萄'], ['Cam', '橙子'], ['Dâu tây', '草莓'],
      ['Cơm', '米饭', '饭'], ['Mì', '面条儿', '面条'], ['Sủi cảo', '饺子'], ['Bánh mì', '面包'], ['Bánh ngọt', '蛋糕'], ['Sữa bò', '牛奶'],
      ['Trứng', '鸡蛋', '蛋'], ['Cà chua', '西红柿', '番茄'], ['Cà rốt', '胡萝卜'], ['Cải thảo', '白菜'], ['Nước', '水'], ['Trà', '茶'],
      ['Cà phê', '咖啡'], ['Nước ép trái cây', '果汁'], ['Kẹo', '糖', '糖果'], ['Kem', '冰激凌', '冰淇淋'], ['Chó', '狗'], ['Mèo', '猫'],
      ['Thỏ', '兔子'], ['Gà', '鸡'], ['Cá', '鱼'], ['Bò', '牛'], ['Chim', '鸟'], ['Gấu trúc', '熊猫', '大熊猫'],
      ['Ô, dù', '伞', '雨伞'], ['Mũ', '帽子'], ['Giày', '鞋', '鞋子'], ['Áo', '上衣', '衣服', 'T恤'], ['Quần dài', '裤子'], ['Áo khoác', '外套', '大衣'],
    ],
  },
  {
    name: 'places-and-activities',
    cells: [
      ['Xe buýt', '公共汽车', '公交车'], ['Tàu hỏa', '火车'], ['Máy bay', '飞机'], ['Xe đạp', '自行车'], ['Taxi', '出租车'], ['Tàu điện ngầm', '地铁'],
      ['Sách', '书'], ['Bút chì', '笔', '铅笔'], ['Cặp sách', '书包'], ['Bàn', '桌子', '桌'], ['Ghế', '椅子'], ['Giường', '床'],
      ['Ngôi nhà', '房子', '家'], ['Trường học', '学校', '校园'], ['Bệnh viện', '医院'], ['Công viên', '公园'], ['Cửa hàng', '商店'], ['Thư viện', '图书馆'],
      ['Máy tính', '电脑'], ['Điện thoại di động', '手机'], ['Tivi', '电视', '电视机'], ['Đồng hồ', '钟', '钟表'], ['Lịch', '日历'], ['Máy ảnh', '相机', '照相机'],
      ['Mặt trời', '太阳'], ['Trời mưa', '下雨', '雨'], ['Tuyết rơi', '下雪', '雪'], ['Diều', '风筝'], ['Cây', '树'], ['Bông hoa', '花', '花儿'],
      ['Bóng đá', '足球'], ['Bóng rổ', '篮球'], ['Bơi', '游泳'], ['Chạy bộ', '跑步', '跑'], ['Đọc sách', '读书', '看书'], ['Viết chữ', '写', '写字'],
    ],
  },
  {
    name: 'shops-and-objects',
    cells: [
      ['Trái cây', '水果'], ['Bánh bao', '包子'], ['Cốc', '杯子'], ['Chai', '瓶子'], ['Đũa', '筷子'], ['Thìa, muỗng', '勺子'],
      ['Đĩa', '盘子'], ['Bát, chén', '碗'], ['Trà sữa', '奶茶'], ['Đá lạnh', '冰'], ['Thịt', '肉'], ['Rượu', '酒'],
      ['Siêu thị', '超市'], ['Sân bay', '机场'], ['Trạm xe', '车站'], ['Rạp chiếu phim', '电影院'], ['Quán ăn', '饭馆', '饭店'], ['Hiệu sách', '书店'],
      ['Nhà thuốc', '药店', '药房'], ['Ngân hàng', '银行'], ['Khách sạn', '酒店', '宾馆'], ['Phòng học', '教室'], ['Bảng', '黑板'], ['Đèn', '灯'],
      ['Sổ tay', '本子', '笔记本'], ['Từ điển', '词典', '字典'], ['Bản đồ', '地图'], ['Báo giấy', '报纸'], ['Thư', '信'], ['Thẻ ngân hàng', '银行卡', '信用卡'],
      ['Vali hành lý', '行李'], ['Áo mưa', '雨衣'], ['Áo sơ mi', '衬衫'], ['Váy', '裙子'], ['Khăn quàng', '围巾'], ['Đồng hồ đeo tay', '手表'],
    ],
  },
  {
    name: 'nature-and-people',
    cells: [
      ['Ngựa', '马'], ['Cừu', '羊'], ['Bướm', '蝴蝶'], ['Núi', '山'], ['Sông', '河'], ['Biển', '海'],
      ['Thuyền', '船'], ['Mặt trăng', '月亮'], ['Mùa xuân', '春天'], ['Mùa hè', '夏天'], ['Mùa thu', '秋天'], ['Mùa đông', '冬天'],
      ['Động vật', '动物'], ['Vườn hoa', '花园'], ['Cỏ', '草', '草地'], ['Đèn giao thông', '红绿灯'], ['Cầu thang', '楼梯'], ['Thang máy', '电梯'],
      ['Ghế sofa', '沙发'], ['Máy điều hòa', '空调'], ['Tủ lạnh', '冰箱'], ['Máy giặt', '洗衣机'], ['Tai nghe', '耳机'], ['Bàn chải đánh răng', '牙刷'],
      ['Tai', '耳朵'], ['Miệng', '嘴', '口'], ['Bàn tay', '手'], ['Mắt', '眼睛'], ['Người cao tuổi', '老人'], ['Học sinh', '学生', '小学生'],
      ['Bác sĩ', '医生'], ['Giáo viên', '老师'], ['Tài xế', '司机'], ['Quà tặng', '礼物'], ['Âm nhạc', '音乐'], ['Cầu lông', '羽毛球'],
    ],
  },
];

const illustrations = new Map();
for (const { name, cells } of sheets) {
  cells.forEach(([label, ...words], position) => {
    const x = (position % 6) * 20;
    const y = Math.floor(position / 6) * 20;
    for (const word of words) illustrations.set(word, { label, name, x, y });
  });
}

export function illustrationFor(word) {
  if (['花', '信', '口', '钟'].includes(word.han) && !word.pos.includes('Danh từ')) return null;
  return illustrations.get(word.han) ?? null;
}
