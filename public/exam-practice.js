const listen = (audio, prompt, options, answer) => ({ kind: 'Nghe hiểu', audio, prompt, options, answer });
const read = (text, prompt, options, answer) => ({ kind: 'Đọc hiểu', text, prompt, options, answer });
const fill = (text, options, answer) => ({ kind: 'Điền từ', text, prompt: 'Chọn từ phù hợp để hoàn thành câu.', options, answer });

export const extraExamSituations = {
  '1': {
    prep: [
      listen('我在学校吃午饭。', 'Người nói ăn trưa ở đâu?', ['Ở nhà', 'Ở trường', 'Ở cửa hàng'], 1),
      listen('小王有两个弟弟，没有妹妹。', 'Tiểu Vương có mấy em trai?', ['Một', 'Ba', 'Hai'], 2),
      listen('今天星期三，明天下午我去看电影。', 'Người nói đi xem phim khi nào?', ['Chiều thứ Năm', 'Chiều thứ Tư', 'Sáng thứ Năm'], 0),
      listen('这杯茶是给妈妈的，水是给爸爸的。', 'Ai uống nước?', ['Mẹ', 'Bố', 'Người nói'], 1),
      read('我买了三个苹果，妹妹吃了一个。', 'Còn mấy quả táo?', ['Một', 'Hai', 'Ba'], 1),
      read('我叫小林，是中国人。我在北京学习。', 'Tiểu Lâm làm gì ở Bắc Kinh?', ['Học', 'Đi mua đồ', 'Đi làm'], 0),
      read('外面很冷。我想在家看书。', 'Người nói muốn làm gì?', ['Ra ngoài đi bộ', 'Ra ngoài mua sách', 'Đọc sách ở nhà'], 2),
      read('这本书不是我的，是小明的。', 'Quyển sách của ai?', ['Của Tiểu Minh', 'Của người nói', 'Của cô giáo'], 0),
      fill('现在九点____，是九点三十分。', ['半', '块', '本'], 0),
      fill('你想喝水____？', ['的', '吗', '在'], 1),
      fill('我买了一____汉语书。', ['杯', '个', '本'], 2),
      fill('____是你哥哥？那个穿白衣服的人吗？', ['什么', '谁', '哪儿'], 1),
    ],
    mock: [
      listen('我今天不去商店，明天再去。', 'Khi nào người nói đi cửa hàng?', ['Hôm nay', 'Hôm qua', 'Ngày mai'], 2),
      listen('妈妈正在做饭，爸爸在看书。', 'Mẹ đang làm gì?', ['Nấu cơm', 'Đọc sách', 'Ăn cơm'], 0),
      listen('我的手机在椅子上，书在桌子上。', 'Điện thoại ở đâu?', ['Trên bàn', 'Trên ghế', 'Dưới ghế'], 1),
      listen('这个包子三块钱，我买两个。', 'Người nói trả bao nhiêu?', ['3 tệ', '5 tệ', '6 tệ'], 2),
      read('今天下雨，小李在家看电视。', 'Hôm nay Tiểu Lý làm gì?', ['Xem tivi ở nhà', 'Đến trường', 'Ra ngoài chơi'], 0),
      read('她每天早上喝牛奶，晚上不喝。', 'Khi nào cô ấy uống sữa?', ['Buổi tối', 'Buổi sáng', 'Buổi trưa'], 1),
      read('学校门口有一个人，那是我的老师。', 'Ai đứng ở cổng trường?', ['Mẹ của người nói', 'Một bạn học', 'Giáo viên của người nói'], 2),
      read('我想买水果。这里没有水果，只有面包。', 'Chỗ này có gì?', ['Bánh mì', 'Trái cây', 'Cả bánh mì và trái cây'], 0),
      fill('明天星期五，今天星期____。', ['三', '四', '六'], 1),
      fill('我和妹妹____想喝水。', ['谁', '几', '都'], 2),
      fill('你的书____桌子上。', ['在', '和', '哪'], 0),
      fill('你们班有____个学生？', ['再', '多少', '一起'], 1),
    ],
  },
  '2': {
    prep: [
      listen('今天的电影八点开始，我们先去饭馆吃饭吧。', 'Họ sẽ làm gì trước?', ['Đi ăn', 'Xem phim', 'Về nhà'], 0),
      listen('我本来想打车，可是这里离车站不远，我就走过去了。', 'Cuối cùng người nói đi bằng cách nào?', ['Đón taxi', 'Đi bộ', 'Đi xe buýt'], 1),
      read('小周比我高，但是他比我小两岁。', 'Điều nào đúng về Tiểu Chu?', ['Thấp hơn và lớn hơn', 'Cao hơn và lớn hơn', 'Cao hơn và nhỏ hơn'], 2),
      fill('我听见了，但是没听____这句话的意思。', ['懂', '见', '过'], 0),
    ],
    mock: [
      listen('我昨天买了两张票，可是朋友今天不能来。', 'Chuyện gì xảy ra hôm nay?', ['Bạn của người nói đến sớm', 'Bạn của người nói không đến được', 'Người nói chưa mua vé'], 1),
      listen('前面是学校，在学校右边下车就到了。', 'Họ cần xuống xe ở đâu?', ['Bên trái trường', 'Sau trạm xe', 'Bên phải trường'], 2),
      read('比赛九点开始。现在八点四十五分，大家已经准备好了。', 'Còn bao lâu thì trận đấu bắt đầu?', ['15 phút', '30 phút', '45 phút'], 0),
      fill('他今天太忙了，今天的比赛就____明天吧。', ['回到', '看到', '改到'], 2),
    ],
  },
  '3': {
    prep: [
      listen('下午有会，你把文件发给我吧，我先看一下。', 'Người nghe được nhờ làm gì?', ['Gửi tài liệu', 'Đổi giờ họp', 'In vé'], 0),
      listen('这家店可以退货，但是请带上买东西的时候给你的那张纸。', 'Cần mang gì khi trả hàng?', ['Túi của cửa hàng', 'Giấy nhận lúc mua hàng', 'Bản đồ'], 1),
      read('上个月他每天骑车上班。自行车坏了以后，他改坐地铁。', 'Hiện tại anh ấy đi làm bằng gì?', ['Xe đạp', 'Taxi', 'Tàu điện ngầm'], 2),
      fill('我说得太快了，你没听清楚。我再说一____。', ['张', '遍', '双'], 1),
    ],
    mock: [
      listen('我的行李已经放到车上了，可是妹妹还在房间里找钥匙。', 'Em gái đang làm gì?', ['Tìm chìa khóa', 'Mang hành lý ra xe', 'Mua vé'], 0),
      listen('如果今天没收到邮件，你明天早上再给我打电话。', 'Khi nào cần gọi nếu hôm nay chưa nhận thư?', ['Tối nay', 'Sáng mai', 'Chiều mai'], 1),
      read('小雨本来想买蓝色的鞋。蓝色的没有她的号码，所以她最后买了白色的。', 'Vì sao Tiểu Vũ mua giày trắng?', ['Giày trắng rẻ hơn', 'Cô ấy ghét màu xanh', 'Giày xanh hết cỡ của cô ấy'], 2),
      fill('大夫说我今天____在家休息，别去跑步。', ['只要', '最好', '终于'], 1),
    ],
  },
};
