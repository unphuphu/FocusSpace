# FocusSpace — Kế hoạch triển khai (PLAN)

| Mục | Giá trị |
|---|---|
| Phiên bản | 1.0 (MVP) |
| Ngày bắt đầu dự kiến | Tuần của 2026-12-14 |
| Thời lượng | **5 tuần × khoảng 10 giờ/tuần ≈ 50 giờ** |
| Quy trình | **Planning → Design (Google Stitch) → Code (React)** |
| Tài liệu liên quan | [PRD.md](./PRD.md), [TECH_ARCHITECTURE.md](./TECH_ARCHITECTURE.md) |

---

## 0. Tiến độ hiện tại (cập nhật 2026-12-08)

**Tổng quan:** M1 ✅ · M2 ✅ (chưa deploy) · M3 ✅ · M4 ✅ · M5 🟡 đang làm. **259 test pass, coverage 96% lines, JS 95KB gzip.**
Cách làm: nền móng do lead dựng, sau đó **5 subagent làm song song** 5 tính năng (mỗi agent chỉ sửa thư mục của mình).

| Milestone | Trạng thái | Ghi chú |
|---|---|---|
| M1 Design Ready | ✅ Xong | Design System "FocusSpace Zen Glass" + 10/11 màn trên Stitch, export vào `docs/design/`. M5 Stitch không sinh được → dựng theo D6 |
| M2 Core Focus | ✅ Code xong · ⬜ Deploy | Pomodoro + Todo xong, CI có sẵn. **Chưa kết nối Vercel** nên chưa có URL Production |
| M3 Soundscape | ✅ Xong | Music + search API + Ambient Mixer (7 âm thanh lấy từ nguồn của vibe-space + keyboard CC0) |
| M4 Feature Complete | ✅ Xong | Background, Customize, Zen, phím tắt, PWA, bố cục xoay ngang. Lighthouse 100/100/100 |
| M5 MVP Launch | 🟡 Đang làm | Lighthouse đạt (desktop và mobile: Performance 100, Accessibility 100, Best Practices 100). Còn: test thiết bị thật, deploy Vercel |

### Chi tiết từng việc

