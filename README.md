# Đúng Môn — la bàn chọn môn thi Học sinh giỏi

Web app tiếng Việt giúp học sinh THPT chọn môn thi HSG dựa trên **65 câu hỏi Likert** (13 môn × 5 câu) và **engine chấm điểm thuần luật, chạy hoàn toàn trong trình duyệt**. Không dùng AI/LLM khi chạy, không gọi mạng, không backend, không tài khoản. Ứng dụng được xây dựng với sự hỗ trợ của AI coding Agent (xem mục About trong app).

## Tính năng

- **Làm bài 65 câu**: 5 câu/trang, thang 1–5, mỗi câu thuộc một trong 5 chiều đánh giá. Có 2 chế độ:
  - *Theo môn*: mỗi trang xoáy sâu một môn.
  - *Trộn đều*: mỗi trang 5 môn khác nhau, 5 chiều khác nhau; mỗi môn vẫn xuất hiện đủ 5 lần với đủ 5 chiều.
- **Điền thử nhanh**: nạp thử một hồ sơ mẫu (Tự nhiên, Ngôn ngữ – xã hội, Công nghệ, Thích phần vỏ) hoặc điền ngẫu nhiên có seed để xem kết quả ngay.
- **Kết quả**:
  - Top 1 nổi bật (điểm, mức phù hợp, khoảng cách Top 2, lý do, ghi chú tie-breaker, cảnh báo nếu có).
  - Top 3 kèm thẻ **“Kiểm tra nhanh trước khi chốt”**: hiểu lầm thường gặp và đề thi thực tế của từng môn.
  - Biểu đồ 13 môn, lọc theo nhóm Tự nhiên / Xã hội / Ngoại ngữ / Công nghệ.
  - 2 môn thấp nhất nên cân nhắc lại.
- **Điều chỉnh nhanh**: Ưu tiên tốc độ bứt phá, Thiên về suy luận/cơ chế, Thiên về ngôn ngữ/ghi nhớ, Tránh áp lực tính toán nặng — tính lại toàn bộ bảng điểm ngay lập tức.
- **Chia sẻ kết quả**: Xuất JSON, Sao chép tóm tắt, Làm lại. Tiến độ làm bài và kết quả được lưu tự động trong `localStorage` (`dung-mon:state:v1`) và một cookie rút gọn dự phòng (`dung-mon-progress`).
- **Giữ bài khi về trang chủ**: quay về trang chủ, đóng tab hay tải lại trang vẫn còn nguyên bài làm/kết quả để xem lại, chụp màn hình hoặc chia sẻ. **Chỉ nút “Làm lại”** (màu san hô, có hộp thoại xác nhận) mới xóa dữ liệu để bắt đầu test mới.
- **Trang Cách dùng** (`#huong-dan`): giải thích 5 bước sử dụng, bảng phân biệt “về trang chủ / đóng tab / làm lại”, nơi lưu dữ liệu và câu hỏi thường gặp.

## Chạy dự án

