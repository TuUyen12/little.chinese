# Dựng hoạt hình HSK

Trình dựng dùng Canvas cho hình ảnh, Sherpa-ONNX cho giọng Quan thoại, Rhubarb cho các hình miệng và FFmpeg cho MP4. Tất cả chạy cục bộ. Trang học phát MP4 và hiển thị phụ đề bằng trình phát hiện có của Little.chinese.

## Dữ liệu và mã nguồn

- `cast.json` giữ tên, tỉ lệ và giọng của từng nhân vật.
- `episodes/` chứa lời thoại, ba lớp phụ đề và chỉ dẫn vị trí, hành động, biểu cảm cho từng tập.
- `rig.mjs`, `scenes.mjs` và `timeline.mjs` lần lượt vẽ nhân vật, vẽ bối cảnh và lấy mẫu chuyển động theo thời gian.
- `speech.mjs` tạo lời thoại và phân tích khẩu hình từng câu. Bộ nhận dạng phonetic đa ngôn ngữ của Rhubarb cho hình miệng ước lượng.

## Chạy từ thư mục gốc của project

Cài Node.js 22 trở lên, tải [mô hình Kokoro v1.1 int8](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2), [Rhubarb](https://github.com/DanielSWolf/rhubarb-lip-sync/releases) và FFmpeg có bộ mã hóa libx264. Giải nén mô hình sao cho `--model` trỏ đến thư mục chứa `model.int8.onnx`. Các lệnh dưới đây giả định `ffmpeg` và `rhubarb` có trên PATH. Có thể truyền trực tiếp đường dẫn qua `--ffmpeg` và `--rhubarb`.

```powershell
npm ci --prefix tools/animation
node tools/animation/render.mjs --episode tools/animation/episodes/chao-hoi-cong-vien.json --model "C:/duong-dan/mo-hinh" --out ".little-data/animation/chao-hoi" --preview
node tools/animation/render.mjs --episode tools/animation/episodes/chao-hoi-cong-vien.json --model "C:/duong-dan/mo-hinh" --out ".little-data/animation/chao-hoi"
```

Lệnh đầu có `--preview` tạo bảng khung hình để kiểm tra cách vào cảnh, động tác và khẩu hình. Lệnh xuất tạo MP4, ảnh bìa WebP, `timings.json` và `lesson.json`. Để đưa bài lên web, đặt MP4 và WebP vào `public/assets/` và thêm dữ liệu từ `lesson.json` vào `public/video-dialogues.js`. Ba lớp phụ đề có thể bật hoặc tắt trong trình phát web.

## Dùng cảnh hoạt hình từ khung tham chiếu

Thêm `--source "C:/duong-dan/canh-dong.mp4"` khi chạy lệnh xuất để lồng tiếng vào clip có sẵn. Đặt `referenceTiming.voiceStarts` theo thứ tự các lượt nói và `coverAt` theo giây trong tập JSON. Trình dựng ghép tiếng ở các mốc này, hạ âm lượng nền và sao chép luồng hình gốc.

Ở cảnh công viên của Gemini, khung hình rộng thiết lập vị trí hai nhân vật, rồi máy quay tiến nhẹ khi họ vẫy chào và ngồi xuống. Bước chân, chuyển trọng tâm, nét mặt và cánh hoa chuyển động ở các nhịp khác nhau. Với clip tiếp theo có thể dùng cùng một khung tham chiếu cho nhân vật và bối cảnh, sau đó mô tả diễn tiến hành động và chuyển động máy quay theo thứ tự thời gian.
