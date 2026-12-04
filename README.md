# Little. Trung

Website học tiếng Trung bằng tiếng Việt. Lộ trình dùng danh mục từ của đề cương thi HSK 3.0. HSK 1 có 300 mục, HSK 2 bổ sung 200 mục và HSK 3 bổ sung 500 mục.

## Chạy trên máy

Yêu cầu Node.js từ 22.13 trở lên. Mở PowerShell trong thư mục dự án, cài thư viện và chạy máy chủ.

```powershell
npm ci
npm start
```

Mở [trang học](http://127.0.0.1:4173/). Tài khoản, mục tiêu, từ đã lưu và kết quả học nằm trong cơ sở dữ liệu SQLite tại `.little-data/little.sqlite`. Thay cổng bằng biến môi trường `PORT` hoặc thư mục dữ liệu bằng `LITTLE_DATA_DIR`.

Sau khi đăng ký, chọn trình độ hiện tại, cấp HSK mục tiêu, ngày mục tiêu trên lịch và thời lượng học mỗi ngày. Ứng dụng tính số ngày còn lại từ hôm nay theo giờ Việt Nam. Lộ trình bắt đầu ở cấp tiếp theo. Nếu trình độ hiện tại trùng cấp mục tiêu, ứng dụng mở cấp đó để ôn tập. Bạn có thể sửa mục tiêu từ trang chủ hoặc menu tài khoản.

## Triển khai công khai

### Trang chủ trên Cloudflare Pages

[Trang chủ công khai](https://little-chinese.pages.dev/) dùng HTML, CSS và ảnh tĩnh từ dự án Pages `little-chinese`. Các liên kết học và đăng nhập mở ứng dụng tại `https://little-chinese.onrender.com`. Render xử lý đăng nhập và các chức năng học, kết nối với Turso bằng cấu hình hiện có.

1. Chạy `npm run build:pages` để dựng HTML và sao chép tài nguyên vào `dist/cloudflare-pages`. Bước này chỉ cần Node.js và dùng lại giao diện trang giới thiệu của ứng dụng.
2. Trong Cloudflare, mở **Workers & Pages → little-chinese → Create deployment** và tải thư mục `dist/cloudflare-pages` lên môi trường Production. Dự án dùng Direct Upload, nên thực hiện bước này mỗi khi cần cập nhật trang chủ công khai. [Hướng dẫn Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

### Northflank Sandbox

- Tạo dự án Sandbox ở vùng Asia Southeast nếu vùng này có trên tài khoản. Dùng Combined Service từ nhánh `main` với `/Dockerfile` và một cổng HTTP công khai `8080`. Chọn một instance có tối thiểu 512 MiB RAM trong hạn mức Sandbox. [Gói Sandbox](https://northflank.com/pricing) · [Triển khai từ Git](https://northflank.com/docs/v1/application/getting-started/build-and-deploy-your-code)
- Thêm `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN` vào biến môi trường runtime để dùng cơ sở dữ liệu Little hiện có. Đặt HTTP health check tại `/health`. Northflank cấp URL HTTPS từ `NF_HOSTS`. Đặt `PUBLIC_ORIGIN` nếu dùng tên miền riêng.
- Dockerfile tải mô hình chấm Luyện nói ở bước build. Kiểm thử Docker với cơ sở dữ liệu SQLite riêng bằng `docker build -t little-chinese .` và `docker run --rm -p 127.0.0.1:8080:8080 little-chinese`.

### Render

Tạo cơ sở dữ liệu libSQL trên Turso. Tạo một token đọc và ghi dành riêng cho cơ sở dữ liệu này. Tạo Web Service Node.js trên Render từ repo GitHub hoặc dùng Blueprint `render.yaml`. Cấu hình chọn gói Free, máy chủ Singapore, `npm ci --omit=dev && node speech-recognition.js` để cài thư viện và tải mô hình nhận dạng, `npm start` để chạy.

Trong phần Environment của Render, đặt hai biến `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`. Ứng dụng tạo các bảng khi khởi động và dùng URL HTTPS của Render để bảo vệ cookie đăng nhập. Với tên miền riêng, đặt `PUBLIC_ORIGIN` bằng địa chỉ HTTPS người học sẽ truy cập. `/health` là đường dẫn kiểm tra máy chủ khởi động thành công.

Render phục vụ website, GitHub lưu mã nguồn và Turso lưu tài khoản, mục tiêu và kết quả học. Render Free có thể đưa máy chủ vào trạng thái nghỉ khi vắng truy cập. Lần truy cập tiếp theo cần đợi máy chủ khởi động lại. Cơ sở dữ liệu trực tuyến khởi tạo mới. Dữ liệu trên máy đang dùng nằm ở `.little-data/`. [Render Free](https://render.com/docs/free) · [Turso](https://turso.tech/pricing)

## Học và luyện

- Từ vựng HSK 1–3 được chia thành nhóm tối đa 12 thẻ. Thẻ có chữ Hán, pinyin có dấu, từ loại, nghĩa tiếng Việt và phần xem, viết theo thứ tự nét. Các từ dễ minh họa bằng đồ vật, người, thiên nhiên hoặc hành động có hình bên cạnh chữ Hán.
- Trong **Luyện tập** hoặc **Luyện từ**, có thể chọn HSK 1–3. Nối từ, nghe chọn và nghe gõ lần lượt lấy hết mục từ của cấp đã chọn qua các lượt. Kho câu mẫu dùng cho nghe điền từ, dịch Việt–Trung, Trung–Việt và luyện nói. Bài dịch chấp nhận các biến thể đã biên soạn.
- **Ngữ pháp** có 10 bài cho mỗi cấp. **Luyện nói** cho chọn từng nhóm tối đa 8 câu từ kho câu mẫu của cấp đã chọn.
- **Luyện thi** hiển thị từ HSK 1 tới cấp mục tiêu. Mỗi cấp có bài luyện 22 câu và đề thi thử ngắn 22 câu trong 12 phút, gồm từ vựng, nghe, đọc hiểu và điền từ do Little biên soạn.
- **Danh sách các từ vựng đã học** lưu từ đã xem trong bài, ghi chú và trạng thái. Bôi đen chữ Hán để xem nghĩa tiếng Việt, pinyin và từ loại, nghe phát âm và thêm từ. Nếu cả cụm chưa có mục riêng, hộp tra thử tách thành các từ đã biết. Có thể nhập tay từ khác và xác nhận khi thêm trùng. Các dòng có cùng chữ Hán dùng chung trạng thái và có ghi chú riêng.
- Nút **Tải Excel** xuất toàn bộ danh sách của tài khoản với định dạng bảng, ghi chú và lựa chọn trạng thái. Các nhóm HSK 1 có chủ đề nổi bật hiển thị tên chủ đề trong mục Học từ mới và Luyện từ.
- **Kiểm tra nhanh** chấm mỗi từ một lần trong lượt, dù từ đó xuất hiện thêm ở phần lựa chọn. Nếu thiếu đáp án phân biệt được, bài chuyển sang tự nhớ nghĩa. Chỉ những thay đổi được chọn và xác nhận mới cập nhật trạng thái.
- **Tài liệu, dụng cụ tham khảo** mở được trước và sau khi đăng nhập. Ảnh xem trước lấy từ các đường dẫn chia sẻ của TikTok Shop. Nút xem sản phẩm dùng nguyên liên kết tiếp thị.

## Nguồn giải thích cho thẻ từ

- Bản HSK 1 có 300 câu ví dụ và bản dịch tiếng Việt do Little biên soạn. Các mục HSK 2–3 có ví dụ ở những từ đã có câu phù hợp trong kho nội dung. Nghĩa thông dụng tham khảo CC-CEDICT. Riêng mục 爱 còn đối chiếu mục 愛 trong từ điển của Bộ Giáo dục Đài Loan. [Từ điển Bộ Giáo dục Đài Loan](https://dict.concised.moe.edu.tw/dictView.jsp?ID=39542&la=0&powerMode=0)
- Với từng chữ, bộ tra cứu lấy từ thuộc tính kRSUnicode và bảng CJKRadicals của Unicode 17.0. Các thành phần hình chữ lấy từ trường decomposition của Make Me a Hanzi, và phần tách này chỉ mô tả hình chữ hiện đại. [Unicode Unihan](https://www.unicode.org/reports/tr38/#kRSUnicode) · [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)
- Dữ liệu CC-CEDICT do MDBG xuất bản, kế thừa CEDICT của Paul Andrew Denisowski. Tệp `public/flashcard-cedict.json` rút gọn các nghĩa tiếng Anh dùng trong phần tham khảo của thẻ học, theo giấy phép CC BY-SA 4.0. Tệp `public/flashcard-hanzi.json` rút gọn dữ liệu chữ theo LGPL-3.0-or-later và Unicode Data Files and Software License. Bản giấy phép đi kèm trong `public/assets`. [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [LGPL-3.0](https://www.gnu.org/licenses/lgpl-3.0.html)
- Có thể tạo lại phần dữ liệu mở bằng scripts/build-flashcard-data.mjs với thư mục chứa little-cedict.gz (bản tải CC-CEDICT V1 từ MDBG), little-mmah.txt (dictionary.txt), little-radicals.txt (CJKRadicals.txt 17.0) và little-unihan-index.txt (Unihan_IRGSources.txt 17.0 từ Unihan.zip).

## Đối chiếu nguồn HSK 1

Kiểm tra ngày 03/12/2026. Danh mục trên web được đối chiếu theo chữ Hán với toàn bộ 300 dòng HSK 1 trong đề cương của Chinese Testing International (CTI). Số thứ tự và pinyin của website theo bản 1219. Nghĩa tiếng Việt do Little biên soạn. Từ loại hiển thị theo cách dùng ở bậc 1, và Little bổ sung nhãn tiếng Việt cho sáu cụm mà đề cương để trống từ loại.

| Nguồn | Kết quả đối chiếu và phạm vi sử dụng |
| --- | --- |
| [CTI, đề cương thi HSK 3.0](https://www.chinesetest.cn/syllabus) và [PDF trên máy chủ CTI](https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf) | Nguồn chính thức có 300 mục HSK 1. Đối chiếu theo chữ Hán cho kết quả khớp 300/300, dù thứ tự một số mục trong bản PDF 1110 khác bản 1219. |
| [hsk-tutor.com, bản chép dữ liệu](https://github.com/uranbekanarbaev/hsk-3.0-vocabulary-dataset) | Có đủ 300 mục, kèm pinyin, từ loại và số trang theo bản 1219. Dùng để kiểm tra các trường dữ liệu với đề cương gốc. |
| [Mandarin Zone](https://media.mandarinzone.com/hsk1-vocabulary-list-2026.pdf) | Có 300 mục với nghĩa và ví dụ tiếng Anh. Đối chiếu cách dùng ở các mục đại diện. |
| [Inklingo](https://www.inklingo.app/chinese/vocabulary/hsk/1) | Có 300 mục tra cứu theo đề cương thi 2025. Dùng để đối chiếu phiên bản. |
| [kenwuuu, CSV](https://github.com/kenwuuu/new-hsk-3.0-vocab-lists) | Tập 300 chữ/từ HSK 1 khớp 300/300 theo chữ Hán sau khi bỏ số đánh dấu nghĩa. Dùng làm nguồn kiểm tra chéo. |
| [ayamoa, JSON](https://github.com/ayamoa/HSK3.0-vocab) | Có 300 dòng nhưng khớp 299/300 theo chữ Hán. Nguồn này dùng 有一点儿 thay cho mục 有点儿 trong đề cương. |
| [GF 0025–2021 của Bộ Giáo dục Trung Quốc](https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/W020210329527301787356.pdf#page=8) | Chuẩn năng lực 2021 có 500 mục ở bậc 1. Đề cương thi HSK 3.0 là phiên bản dùng cho khóa học này. |
| [Đề cương cũ HSK 2.0](https://www.chinesetest.cn/userfiles/file/HSKbyWord.pdf) | HSK 1 cũ có 150 từ. Đây là tài liệu tham chiếu cho các bài mẫu HSK 2.0. |

CTI công bố ngày thi chính thức đầu tiên của HSK 3.0 là 13/12/2026. [Thông báo của CTI](https://www.chinesetest.cn/news/51336883)

## Danh mục HSK 2 và HSK 3

Danh mục dùng các mục số 301–500 cho HSK 2 và 501–1000 cho HSK 3. Đối chiếu theo chữ Hán và số lần xuất hiện, khớp 200/200 mục HSK 2 và 500/500 mục HSK 3 trong PDF 1110 của CTI. Pinyin và từ loại theo bản chép 1219. Chuẩn năng lực GF 0025–2021 dùng danh mục khác. Little biên soạn phần nghĩa tiếng Việt và cung cấp liên kết CC-CEDICT để tra thêm. [Đề cương CTI](https://www.chinesetest.cn/syllabus) · [PDF 1110](https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf) · [Bản chép hsk-tutor.com](https://github.com/uranbekanarbaev/hsk-3.0-vocabulary-dataset)

## Kho tra từ tiếng Việt

Cơ sở dữ liệu lưu hai nhóm trong `dictionary_terms`. Nhóm `hsk` lấy trực tiếp từ danh mục HSK 1–3 đang dùng trên web và được ưu tiên khi tra. Nhóm `practice` lấy từ `data/practice-vocabulary.json`, gồm các mục ngoài danh mục HSK 1–3 xuất hiện trong bài luyện Little hoặc được chọn khi đối chiếu đề mẫu chính thức CTI. Một số chủ đề luyện thêm tham khảo cấu trúc bài HSK 3 công khai của STUDY4. Little viết nghĩa tiếng Việt và câu luyện riêng. [Đề mẫu HSK 3.0 của CTI](https://www.chinesetest.cn/hsk?lang=cn) · [Đề luyện HSK 3 trên STUDY4](https://study4.com/tests/7089/new-30-hsk-3-sample-test-1/)

Thêm một dòng chứa chữ Hán, pinyin, từ loại, nghĩa và mã nguồn vào tệp dữ liệu. Khi ứng dụng khởi động với phiên bản mới, nó thêm mục mới và cập nhật các mục từ đã biên soạn cho cả SQLite cục bộ và Turso.

## Nội dung và tài nguyên

- Ô **Hiện pinyin** đặt phiên âm ngay dưới từng chữ Hán và lưu lựa chọn trên trình duyệt. Các câu dùng pinyin có sẵn trong nội dung hoặc dùng cách đọc theo ngữ cảnh từ [pinyin-pro](https://pinyin-pro.cn/en/use/pinyin.html). Luyện thi và Thi thử dùng cách hiển thị của đề.
- Câu mẫu Luyện nói dùng giọng nữ Quan thoại `zf_001` của Kokoro v1.1-zh. Trang có chế độ nghe chậm và phát lại bản thu. Khi người học cấp quyền micrô và thu âm, máy chủ nhận dạng câu bằng Zipformer rồi chấm mức độ khớp theo chữ Hán. Máy chủ chỉ xử lý âm thanh cho lượt chấm. [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) · [Mô hình Zipformer](https://huggingface.co/csukuangfj/sherpa-onnx-zipformer-ctc-small-zh-int8-2025-07-16)
- Máy chủ tải mô hình nhận dạng vào `.little-data/speech-model` theo mặc định. Có thể đặt `LITTLE_SPEECH_MODEL_DIR` để dùng thư mục khác. Tạo lại gói âm thanh sau khi sửa kho câu bằng `node scripts/build-speaking-audio.mjs <thư-mục-mô-hình-Kokoro> [đường-dẫn-FFmpeg]`.
- Biểu tượng điều hướng và thẻ giới thiệu tính năng lấy từ ảnh tham khảo do người dùng cung cấp. Ảnh gấu trúc đọc sách ở trang đầu được tạo bằng công cụ ImageGen và lưu tại `public/assets/reading-panda.webp`.
- Minh họa từ vựng trong thẻ học là ảnh AI tạo riêng cho Little. Nét tròn và chất liệu màu nước tham khảo tranh giáo dục Nhật Bản. [Minh họa tham khảo của Irasutoya](https://www.irasutoya.com/2020/06/blog-post_136.html)
- Dữ liệu thứ tự nét cho 714 chữ lấy từ Make Me a Hanzi qua Hanzi Writer Data, theo Arphic Public License. Tệp `data/writing-strokes.json` bổ sung 59 mẫu nét từ Hanzi Writer Data 2.0.1 và trích pinyin từ từ điển Make Me a Hanzi. Giấy phép của dữ liệu và thư viện có trong `public/strokes` và `public/assets`. [Hanzi Writer Data](https://github.com/chanind/hanzi-writer-data) · [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)
- Phông Montserrat dùng giấy phép SIL Open Font License, kèm bản giấy phép trong `public/assets`. [Montserrat](https://github.com/JulietaUla/Montserrat)

### Prompt tạo ảnh gấu trúc

> Original hero mascot for the Vietnamese Mandarin learning site Little. Trung. A round black-and-ivory baby panda sitting on a cinnamon-colored floor cushion, holding a small open orange book, wearing orange over-ear headphones, with a calm happy expression. Warm soft 3D clay style, plush matte fur, gentle studio light, muted cream and apricot palette, refined and friendly. Isolated on a fully transparent background with only a subtle contact shadow, wide composition with the whole panda, cushion and headphones in view and comfortable clear margins on all sides. No text, characters, logos, or watermark.