| # | Việc | Trạng thái | Kết quả / ghi chú |
|---|---|---|---|
| 1.1 | PRD, TECH_ARCHITECTURE, PLAN | ✅ | `docs/*.md` |
| 1.2 | Stitch project + Design System | ✅ | project `16526065787639961512`, asset `2996907032820572243` |
| 1.3–1.5 | 11 màn hình | ✅ 10/11 | D1–D6, M1–M4. M5 dùng D6. D3–D6 có vài mảng "rác" Stitch chèn sau panel (bỏ qua khi code) |
| 1.6 | Export ảnh + HTML | ✅ | `docs/design/*.jpg|.html` + README |
| 2.1 | Khởi tạo project | ✅ | Vite 8, React 19, TS 6 (strict), Tailwind 4, Zustand 5, Vitest 5 |
| 2.2 | CI + Vercel | 🟡 | GitHub Actions xong (`.github/workflows/ci.yml`). **Vercel chưa kết nối** |
| 2.3 | Token + UI kit | ✅ | Button, IconButton, PillTabs, Slider, Toggle, TextInput, ProgressRing, GlassPanel |
| 2.4 | UI shell + Sheet | ✅ | Side panel ↔ bottom sheet, vuốt đóng, focus trap, Esc, safe area, `dvh` |
| 2.5 | Pomodoro | ✅ | 63 test, coverage 98% lines. Timer theo `endAt`, chime Web Audio, Notification, tiêu đề tab |
| 2.6 | Todo | ✅ | 23 test, coverage 100% lines. Reset 00:00, task lặp lại |
| 3.1 | YouTube API key | ⬜ | **Cần chủ dự án**: tạo key, thêm `YOUTUBE_API_KEY` vào Vercel |
| 3.2 | `api/youtube-search.ts` | ✅ | Test 405/400/500/200/429/502, cache 24h |
| 3.3 | `parseYoutubeUrl` | ✅ | 47 test case |
| 3.4–3.5 | Player + MusicPanel | ✅ | 100 test (music + api). 2026-12-09: danh sách mặc định đổi sang 6 video của vibe-space (đã xác minh cho nhúng); hết video tự chuyển bài; stream cũ đã lưu được đưa về mặc định mới |
| 3.6 | 8 file âm thanh | ✅ | 2026-12-09: 7 file (rain, thunder, wind, forest, campfire, ocean, cafe) đổi sang nguồn vibe-space dùng (karthiknvd/noctune, bradtraversy/ambient-sound-mixer); keyboard giữ CC0. Dùng **nguyên file gốc, giống từng byte** (0.6–19MB, chỉ tải khi bật); engine đổi sang stream `<audio>` + GainNode để không tốn RAM. Các bản nén lại trước đó gây ù/giảm chất lượng nên bỏ. ⚠️ Giấy phép gốc chưa xác minh được, xem `src/features/ambient/audio/CREDITS.md`. **Cần nghe thử bằng tai** |
| 3.7–3.8 | audioEngine + AmbientPanel | ✅ | 33 test. Web Audio GainNode (chạy được trên iOS), lazy load, preset, mute all |
| 4.1 | Background | ✅ | 37 test. 8 ảnh Unsplash (HTTP 200), crossfade, Ken Burns, min overlay cho ảnh sáng |
| 4.2 | Settings | ✅ | `TimerSettings` (Customize → tab Timer), nút Reset all settings |
| 4.3 | Zen + phím tắt | ✅ | Space/R/M/Z/Esc qua registry `registerShortcut` |
| 4.4 | Mobile ngang, tablet | ✅ | Variant `short` (ngang, cao ≤ 500px): timer thu nhỏ, dock dọc bên phải, panel cạnh dock. Đã chụp 844×390, 360×740, 820×1180 |
| 4.5 | PWA | ✅ | Manifest, icon 192/512/maskable, theme-color |
| 4.6 | Rà soát a11y | ✅ | Lighthouse Accessibility 100 (desktop + mobile). Sửa nhãn dock khớp chữ hiển thị |
| 4.7 | So khớp Stitch | 🟡 | Đã chụp desktop 1440×900 + mobile 390×844, sửa độ tương phản nút icon |
| 5.1 | Coverage ≥ 70% | ✅ | 96% lines toàn dự án |
| 5.2 | Checklist thủ công trên thiết bị thật | ⬜ | Cần chủ dự án (iPhone, Android) |
| 5.3 | Lighthouse | ✅ | 100/100/100 desktop và mobile (bản build local) |
| 5.4 | Sửa lỗi | 🟡 | Đã sửa: độ tương phản nút icon, bố cục xoay ngang, nhãn dock |
| 5.5 | README + tag v1.0.0 + deploy | ⬜ | Chờ kết nối Vercel |

### Việc tồn đọng / cần quyết định
1. **Vercel**: kết nối repo để có Preview/Production URL (chủ dự án thao tác trên vercel.com).
2. **YouTube API key**: chưa có → tìm kiếm hiện báo "Search is temporarily unavailable…". Dán link và stream có sẵn vẫn chạy.
3. **Credit ảnh Unsplash**: mới ghi được tác giả 1/8 ảnh, cần bổ sung trong `src/features/background/scenes.ts`.
4. Phím **M** chưa tắt tiếng chuông Pomodoro (chỉ tắt nhạc + âm thanh nền).
5. Notification trên **Android Chrome** cần service worker → giai đoạn 2.
6. Chưa test trên thiết bị thật (iOS/Android) và chưa chạy Lighthouse.
7. Nghe thử 8 loop âm thanh nền (điểm nối vòng lặp mới kiểm tra bằng đo đạc).

---

## 1. Tổng quan lộ trình

```
Tuần 1  ████████  Planning ✔ + Design System + 11 màn hình Stitch        → M1 Design Ready
Tuần 2  ████████  Nền móng dự án + UI shell + Pomodoro + Todo            → M2 Core Focus (deploy)
Tuần 3  ████████  Music (YouTube + search API) + Ambient Mixer           → M3 Soundscape (deploy)
Tuần 4  ████████  Background + Settings + Zen + phím tắt + PWA          → M4 Feature Complete
Tuần 5  ████████  Test thiết bị thật, Lighthouse, sửa lỗi, phát hành    → M5 MVP Launch 🚀
```

