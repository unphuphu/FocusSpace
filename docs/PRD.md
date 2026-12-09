# FocusSpace — Product Requirements Document (PRD)

| Mục | Giá trị |
|---|---|
| Phiên bản | 1.0 (MVP) |
| Ngày | 2026-12-08 |
| Vai trò soạn | Project Manager & Business Analyst |
| Trạng thái | Đã thống nhất với chủ dự án |
| Tài liệu liên quan | [TECH_ARCHITECTURE.md](./TECH_ARCHITECTURE.md), [PLAN.md](./PLAN.md) |

---

## 1. Tổng quan

### 1.1 Vấn đề
Người làm việc và học tập trên máy tính dễ bị phân tâm. Để tập trung, họ thường phải mở nhiều thứ cùng lúc: một tab YouTube phát nhạc lofi, một app white noise, một app Pomodoro, một app todo. Các công cụ này rời rạc, nhiều cái bắt đăng ký tài khoản, và giao diện không tạo được cảm giác "vào trạng thái".

### 1.2 Giải pháp
**FocusSpace** là một web app gom tất cả vào **một không gian làm việc tập trung, cá nhân hoá, dùng ngay không cần đăng ký**:
- Đồng hồ Pomodoro ở trung tâm.
- Nhạc lofi từ YouTube.
- Bộ trộn âm thanh nền (mưa, lửa trại, gió…).
- Hình nền thiên nhiên thư giãn.
- Todo list theo ngày.

### 1.3 Mục tiêu dự án
| # | Mục tiêu | Đo bằng |
|---|---|---|
| G1 | Học và thực hành quy trình **Planning → Design (Google Stitch) → Code (React)** có AI hỗ trợ | Hoàn thành đủ 3 giai đoạn, có tài liệu cho từng giai đoạn |
| G2 | Sản phẩm portfolio chất lượng cao, deploy public | URL Vercel hoạt động, đạt tiêu chí hoàn thành ở §7 |
| G3 | Người dùng mở trang là dùng được ngay | Bấm Start Pomodoro được trong ≤ 1 lần bấm sau khi trang tải xong |

### 1.4 Ngoài mục tiêu
Không tối ưu SEO hay analytics. Không kiếm tiền. Không xây hệ thống tài khoản ở MVP.

---

## 2. Người dùng mục tiêu

| Persona | Mô tả | Nhu cầu chính |
|---|---|---|
| **Sinh viên ôn thi** | 18–24 tuổi, học trên laptop, hay nghe lofi | Pomodoro, nhạc, danh sách việc trong ngày |
| **Lập trình viên hoặc người làm remote** | Làm việc dài trên desktop, thích không gian yên tĩnh | White noise, chế độ Zen, phím tắt |
| **Người dùng mobile hoặc tablet** | Đặt điện thoại hoặc iPad cạnh bàn làm "đồng hồ tập trung" | Giao diện mobile đẹp, dễ chạm, cài được lên màn hình chính |

---

## 3. Phạm vi

### 3.1 Trong phạm vi (MVP)
1. Đồng hồ Pomodoro (F1)
2. Trình phát nhạc YouTube (F2)
3. Bộ trộn âm thanh nền (F3)
4. Hình nền tuỳ chỉnh (F4)
5. Todo list theo ngày (F5)
6. Cài đặt, chế độ Zen, phím tắt (F6)
7. Giao diện responsive cho desktop, tablet, mobile; PWA tối giản (F7)

### 3.2 Ngoài phạm vi (giai đoạn 2 trở đi)
| Hạng mục | Ghi chú |
|---|---|
| Tài khoản và đồng bộ dữ liệu nhiều thiết bị | Dự kiến làm backend **Spring Boot** |
| Video hoặc ảnh động làm hình nền | Tốn băng thông và chỗ lưu trữ |
| Upload ảnh nền từ máy | Cần IndexedDB |
| Hàng đợi nhạc, danh sách yêu thích | |
| User tự lưu preset âm thanh | MVP chỉ có 3 preset có sẵn |
| Thống kê Pomodoro (biểu đồ, lịch sử) | MVP chỉ hiện "Session #n hôm nay" |
| Đa ngôn ngữ (i18n) | MVP chỉ có tiếng Anh |
| PWA offline (service worker) | |
| Phát nhạc khi khoá màn hình hoặc chuyển app trên mobile | **Giới hạn của nền tảng**, không làm được (xem §6.3) |