Yêu cầu Node.js 20+ (đã kiểm tra với Node 24).

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # tsc -b && vite build → dist/
npm run preview   # xem bản build trong dist/
npm test          # chạy unit test (Vitest)
npm run typecheck # kiểm tra kiểu
```

`vite.config.ts` đặt `base: './'`, nên thư mục `dist/` có thể mở trực tiếp từ bất kỳ host tĩnh nào hoặc đặt trong thư mục con. Font (Be Vietnam Pro, Lora) được bundle cục bộ, không phụ thuộc Google Fonts.

## Engine gợi ý (`src/engine/recommend.ts`)

Toàn bộ tính toán là hàm thuần, deterministic, không dùng số ngẫu nhiên, thời gian hay mạng. Cùng một bộ câu trả lời + điều chỉnh luôn cho cùng một kết quả.

### 1. Điểm gốc từng môn

5 chiều, mỗi chiều lấy đúng 1 câu trả lời 1–5 của môn đó:

| Chiều | Trọng số |
| --- | --- |
| Hứng thú tự nhiên (`interest`) | 25% |
| Tư duy đặc thù (`thinking`) | 25% |
| Chịu áp lực / cày đề (`pressure`) | 20% |
| Hợp cách học (`style`) | 15% |
| Tự tin thực tế (`confidence`) | 15% |

```
weightedMean = 0.25·interest + 0.25·thinking + 0.20·pressure + 0.15·style + 0.15·confidence
baseScore    = (weightedMean − 1) × 25          // 0 → 0 điểm, 3 → 50 điểm, 5 → 100 điểm
```

### 2. Điều chỉnh nhanh (tuỳ chọn)

Mỗi môn có 3 chỉ số trait tĩnh (0–100): `speed` (tốc độ bứt phá), `reasoning` (suy luận/cơ chế), `languageMemory` (ngôn ngữ/ghi nhớ), và `mathLoad` (độ nặng toán).

```
speed / reasoning / languageMemory: + (trait − 50) × 0.09
avoidHeavyMath:                     − max(0, mathLoad − 45) × 0.10
finalScore = clamp(0, 100, round(baseScore + Σ điều chỉnh, 2 chữ số thập phân))
```

### 3. Xếp hạng và tie-breaker

- **Khóa chính tuyệt đối:** `ranking` luôn sắp xếp theo `finalScore` **giảm dần**. Môn điểm thấp hơn không bao giờ đứng trên môn điểm cao hơn, kể cả khi chênh dưới 3 điểm.
- **Tie-breaker chỉ áp dụng khi các môn bằng `finalScore`** (chênh 0 < ngưỡng 3.00). Trong nhóm hòa điểm, thứ tự lần lượt do:
  1. Điểm áp lực/cày đề (`pressure`) **giảm dần** (ai chịu được cường độ cao hơn đứng trước)
  2. Điểm tự tin thực tế (`confidence`) **giảm dần**
  3. Thứ tự môn gốc trong `src/data/subjects.ts` **tăng dần**
- Mỗi môn trong nhóm hòa điểm có `tieBreak.consulted = true`, `tieBreak.changed` cho biết vị trí có đổi so với thứ tự môn gốc hay không, và `tieBreak.note` nêu rõ lý do xếp trên/xếp sau môn kề sát — với Top 1 là so trực tiếp với Top 2 (ví dụ: “Hòa 60.00 điểm với Tiếng Anh (Top 2); xếp trên vì cùng áp lực/cày đề 5/5 nhưng tự tin thực tế 4/5 cao hơn 3/5.”).
- Chênh dưới 3 điểm nhưng không hòa: `gapNote` ghi rõ môn điểm cao hơn xếp trên vì `finalScore` cao hơn và tie-breaker chỉ dùng khi bằng điểm.
- Nhờ vậy thứ hạng luôn ổn định, không phụ thuộc thứ tự duyệt.

### 4. Các chỉ số kết quả

- `confidenceGap = |finalScore(Top 1) − finalScore(Top 2)|`, **làm tròn 1 chữ số thập phân** (tính theo cent để 0.35 ⇒ 0.4). `fitExplanation`, `gapNote` và giao diện dùng đúng con số này với `toFixed(1)`.
- `fitLevel`:
  - **Rất phù hợp**: điểm Top 1 ≥ 70 và gap ≥ 5.
  - **Khá phù hợp**: điểm Top 1 ≥ 60 và gap ≥ 3.
  - **Cân nhắc**: còn lại.
- `warning`: nếu `interest ≥ 4` và `pressure ≤ 2`, gắn đúng nhãn
  `Coi chừng thích phần vỏ, chưa hợp cường độ thi đấu` (cảnh báo “thích phần vỏ” nhưng chưa hợp cường độ luyện thi).
- Kết quả trả về: Top 1, Top 3 (kèm `commonMisconception`, `examReality`), 2 môn thấp nhất cần cân nhắc lại, lý do dạng mẫu cho từng môn trong Top 3, ghi chú gap/fit, và thông tin tie-breaker (`consulted`, `changed`, `note`).

## Cấu trúc thư mục

```
src/
  data/subjects.ts        13 môn, 65 câu hỏi, nhóm môn, hiểu lầm/đề thi thực tế, trait
  engine/
    recommend.ts          chấm điểm, điều chỉnh, xếp hạng, tie-breaker, lý do
    quiz.ts               chia trang (theo môn / trộn đều), PRNG có seed
    presets.ts            hồ sơ mẫu + điền ngẫu nhiên
    format.ts             xuất JSON + tóm tắt văn bản
    persistence.ts        lưu localStorage + cookie rút gọn dự phòng, chỉ “Làm lại” mới xóa
    *.test.ts             47 unit test
  components/
    HomeScreen.tsx        trang giới thiệu, phương pháp, hồ sơ mẫu, banner bài đã lưu, About người tạo + tem “Made with AI coding Agent”
    QuizScreen.tsx        làm bài, tiến độ, chuyển trang
    ResultsScreen.tsx     Top 1, Top 3, biểu đồ, điều chỉnh, CTA, nút Làm lại nổi bật
    GuideScreen.tsx       trang Cách dùng (#huong-dan) + FAQ
    RestartDialog.tsx     hộp thoại xác nhận xóa bài & làm lại
    LikertScale.tsx, WarningBanner.tsx, Brand.tsx
  App.tsx                 state machine, persistence, điều hướng, xuất/chép
  styles.css              design system + responsive
public/
  creator-avatar.png      ảnh đại diện người tạo (Lê Anh Quân) dùng trong mục About
  share-card.png          ảnh OG/Twitter 1200×630
  youtube-thumbnail.png   thumbnail YouTube 1280×720 (16:9), không có bản Stories
  share-preview.html      trang xem trước thẻ chia sẻ trên Zalo, Messenger, X, Telegram, Threads, YouTube
```

## Kiểm thử

47 test trong 4 tệp:

- `recommend.test.ts` — công thức điểm, điều chỉnh, đủ 13 môn, không NaN, xếp hạng/tie-breaker ổn định, cảnh báo, fit level, kết quả các hồ sơ mẫu.
- `quiz.test.ts` — 13 × 5 = 65 câu, không trùng câu, chế độ trộn đều (mỗi trang 5 môn × 5 chiều, mỗi môn đủ 5 chiều).
- `format.test.ts` — JSON export đủ trường, tên tệp, tóm tắt văn bản.
- `persistence.test.ts` — mã hóa/giải mã cookie, chịu dữ liệu rác, ưu tiên localStorage rồi mới đến cookie, thuộc tính cookie ghi/xóa.

## Ghi chú thiết kế

- Màu chủ đạo: giấy ấm `#f5efe3`, xanh rừng `#1d4a3c`, san hô `#df6843`, kem `#fbf7ef`; font Lora (tiêu đề) + Be Vietnam Pro (nội dung).
- **About người tạo** (`#about`): Lê Anh Quân (2012, lớp 9A1, Trường THCS Bảo Yên, tỉnh Lào Cai), mục đích làm app, liên kết GitHub (https://github.com/QLloveGit39) và Facebook (https://www.facebook.com/quaanlee212), kèm tem **“Made with AI coding Agent”** trên ảnh đại diện, trong ghi chú About và ở chân trang.
- Không có yêu cầu mạng khi sử dụng. Dữ liệu bài làm chỉ nằm trong trình duyệt của máy người dùng (`localStorage` + cookie dự phòng); không có backend, không theo dõi. Xuất JSON/chép tóm tắt do người dùng chủ động thực hiện. Xóa dữ liệu trang trong trình duyệt hoặc dùng chế độ ẩn danh cũng sẽ xóa bài đã lưu.

## Chia sẻ & triển khai

- Trang công khai: https://qllovegit39.github.io/dung-mon/ (GitHub Pages, nguồn: nhánh `gh-pages`, thư mục `/`).
- Ảnh chia sẻ 1200×630: `public/share-card.png` (font Lora + Be Vietnam Pro nhúng sẵn, tiếng Việt có dấu chuẩn); thẻ Open Graph / Twitter Card khai báo trong `index.html` với URL tuyệt đối (`og:image`, `og:image:url`, `og:image:secure_url`, `twitter:image`, `twitter:image:alt`).
  - **Zalo, Messenger, Threads, Telegram, Facebook** đọc thẻ Open Graph (ảnh 1200×630 + tiêu đề + mô tả + tên miền).
  - **X (Twitter)** đọc Twitter Card `summary_large_image`.
- **YouTube**: `public/youtube-thumbnail.png` kích thước 1280×720 (16:9), chữ lớn, tương phản cao — tải lên làm thumbnail video. Không tạo ảnh Stories/9:16.
- Trang xem trước: https://qllovegit39.github.io/dung-mon/share-preview.html (cũng có link từ trang Cách dùng) mô phỏng thẻ chia sẻ trên Zalo, Messenger, X, Telegram, Threads và thumbnail YouTube.
- Cập nhật bản mới: `npm run deploy` (build → đẩy `dist/` lên nhánh `gh-pages`). Sau khi đổi ảnh đại diện chia sẻ, dùng Facebook Sharing Debugger để làm mới cache (các nền tảng khác cũng có thể cần vài phút để đọc ảnh mới).