Kết thúc mỗi milestone đều **deploy được** lên Vercel: M2 trở đi có bản Production chạy thật.

| Milestone | Kết quả | Tiêu chí hoàn thành |
|---|---|---|
| **M1 – Design Ready** | Design System + 11 màn hình trên Stitch, đã export vào `docs/design/` | Chủ dự án duyệt toàn bộ thiết kế |
| **M2 – Core Focus** | Pomodoro và Todo chạy trên desktop và mobile | F1 và F5 đạt mọi yêu cầu P0; CI xanh; có URL Production |
| **M3 – Soundscape** | Nhạc YouTube (kể cả tìm kiếm) và Ambient Mixer | F2 và F3 đạt P0; nghe thử ổn trên iPhone thật |
| **M4 – Feature Complete** | Background, Settings, Zen, phím tắt, PWA | F4, F6, F7 đạt P0; toàn bộ P1 xong hoặc đã chuyển sang backlog có ghi lý do |
| **M5 – MVP Launch** | Phát hành bản 1.0 | Đạt Definition of Done (PRD §7) và ngưỡng Lighthouse |

---

## 2. Kế hoạch chi tiết

Quy ước: ⏱ là số giờ ước tính; 🎨 là việc thiết kế; 💻 là code; 🧪 là test; 📦 là hạ tầng.

### Tuần 1 — Design (M1) · khoảng 10 giờ

| # | Việc | ⏱ | Kết quả |
|---|---|---|---|
| 1.1 | ✔ Viết PRD, TECH_ARCHITECTURE, PLAN | (đã xong) | `docs/*.md` |
| 1.2 | 🎨 Tạo **project FocusSpace** và **Design System** trên Stitch từ token (TECH §5): màu, font Outfit và JetBrains Mono, bo góc, phong cách kính mờ | 1 | Design System trên Stitch |
| 1.3 | 🎨 Thiết kế **D1 màn hình chính** và **D2 đang chạy** (desktop). Chốt bố cục header, timer, dock | 2 | 2 màn hình |
| 1.4 | 🎨 Thiết kế **D3 Music, D4 Ambient, D5 Tasks, D6 Background & Settings** (desktop, mỗi lúc 1 panel bên phải) | 3 | 4 màn hình |
| 1.5 | 🎨 Thiết kế **M1–M5** cho mobile 390×844: màn hình chính và 4 bottom sheet | 3 | 5 màn hình |
| 1.6 | 🎨 Rà soát độ nhất quán: token, kích thước vùng chạm ≥ 44px, độ tương phản. Export ảnh và HTML vào `docs/design/` | 1 | `docs/design/*` |

**Prompt gợi ý cho Stitch (D1):**
> *Desktop 1440×900 focus app "FocusSpace". Full-bleed misty pine forest photo with 25% dark overlay. Top bar: "FocusSpace" wordmark in mint #6BFB9A (Outfit Bold), right side Zen and Settings icon buttons. Center: pill tabs Focus / Short Break / Long Break, below a 300px circular glass ring with thin mint progress stroke, "25:00" in JetBrains Mono 80px mint with soft glow, label "SESSION #1" small uppercase slate-400. Below: round ghost Reset button, mint pill "Start" button, round ghost Skip button. Bottom center: floating glass pill dock with 4 circular icon buttons (Music, Ambient, Tasks, Background). Glassmorphism: slate-900 45% fill, 24px backdrop blur, 1px white 8% border, 20px radius.*

### Tuần 2 — Nền móng + Pomodoro + Todo (M2) · khoảng 10 giờ