---

## 4. Yêu cầu chức năng

Quy ước độ ưu tiên: **P0** là bắt buộc cho MVP, **P1** là nên có trong MVP, **P2** là có thì tốt.

### F1. Đồng hồ Pomodoro (vị trí trung tâm)

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| F1.1 | Có 3 chế độ: **Focus** (mặc định 25 phút), **Short Break** (5 phút), **Long Break** (15 phút). Chuyển chế độ bằng các tab dạng pill phía trên đồng hồ. | P0 |
| F1.2 | Có các nút **Start/Pause**, **Reset** và **Skip** (bỏ qua để sang phiên kế tiếp). | P0 |
| F1.3 | Hiện thời gian dạng `MM:SS` (font mono) trong một **vòng tròn tiến trình** chạy theo thời gian còn lại. | P0 |
| F1.4 | Tự chuyển sang **Long Break sau mỗi 4 phiên Focus**. Số phiên trước nghỉ dài chỉnh được, từ 2 đến 8. | P0 |
| F1.5 | User chỉnh được thời lượng từng chế độ trong Settings: Focus 1–90 phút, Break 1–30 phút. | P0 |
| F1.6 | Khi hết giờ thì phát chuông báo, kèm **thông báo trình duyệt** nếu user đã cho phép. Chỉ xin quyền thông báo lần đầu user bấm Start. | P0 |
| F1.7 | Khi timer đang chạy, tiêu đề tab hiện thời gian còn lại, ví dụ `18:42 · Focus — FocusSpace`. | P0 |
| F1.8 | Có tuỳ chọn **Auto-start** để tự bắt đầu phiên kế tiếp. Mặc định **tắt**. | P1 |
| F1.9 | Timer **không bị lệch** khi tab chạy ngầm. Nếu đóng rồi mở lại trang khi timer đang chạy, timer khôi phục đúng thời gian còn lại; nếu thời điểm kết thúc đã qua thì chuyển sang trạng thái "Hoàn thành". | P0 |
| F1.10 | Hiện "Session #n" là số phiên Focus đã hoàn thành **trong ngày**. Số này về 0 lúc 00:00. | P1 |
| F1.11 | Vòng tròn "thở" nhẹ khi đang chạy (scale 1 → 1.02, chu kỳ 4 giây). Tắt hiệu ứng nếu user bật `prefers-reduced-motion`. | P2 |

**Tiêu chí chấp nhận (ví dụ):**
- *Given* timer Focus 25:00 đang chạy, *when* user chuyển sang tab khác 10 phút rồi quay lại, *then* timer hiện khoảng 15:00, sai số ≤ 1 giây.
- *Given* user hoàn thành phiên Focus thứ 4, *when* timer về 00:00, *then* chế độ kế tiếp là Long Break.

### F2. Trình phát nhạc YouTube

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| F2.1 | Có danh sách **6 video chọn lọc**, giống vibe-space-studio (2026-12-09): 1 A.M / 2 A.M Study Session, Cozy Coffee Shop Jazz, Jazz × Lofi Hip Hop, Rainy Day Jazz Café, Meditation - Monoman. Mỗi mục có thumbnail và tên. Mặc định chọn **1 A.M Study Session**. Video thường (không phải live): phát hết thì tự chuyển sang video kế. | P0 |
| F2.2 | **Không tự phát**: user phải bấm Play, vì trình duyệt chặn autoplay có âm thanh. | P0 |
| F2.3 | User **dán link YouTube** được: video (`watch?v=`, `youtu.be/`), playlist (`list=`), livestream, hoặc ID video. Link không hợp lệ thì báo lỗi rõ ràng. | P0 |
| F2.4 | **Tìm kiếm**: user gõ từ khoá rồi nhấn Enter (có debounce 500ms), nhận tối đa **10 kết quả** gồm thumbnail, tiêu đề, kênh. Bấm vào một kết quả là phát ngay. | P0 |
| F2.5 | Khi hết quota tìm kiếm hoặc API lỗi, hiện thông báo: *"Search is temporarily unavailable — paste a YouTube link instead."* | P0 |
| F2.6 | Có các nút **Play/Pause**, **Next/Prev** (chỉ bật khi đang phát playlist hoặc danh sách chọn lọc), **thanh âm lượng** (0–100) và **Mute**. | P0 |
| F2.7 | Hiện "Now Playing" gồm thumbnail, tiêu đề, trạng thái phát. | P0 |
| F2.8 | Nhớ bài cuối cùng và âm lượng khi mở lại trang. Không tự phát lại. | P0 |
| F2.9 | Player dùng **youtube-nocookie.com** (chế độ bảo mật nâng cao). | P0 |
| F2.10 | Trên **iOS**, ẩn thanh âm lượng YouTube và hiện ghi chú *"Use your device volume buttons"*. | P0 |

