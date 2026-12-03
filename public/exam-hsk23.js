const listen = (audio, prompt, options, answer) => ({ kind: 'Nghe hiểu', audio, prompt, options, answer });
const read = (text, prompt, options, answer) => ({ kind: 'Đọc hiểu', text, prompt, options, answer });
const fill = (text, options, answer) => ({ kind: 'Điền từ', text, prompt: 'Chọn từ phù hợp để hoàn thành câu.', options, answer });

export const examSituations = {
  '2': {
    prep: [
      listen('我每天坐地铁上班。', 'Người nói đi làm bằng gì?', ['Tàu điện ngầm', 'Xe đạp', 'Máy bay'], 0),
      listen('她已经到车站了。', 'Cô ấy đang ở đâu?', ['Ở nhà', 'Ở trạm xe', 'Trong lớp'], 1),
      listen('今天下雨，我们明天再跑步吧。', 'Họ định chạy bộ khi nào?', ['Sáng nay', 'Tối nay', 'Ngày mai'], 2),
      read('门票二十元一张。我买了三张。', 'Người nói trả bao nhiêu tiền?', ['20 tệ', '30 tệ', '60 tệ'], 2),
      read('他很累，但是还要洗衣服。', 'Người này còn phải làm gì?', ['Giặt quần áo', 'Đi ngủ', 'Mua áo'], 0),
      fill('我家____学校不远。', ['往', '离', '从'], 1),
      fill('他已经____了两次中国。', ['开始', '听', '去'], 2),
      fill('____天气不好，所以我们没出去。', ['因为', '或者', '虽然'], 0),
    ],
    mock: [
      listen('我先把书包放在床上，再去开门。', 'Cặp sách được để ở đâu?', ['Trên bàn', 'Trên giường', 'Ngoài cửa'], 1),
      listen('电影七点开始。现在六点半，我们还有半个小时。', 'Còn bao lâu phim bắt đầu?', ['15 phút', 'Một giờ', '30 phút'], 2),
      listen('我记得左边有一家药店，我们去那儿吧。', 'Người nói nhớ nhà thuốc ở phía nào?', ['Phía trái', 'Phía phải', 'Phía sau'], 0),
      read('我们不喝咖啡，想点两杯奶茶。', 'Họ muốn gọi gì?', ['Hai ly trà sữa', 'Hai ly cà phê', 'Một tách trà xanh'], 0),
      read('我小时候不会游泳，现在常常和朋友一起去游泳。', 'Điều nào đúng?', ['Hiện nay người này không bơi', 'Hồi nhỏ người này chưa biết bơi', 'Người này chỉ bơi một mình'], 1),
      fill('她的房间在二楼。你先____，我一会儿上去。', ['下楼', '回来', '上去'], 2),
      fill('我今天忘了带伞。____，你可以用我的。', ['对不起', '没关系', '再见'], 1),
      fill('____很累，他还是走路回家了。', ['虽然', '所以', '因为'], 0),
    ],
  },
  '3': {
    prep: [
      listen('我在路上遇到了邻居，一起走到公园。', 'Người nói gặp ai?', ['Một đồng nghiệp', 'Một vị khách', 'Một người hàng xóm'], 2),
      listen('因为今天是工作日，博物馆里的人不多。', 'Vì sao bảo tàng ít người?', ['Hôm nay là ngày làm việc', 'Bảo tàng sắp đóng cửa', 'Hôm nay trời mưa'], 0),
      listen('妈妈让我先把空调关了，然后下楼拿外卖。', 'Người nói phải làm việc nào trước?', ['Xuống lấy đồ ăn', 'Tắt điều hòa', 'Gọi mẹ'], 1),
      read('我虽然借到了这本词典，但是明天就得还。', 'Người này phải làm gì vào ngày mai?', ['Mua từ điển', 'Tra từ mới', 'Trả từ điển'], 2),
      read('如果你想提高口语，可以多跟懂中文的人聊天儿。', 'Đoạn văn gợi ý cách nào để cải thiện nói?', ['Trò chuyện nhiều hơn', 'Chép từ điển', 'Chỉ đọc sách'], 0),
      fill('你先看地图，____往车站的方向走。', ['比如', '然后', '除了'], 1),
      fill('为了____这个问题，我们开了一次会。', ['决定', '发现', '解决'], 2),
      fill('这双鞋大小很____，我就买了。', ['合适', '清楚', '安静'], 0),
    ],
    mock: [
      listen('我本来想坐飞机，后来发现高铁票比较便宜，就换了计划。', 'Vì sao người nói đổi kế hoạch?', ['Vé tàu cao tốc rẻ hơn', 'Không có tàu cao tốc', 'Bạn của họ thích máy bay'], 0),
      listen('开会以前，请把邮件里的名单检查一遍。', 'Trước buổi họp cần làm gì?', ['Gửi danh sách bằng thư mới', 'Kiểm tra danh sách trong email', 'In hộ chiếu'], 1),
      listen('她的行李太多了，只能请同事一起搬。', 'Vì sao cô ấy nhờ đồng nghiệp giúp?', ['Cô ấy không có hành lý', 'Đồng nghiệp sắp đi xa', 'Cô ấy có nhiều hành lý'], 2),
      read('经理说除了星期五，其他工作日都可以请假。', 'Người nói có thể xin nghỉ vào ngày nào?', ['Thứ sáu', 'Thứ hai', 'Chỉ thứ sáu'], 1),
      read('我的旧手机不是丢了，而是留在办公室了。', 'Điện thoại cũ đang ở đâu?', ['Ở văn phòng', 'Ở nhà ga', 'Ở nhà'], 0),
      fill('剧场里要保持____，别大声说话。', ['热情', '方便', '安静'], 2),
      fill('他____学会了骑自行车，高兴得跳了起来。', ['关于', '终于', '除了'], 1),
      fill('你带上雨衣吧。____下雨了，我们还能继续走。', ['如果', '其实', '比如'], 0),
    ],
  },
};