| # | Việc | ⏱ | Kết quả |
|---|---|---|---|
| 2.1 | 📦 Khởi tạo project Vite + React + TypeScript; cài Tailwind v4, Zustand, lucide-react, Vitest, ESLint, Prettier; tạo cấu trúc thư mục (TECH §3) | 1 | Project chạy `npm run dev` |
| 2.2 | 📦 Tạo GitHub Actions CI, kết nối Vercel, deploy trang trống | 0.5 | CI xanh, có URL Production |
| 2.3 | 💻 Khai báo design token trong `@theme`, tải font; viết các component UI cơ bản: `GlassPanel`, `IconButton`, `PillTabs`, `Toggle`, `Slider`, `TextInput`, `ProgressRing` | 2 | `components/ui/*` |
| 2.4 | 💻 Viết UI shell: `App` layout, `Header`, `Dock`, `uiStore`, `Sheet` (side panel ↔ bottom sheet, vuốt để đóng, focus trap, Esc), safe area, `dvh` | 2 | Mở/đóng 4 panel rỗng trên desktop và mobile |
| 2.5 | 💻🧪 **Pomodoro**: `timerEngine` (hàm thuần + test), `pomodoroStore` (persist, khôi phục `endAt`), `PomodoroTimer` UI, chime, Notification, tiêu đề tab, Session #n | 2.5 | F1 đạt P0 |
| 2.6 | 💻🧪 **Todo**: `todoStore`, `dailyReset` (hàm thuần + test chuyển ngày), `useDayChange`, `TodoPanel` (thêm, tích, sửa, xoá, tiến độ, Repeat daily) | 2 | F5 đạt P0 |

**Kiểm tra cuối tuần 2:** chạy được trên Chrome desktop và mobile thật; merge vào `main`; có URL Production.

### Tuần 3 — Music + Ambient (M3) · khoảng 10 giờ

| # | Việc | ⏱ | Kết quả |
|---|---|---|---|
| 3.1 | 📦 Tạo YouTube Data API key trên Google Cloud, **giới hạn key chỉ dùng cho YouTube Data API**, thêm `YOUTUBE_API_KEY` vào Vercel env | 0.5 | Key sẵn sàng |
| 3.2 | 💻🧪 `api/youtube-search.ts`: validate, gọi upstream, rút gọn response, header cache, xử lý 429 và 502, kèm test | 1.5 | Endpoint chạy trên Preview |
| 3.3 | 💻🧪 `parseYoutubeUrl` + bộ test (≥ 15 trường hợp: watch, youtu.be, live, shorts, embed, playlist, ID, link sai) | 1 | Test xanh |
| 3.4 | 💻 `youtubePlayer` wrapper (tải API theo nhu cầu, nocookie, sự kiện, xử lý lỗi rồi chuyển stream kế), `musicStore`, `curatedStreams` (6 stream, **kiểm tra cho phép nhúng**) | 2 | Phát, dừng, chỉnh âm lượng |
| 3.5 | 💻 `MusicPanel`: Now Playing, danh sách chọn lọc, ô dán link, tìm kiếm (debounce, AbortController, loading/empty/error), ẩn thanh âm lượng trên iOS | 1.5 | F2 đạt P0 |
| 3.6 | 🎨 Tìm và chuẩn bị **8 file âm thanh CC0/Pixabay**: cắt để lặp liền mạch, nén MP3 128kbps mono ≤ 1MB, ghi `CREDITS.md` | 1.5 | `src/features/ambient/audio/*` |
| 3.7 | 💻🧪 `audioEngine` (AudioContext, gain từng âm thanh, master, lazy decode, mở khoá âm thanh khi user tương tác, suspend khi không dùng) kèm test với mock | 1.5 | Engine chạy |
| 3.8 | 💻 `ambientStore` + `AmbientPanel` (8 âm thanh, master, Mute all, 3 preset, trạng thái loading) | 0.5 | F3 đạt P0 |

**Kiểm tra cuối tuần 3:** trên **iPhone thật**, thanh âm lượng âm thanh nền hoạt động và YouTube cùng âm thanh nền phát song song được.

### Tuần 4 — Background + Settings + hoàn thiện (M4) · khoảng 10 giờ