### F3. Bộ trộn âm thanh nền (Ambient Mixer)

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| F3.1 | Có **8 âm thanh**: Rain, Thunder, Wind, Forest & Birds, Campfire, Ocean Waves, Café, Keyboard. Mỗi âm thanh có icon, tên, công tắc bật/tắt và thanh âm lượng riêng (0–100%). | P0 |
| F3.2 | Bật **nhiều âm thanh cùng lúc**, không giới hạn số lượng. Âm thanh lặp liền mạch, không bị khựng. | P0 |
| F3.3 | Có **âm lượng tổng** (master) và nút **Mute all**. | P0 |
| F3.4 | Âm thanh nền **độc lập với nhạc YouTube**, phát song song được. | P0 |
| F3.5 | **Lazy load**: file âm thanh chỉ tải khi user bật âm thanh đó lần đầu. Trong lúc tải, công tắc hiện trạng thái loading. | P0 |
| F3.6 | Thanh âm lượng từng âm thanh **hoạt động được trên iOS** (dùng Web Audio API). | P0 |
| F3.7 | Có **3 preset**: *Rainy Café* (Rain + Café + Thunder nhỏ), *Forest Camp* (Forest + Campfire + Wind), *Ocean Night* (Ocean + Wind). Bấm preset là áp dụng bản mix tương ứng. | P1 |
| F3.8 | Nhớ bản mix (âm thanh nào bật, mức âm lượng) khi mở lại trang. Âm thanh chỉ phát sau khi user tương tác với trang. | P0 |
| F3.9 | File âm thanh có giấy phép **CC0 hoặc Pixabay License** (ngoại lệ 2026-12-09: 7 file lấy từ nguồn vibe-space, dùng nguyên file gốc 0.6–19MB, phát dạng stream, xem CREDITS), lưu trong project, mỗi file khoảng 0.5–1MB. Nguồn và giấy phép ghi trong `src/features/ambient/audio/CREDITS.md`. | P0 |

### F4. Hình nền

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| F4.1 | Kho **8 ảnh** chất lượng cao từ Unsplash: Pine Forest, Ocean, Mountains, Beach, Rainy Window, Cozy Café, Cozy Room, City Night. Hiện dạng lưới thumbnail; ảnh đang chọn có viền nhấn màu và dấu tích. | P0 |
| F4.2 | Ảnh nền có hiệu ứng **Ken Burns** (zoom và trượt rất chậm, khoảng 40–60 giây mỗi chu kỳ) để tạo cảm giác "sống". Tắt hiệu ứng khi `prefers-reduced-motion`. | P1 |
| F4.3 | User **dán URL ảnh** riêng. Nếu ảnh không tải được thì báo lỗi và giữ ảnh cũ. | P0 |
| F4.4 | Thanh chỉnh **độ tối lớp phủ** (0–70%, mặc định 25%) để chữ luôn dễ đọc. | P0 |
| F4.5 | Tải ảnh theo kích thước màn hình (mobile khoảng 1080px, desktop khoảng 1920px). Chuyển ảnh có hiệu ứng mờ dần (crossfade). | P1 |
| F4.6 | Nhớ ảnh nền và độ tối lớp phủ khi mở lại trang. | P0 |

### F5. Todo list theo ngày

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| F5.1 | Thêm task bằng ô nhập rồi nhấn Enter hoặc bấm nút **+**. Tiêu đề task dài 1–120 ký tự. | P0 |
| F5.2 | Mỗi task có tuỳ chọn **"Repeat daily"** (lặp lại hằng ngày, icon 🔁). | P0 |
| F5.3 | Tích hoặc bỏ tích hoàn thành. Task đã xong bị gạch ngang và mờ đi. | P0 |
| F5.4 | Sửa tiêu đề (bấm đúp trên desktop, bấm vào task trên mobile) và xoá task. | P0 |
| F5.5 | Hiện tiến độ trong ngày, ví dụ `2 of 5 completed · 40%`, kèm thanh tiến độ. | P0 |
| F5.6 | **Reset hằng ngày** lúc **00:00 theo giờ máy của user**: task lặp lại được **bỏ tích**, task một lần bị **xoá**. Reset chạy khi mở trang mà ngày đã đổi, **và** khi trang đang mở mà đồng hồ qua 00:00. | P0 |
| F5.7 | Sắp xếp lại task bằng kéo thả (trên mobile thì nhấn giữ rồi kéo). | P2 |
| F5.8 | Danh sách trống thì hiện gợi ý: *"Plan your day — add your first task"*. | P1 |

**Tiêu chí chấp nhận:**
- *Given* hôm qua có task lặp lại A (đã tích) và task một lần B (đã tích), *when* user mở trang hôm nay, *then* A vẫn còn và chưa tích, còn B không còn trong danh sách.

### F6. Cài đặt, chế độ Zen, phím tắt

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| F6.1 | Panel **Settings** gồm: thời lượng Pomodoro, số phiên trước nghỉ dài, Auto-start, âm báo (bật/tắt), quyền thông báo, độ tối lớp phủ. Settings gộp chung panel với Background. | P0 |
| F6.2 | **Chế độ Zen**: ẩn toàn bộ giao diện, chỉ còn đồng hồ và hình nền. Thoát bằng phím Esc, phím Z, hoặc bấm vào màn hình. | P1 |
| F6.3 | **Phím tắt** trên desktop: `Space` để Start/Pause, `R` để Reset, `M` để Mute tất cả âm thanh, `Z` để bật/tắt Zen, `Esc` để đóng panel. Phím tắt không chạy khi đang gõ trong ô nhập. | P1 |
| F6.4 | Có nút "Reset all settings" (có hỏi xác nhận) để xoá dữ liệu localStorage. | P2 |

### F7. Giao diện, responsive, PWA

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| F7.1 | **Desktop và mobile có độ ưu tiên ngang nhau**. Cả hai đều được thiết kế và kiểm thử. | P0 |
| F7.2 | **Desktop (≥ 1024px)**: header trên cùng, đồng hồ ở giữa, **dock 4 nút** (Music, Ambient, Tasks, Background & Settings) ở đáy. **Mỗi lúc chỉ mở 1 panel**, panel trượt ra từ cạnh phải và rộng khoảng 400px. Đồng hồ luôn nhìn thấy. | P0 |
| F7.3 | **Tablet (768–1023px)**: dùng bố cục desktop, panel rộng khoảng 360px. | P0 |
| F7.4 | **Mobile dọc (< 768px)**: header gọn, đồng hồ vòng tròn khoảng 240px với số đếm cỡ 56px, dock cố định ở đáy có chừa **safe area**. Panel mở dạng **bottom sheet** (cao tối đa 85%, **vuốt xuống để đóng**, có thanh kéo), phía trên vẫn thấy một phần đồng hồ. | P0 |
| F7.5 | **Mobile ngang**: đồng hồ bên trái, dock thành cột dọc bên phải, panel hiện ở bên phải. Chỉ yêu cầu dùng được. | P1 |
| F7.6 | Mọi vùng chạm có kích thước **≥ 44×44px**. Hỗ trợ màn hình rộng từ **360px**. | P0 |
| F7.7 | Đóng panel bằng cách bấm ra ngoài, nhấn Esc, hoặc vuốt xuống trên mobile. | P0 |
| F7.8 | **PWA tối giản**: có web manifest, icon (192, 512, maskable), `theme-color`, hiển thị standalone. Cài được lên màn hình chính trên Android và iOS. | P1 |
| F7.9 | **Accessibility**: dùng được hoàn toàn bằng bàn phím, có focus ring rõ ràng, `aria-label` cho các nút chỉ có icon, độ tương phản chữ ≥ 4.5:1 (WCAG AA), tôn trọng `prefers-reduced-motion`. | P0 |