| # | Việc | ⏱ | Kết quả |
|---|---|---|---|
| 4.1 | 💻 `scenes.ts` (8 ảnh Unsplash, có ghi tên tác giả), `BackgroundLayer` (crossfade, chọn kích thước ảnh, Ken Burns, lớp phủ), `BackgroundPanel` (lưới ảnh, URL riêng, thanh lớp phủ) | 2.5 | F4 đạt P0 |
| 4.2 | 💻 `settingsStore` + `SettingsSection` (thời lượng, số phiên trước nghỉ dài, auto-start, âm báo, quyền thông báo, nút reset dữ liệu), gộp vào panel Background | 1.5 | F6.1 |
| 4.3 | 💻 Chế độ Zen + `useKeyboardShortcuts` (Space, R, M, Z, Esc) | 1 | F6.2, F6.3 |
| 4.4 | 💻 Bố cục mobile ngang và tablet; rà lại safe area, vùng chạm ≥ 44px | 1.5 | F7.3–F7.6 |
| 4.5 | 📦 PWA: manifest, icon 192/512/maskable, `theme-color`, apple-touch-icon | 1 | Cài được lên màn hình chính |
| 4.6 | 💻 Rà soát a11y: focus ring, aria-label, kiểm tra độ tương phản trên ảnh nền sáng nhất, `prefers-reduced-motion` | 1.5 | F7.9 |
| 4.7 | 🎨 So sánh từng màn hình với thiết kế Stitch (1440×900 và 390×844) và chỉnh lại cho khớp | 1 | Khớp thiết kế |

### Tuần 5 — Kiểm thử & phát hành (M5) · khoảng 10 giờ

| # | Việc | ⏱ | Kết quả |
|---|---|---|---|
| 5.1 | 🧪 Bổ sung unit test cho đủ **coverage ≥ 70%**; test component cho các luồng chính | 2 | Báo cáo coverage |
| 5.2 | 🧪 Chạy **checklist thủ công** (§4) trên iPhone Safari, Android Chrome, desktop với Chrome, Edge, Firefox, Safari | 3 | Checklist đã tích |
| 5.3 | 🧪 Chạy Lighthouse desktop và mobile, tối ưu (preload font, nén ảnh, tách bundle) đến khi đạt ngưỡng | 2 | Desktop ≥ 90; mobile Performance ≥ 85, Accessibility ≥ 90 |
| 5.4 | 💻 Sửa lỗi phát hiện ở 5.2 và 5.3 | 2 | Không còn lỗi mức P0 |
| 5.5 | 📦 Hoàn thiện README (ảnh chụp màn hình, link demo, cách chạy local, credits), gắn tag `v1.0.0`, deploy Production | 1 | **MVP Launch 🚀** |

---

## 3. Phụ thuộc giữa các việc

```
1.2 Design System ─► 1.3–1.5 màn hình ─► 1.6 export ─► 2.3 UI components
2.1 init ─► 2.2 CI/Vercel ─► (mọi PR sau đó có Preview)
2.3 UI kit ─► 2.4 Shell/Sheet ─► 2.5 Pomodoro, 2.6 Todo, 3.5 Music, 3.8 Ambient, 4.1 Background
3.1 API key ─► 3.2 search API ─► 3.5 MusicPanel (search)
3.6 file âm thanh ─► 3.7 audioEngine ─► 3.8 AmbientPanel
4.1 + 4.2 ─► 4.6 a11y/contrast ─► 5.3 Lighthouse
```

**Đường găng (critical path):** Design System → các màn hình → UI kit → Sheet → các panel → kiểm thử trên thiết bị thật.

---

## 4. Checklist kiểm thử thủ công (dùng ở tuần 5)