---

## 5. Thiết kế giao diện (định hướng)

Lấy cảm hứng **phong cách và màu sắc** từ `vibe-space-studio.vercel.app` (kính mờ tối, nhấn xanh mint), nhưng **bố cục chi tiết và nhận diện là của riêng FocusSpace**. Token chi tiết nằm trong [TECH_ARCHITECTURE.md §5](./TECH_ARCHITECTURE.md#5-design-system--tokens).

| Yếu tố | Định hướng |
|---|---|
| Không khí | Tối, yên tĩnh, thiên nhiên. Kính mờ (glassmorphism) đặt trên ảnh nền. |
| Màu nhấn | Xanh mint `#6BFB9A`, có glow nhẹ |
| Font | **Outfit** cho giao diện, **JetBrains Mono** cho số đồng hồ và số liệu |
| Hình khối | Pill cho tab, nút và dock; bo góc 20px cho panel; nút icon tròn |
| Chuyển động | Hiệu ứng spring nhẹ khi hover hoặc mở panel; Ken Burns cho nền; tất cả tắt khi `prefers-reduced-motion` |

**Danh sách 11 màn hình cần thiết kế trên Google Stitch** (kèm 1 Design System):

| # | Thiết bị | Màn hình |
|---|---|---|
| D1 | Desktop | Màn hình chính, trạng thái nghỉ (timer 25:00, dock, không mở panel) |
| D2 | Desktop | Đang chạy focus (ring tiến trình, nút Pause, Session #n) |
| D3 | Desktop | Panel Music (Now Playing, ô tìm kiếm và kết quả, stream chọn lọc, ô dán link) |
| D4 | Desktop | Panel Ambient Mixer (8 âm thanh, master, preset) |
| D5 | Desktop | Panel Tasks (danh sách, tiến độ, task lặp lại) |
| D6 | Desktop | Panel Background & Settings (lưới ảnh, URL, lớp phủ, cài đặt Pomodoro) |
| M1 | Mobile | Màn hình chính (dùng chung cho trạng thái đang chạy) |
| M2 | Mobile | Music sheet |
| M3 | Mobile | Ambient sheet |
| M4 | Mobile | Tasks sheet |
| M5 | Mobile | Background & Settings sheet |

---

## 6. Yêu cầu phi chức năng

### 6.1 Hiệu năng
- Trang ban đầu tải ≤ 250KB JS (đã gzip), chưa tính ảnh nền, YouTube và âm thanh.
- Player YouTube và file âm thanh **không chặn** lần hiển thị đầu tiên. Âm thanh chỉ tải khi user bật.
- Lighthouse: **desktop ≥ 90** (Performance, Accessibility, Best Practices); **mobile ≥ 85** Performance và **≥ 90** Accessibility.

### 6.2 Quyền riêng tư và bảo mật
- Không thu thập dữ liệu cá nhân. Không cần tài khoản. Mọi dữ liệu nằm trong localStorage của trình duyệt.
- YouTube API key **chỉ nằm ở serverless function**, không bao giờ xuất hiện trong code phía trình duyệt.
- Player dùng youtube-nocookie.com.

### 6.3 Tương thích và giới hạn nền tảng
- Hỗ trợ: phiên bản mới nhất của **Chrome, Edge, Firefox, Safari** (macOS và iOS), Chrome Android.
- **Giới hạn đã biết** (ghi rõ để không bị coi là lỗi):
  1. Trình duyệt **chặn autoplay**: nhạc và âm thanh chỉ phát sau khi user tương tác.
  2. **iOS không cho chỉnh âm lượng** player YouTube bằng code, nên ẩn thanh âm lượng (F2.10).
  3. **Khoá màn hình hoặc chuyển app trên mobile** sẽ làm dừng YouTube nhúng; âm thanh nền có thể dừng theo.
  4. Tìm kiếm YouTube bị giới hạn khoảng 100 lượt mỗi ngày (quota miễn phí 10.000 đơn vị, mỗi lượt tìm tốn 100 đơn vị). Đã giảm bớt bằng cache 24 giờ.
  5. localStorage chỉ gắn với một trình duyệt trên một thiết bị, nên **không đồng bộ** giữa các thiết bị.

### 6.4 Dữ liệu lưu cục bộ
| Nhóm | Nội dung |
|---|---|
| Pomodoro | Cấu hình thời lượng, chế độ hiện tại, thời điểm kết thúc, số phiên trong ngày |
| Music | Nguồn nhạc cuối cùng, âm lượng, trạng thái mute |
| Ambient | Âm thanh đang bật, âm lượng từng cái, master |
| Background | Ảnh nền hoặc URL, độ tối lớp phủ |
| Todo | Danh sách task, ngày reset gần nhất |

---

## 7. Tiêu chí hoàn thành (Definition of Done)

Một tính năng chỉ được coi là xong khi đạt **tất cả** các điều sau:
1. Đáp ứng mọi yêu cầu P0 của tính năng đó và tiêu chí chấp nhận tương ứng.
2. Có unit test cho logic chính. **Coverage ≥ 70%** cho phần logic (store, hooks, utils).
3. **Không lỗi** TypeScript (`tsc --noEmit`) và ESLint. CI trên GitHub Actions chạy xanh.
4. Khớp với thiết kế Stitch trên cả desktop và mobile.
5. Đã kiểm thử thủ công trên Chrome desktop và **ít nhất 1 thiết bị mobile thật** (iOS hoặc Android).
6. Bản preview trên Vercel hoạt động; PR đã được review và merge vào `main`.

**Điều kiện phát hành MVP:** mọi tính năng F1–F7 đều đạt mục 1–6, Lighthouse đạt ngưỡng ở §6.1, và chạy được trên 4 trình duyệt ở §6.3.

---

## 8. Rủi ro và giả định

| # | Rủi ro / giả định | Ảnh hưởng | Cách giảm thiểu |
|---|---|---|---|
| R1 | Hết quota YouTube Search | Không tìm được nhạc | Cache 24 giờ, chỉ tìm khi nhấn Enter, luôn cho phép dán link thay thế |
| R2 | Video hoặc stream chọn lọc bị gỡ hoặc chặn nhúng | Mất bài mặc định | Bắt sự kiện `onError` của player rồi tự chuyển sang stream kế tiếp; danh sách stream nằm trong file cấu hình dễ sửa |
| R3 | Giới hạn âm thanh của iOS | Trải nghiệm mobile kém hơn | Dùng Web Audio API cho âm thanh nền và ghi rõ giới hạn (§6.3) |
| R4 | Design xuất từ Stitch khác với token đã chốt | Giao diện thiếu nhất quán | Tạo Design System trên Stitch trước; khi code thì viết lại thành component dùng token |
| R5 | Ảnh Unsplash bị đổi hoặc xoá | Mất hình nền | Lưu danh sách ảnh trong file cấu hình; có ảnh dự phòng là gradient |
| G1 | Giả định chủ dự án có khoảng 10 giờ mỗi tuần trong 5 tuần | Tiến độ | Kế hoạch chia theo milestone, mỗi milestone đều deploy được |

---

## 9. Thuật ngữ

| Thuật ngữ | Giải thích |
|---|---|
| Pomodoro | Phương pháp làm việc theo chu kỳ: tập trung 25 phút, nghỉ 5 phút, sau 4 chu kỳ thì nghỉ dài |
| Glassmorphism | Phong cách giao diện "kính mờ": nền bán trong suốt, làm mờ phần phía sau, viền mảnh |
| PWA | Progressive Web App: web có thể cài lên màn hình chính như một app |
| Bottom sheet | Panel trượt lên từ đáy màn hình trên mobile |
| Ken Burns | Hiệu ứng zoom và trượt chậm trên ảnh tĩnh |
| Quota | Giới hạn số lần gọi API mỗi ngày |