| # | Kịch bản | Desktop | iOS | Android |
|---|---|---|---|---|
| T1 | Mở trang lần đầu → bấm Start, timer chạy, tiêu đề tab đổi | ☐ | ☐ | ☐ |
| T2 | Timer chạy, chuyển sang tab khác 5 phút rồi quay lại thì thời gian đúng | ☐ | ☐ | ☐ |
| T3 | Tải lại trang khi timer đang chạy thì timer khôi phục đúng | ☐ | ☐ | ☐ |
| T4 | Hết phiên focus thì có chuông và thông báo, chuyển sang chế độ break; sau 4 phiên thì vào Long Break | ☐ | ☐ | ☐ |
| T5 | Phát video mặc định (1 A.M Study Session), chỉnh âm lượng (iOS: thanh âm lượng bị ẩn và có ghi chú) | ☐ | ☐ | ☐ |
| T6 | Dán link video, playlist, live; dán link sai thì có báo lỗi | ☐ | ☐ | ☐ |
| T7 | Tìm "lofi hip hop" ra 10 kết quả, bấm vào thì phát | ☐ | ☐ | ☐ |
| T8 | Bật Rain + Campfire + Café, chỉnh âm lượng từng cái, lặp không bị khựng | ☐ | ☐ | ☐ |
| T9 | YouTube và âm thanh nền phát cùng lúc; Mute all hoạt động | ☐ | ☐ | ☐ |
| T10 | Bấm preset thì mix đúng | ☐ | ☐ | ☐ |
| T11 | Đổi ảnh nền có crossfade; dán URL ảnh hỏng thì có báo lỗi; chỉnh lớp phủ | ☐ | ☐ | ☐ |
| T12 | Thêm 1 task lặp lại và 1 task một lần, tích cả hai, đổi ngày máy sang hôm sau rồi tải lại: task lặp lại còn và chưa tích, task một lần mất | ☐ | ☐ | ☐ |
| T13 | Mở mỗi lúc 1 panel; Esc, bấm ra ngoài, vuốt xuống (mobile) đều đóng được | ☐ | ☐ | ☐ |
| T14 | Phím tắt Space, R, M, Z, Esc (không chạy khi đang gõ trong ô nhập) | ☐ | – | – |
| T15 | Dock không bị thanh home iPhone che; vùng chạm dễ bấm | – | ☐ | ☐ |
| T16 | Xoay ngang điện thoại thì vẫn dùng được | – | ☐ | ☐ |
| T17 | Add to Home Screen, mở như app (standalone) | – | ☐ | ☐ |
| T18 | Chỉ dùng bàn phím (Tab) để điều khiển mọi chức năng | ☐ | – | – |
| T19 | Tải lại trang thì mọi thiết lập (nhạc, mix, nền, settings, todo) còn nguyên | ☐ | ☐ | ☐ |

---

## 5. Quản lý rủi ro trong kế hoạch

| Rủi ro | Dấu hiệu | Phương án |
|---|---|---|
| Thiết kế Stitch mất nhiều thời gian hơn dự kiến | Hết tuần 1 vẫn chưa xong 11 màn hình | Ưu tiên D1–D6 và M1; các sheet mobile còn lại dựa theo panel desktop, chỉnh trực tiếp trong code |
| Chậm tiến độ do việc phát sinh | Một tuần vượt quá 12 giờ | Chuyển các mục P1/P2 (preset, Ken Burns, mobile ngang, kéo thả) sang backlog; **không cắt P0** |
| Lỗi âm thanh trên iOS | Test 3.x trên iPhone thất bại | Dành buffer 2 giờ ở tuần 5; tham khảo TECH §4.3 |
| Stream YouTube chọn lọc bị chặn nhúng | Lỗi 101/150 | Thay bằng stream khác trong `curatedStreams.ts` |

**Buffer:** khoảng 10% thời gian mỗi tuần (khoảng 1 giờ) dành cho việc phát sinh.

---

## 6. Cách làm việc với AI (Claude Code) theo từng giai đoạn

| Giai đoạn | Công cụ hoặc lệnh gợi ý |
|---|---|
| Làm rõ yêu cầu | `/grill-me`, `/spec` |
| Chia nhỏ việc | `/plan` (bám theo các bảng trong tài liệu này) |
| Thiết kế | **Stitch MCP**: `create_project`, `create_design_system`, `generate_screen_from_text`, `get_screen`, `download_file` |
| Code | `/build` theo từng mục (ví dụ "2.5 Pomodoro"), mỗi mục là một nhánh `feat/*` và một PR |
| Test | `/test`, skill `test-driven-development` cho các hàm thuần |
| Review | `/agent-skills:review` hoặc `/code-review` trước khi merge |
| Phát hành | `/ship` + checklist §4 |

---

## 7. Backlog giai đoạn 2 (chưa lên lịch)

1. Tài khoản và đồng bộ: **backend Spring Boot 3** + PostgreSQL + OAuth2 Google (TECH §12)
2. Thống kê Pomodoro (biểu đồ tuần, chuỗi ngày liên tục)
3. Preset âm thanh do user tự lưu
4. Upload ảnh nền (IndexedDB) và video nền
5. Queue nhạc và danh sách yêu thích
6. i18n tiếng Việt
7. PWA offline (service worker)
8. Kéo thả để sắp xếp task (nếu chưa làm trong MVP)
