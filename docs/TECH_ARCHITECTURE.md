# FocusSpace — Kiến trúc kỹ thuật (Technical Architecture)

| Mục | Giá trị |
|---|---|
| Phiên bản | 1.0 (MVP) |
| Ngày | 2026-12-08 |
| Tài liệu liên quan | [PRD.md](./PRD.md), [PLAN.md](./PLAN.md) |

> Ghi chú cho người đọc quen **Java Spring**: một số chỗ có ô "☕ So sánh với Spring" để liên hệ khái niệm frontend với kiến thức backend.

---

## 1. Tổng quan kiến trúc

FocusSpace là một **Single Page Application (SPA)** chạy hoàn toàn trên trình duyệt, cộng với **một serverless function** duy nhất làm proxy cho YouTube Search. Hệ thống không có database và không có server chạy thường trực.

```
┌──────────────────────────── Trình duyệt của user ────────────────────────────┐
│                                                                               │
│  React SPA (Vite build, static files trên Vercel CDN)                         │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐      │
│  │  UI Components│→│ Zustand stores│→│  Services      │→│ localStorage  │      │
│  │  (features/*) │  │  (persist)    │  │ audio/youtube │  │ (persist)    │      │
│  └──────────────┘  └──────────────┘  └───────┬───────┘  └──────────────┘      │
│                                              │                                │
│           ┌──────────────────────────────────┼──────────────────────┐         │
│           ▼                                  ▼                      ▼         │
│  YouTube IFrame Player            Web Audio API (AudioContext)   Notification │
│  (youtube-nocookie.com)           ← /sounds/*.mp3 (same origin)  API          │
└───────────┬───────────────────────────────────────────────────────────────────┘
            │ GET /api/youtube-search?q=...
            ▼
┌────────────────────── Vercel ──────────────────────┐        ┌──────────────────────┐
│ Serverless Function  api/youtube-search.ts         │──────► │ YouTube Data API v3   │
│ - giữ YOUTUBE_API_KEY (env var)                    │        │ search.list           │
│ - validate, cache 24h (CDN s-maxage)               │        └──────────────────────┘
└────────────────────────────────────────────────────┘
Ảnh nền: images.unsplash.com (URL có tham số kích thước)
```

### Nguyên tắc thiết kế
1. **Local-first**: toàn bộ state nằm ở client và được lưu vào localStorage. Không có backend thì không có điểm lỗi phía server, ngoại trừ chức năng tìm kiếm.
2. **Tách UI khỏi logic**: logic như timer, reset todo, parse URL YouTube là **hàm thuần (pure function)** hoặc store, test được mà không cần render UI.
3. **Tách tính năng (feature-sliced)**: mỗi tính năng (pomodoro, music, ambient, background, todo) có thư mục riêng chứa component, store và logic của nó.
4. **Design token là nguồn sự thật duy nhất**: màu, font, bo góc, shadow khai báo một lần trong `@theme` của Tailwind, dùng chung cho cả Stitch và code.

---

## 2. Tech stack

| Lớp | Công nghệ | Lý do chọn |
|---|---|---|
| Ngôn ngữ | **TypeScript 5** (strict) | An toàn kiểu, giống tư duy Java |
| UI | **React 19** | Phổ biến, hợp với quy trình chuyển design sang component |
| Build tool | **Vite 6** | Khởi động nhanh, cấu hình đơn giản. Không cần SSR nên không dùng Next.js |
| Styling | **Tailwind CSS v4** (`@tailwindcss/vite`) | Stitch xuất ra Tailwind; token khai báo trong `@theme` |
| State | **Zustand 5** + middleware `persist` | Gọn, ít boilerplate, tự lưu localStorage |
| Icons | **lucide-react** | Bộ icon nét mảnh, hợp phong cách |
| Audio | **Web Audio API** (native) | Chỉnh âm lượng được trên iOS, lặp liền mạch |
| YouTube | **YouTube IFrame Player API** (native, tự viết wrapper) | Không phụ thuộc thư viện bên thứ ba |
| Serverless | **Vercel Functions** (Node.js runtime, TypeScript) | Chung nền tảng deploy với frontend |
| Unit test | **Vitest** + **React Testing Library** + `@vitest/coverage-v8` | Nhanh, cú pháp giống Jest |
| Lint/format | **ESLint 9** (flat config) + **Prettier** | |
| CI/CD | **GitHub Actions** + **Vercel** (preview cho mỗi PR) | |
| PWA | `vite-plugin-pwa` ở chế độ chỉ tạo manifest (không bật service worker) | Cài được lên màn hình chính |

> ☕ **So sánh với Spring**
> - Vite giống Maven/Gradle: build và chạy dev server.
> - Zustand store giống một **singleton bean** giữ state, các component "inject" bằng hook `useXxxStore()`.
> - `persist` giống một lớp tự lưu state xuống "database" là localStorage.
> - Vitest giống JUnit.

---

## 3. Cấu trúc thư mục

```
FocusSpace/
├── api/
│   └── youtube-search.ts          # Vercel serverless function
├── docs/
│   ├── PRD.md  TECH_ARCHITECTURE.md  PLAN.md
│   └── design/                    # ảnh chụp và HTML tham chiếu xuất từ Stitch
├── public/
│   ├── sounds/                    # 8 file mp3 + CREDITS.md (nguồn, giấy phép)
│   ├── icons/                     # PWA icons (192, 512, maskable)
│   └── chime.mp3                  # âm báo hết giờ
├── src/
│   ├── app/
│   │   ├── App.tsx                # layout gốc: Background, Header, Timer, Dock, PanelHost
│   │   ├── main.tsx
│   │   └── useKeyboardShortcuts.ts
│   ├── components/ui/             # component dùng chung (design system)
│   │   ├── GlassPanel.tsx  IconButton.tsx  PillTabs.tsx  Slider.tsx
│   │   ├── Toggle.tsx  TextInput.tsx  ProgressRing.tsx
│   │   └── Sheet.tsx              # side panel (desktop) / bottom sheet (mobile)
│   ├── features/
│   │   ├── pomodoro/   { PomodoroTimer.tsx, pomodoroStore.ts, timerEngine.ts, *.test.ts }
│   │   ├── music/      { MusicPanel.tsx, musicStore.ts, youtubePlayer.ts, parseYoutubeUrl.ts, curatedStreams.ts }
│   │   ├── ambient/    { AmbientPanel.tsx, ambientStore.ts, audioEngine.ts, sounds.ts, presets.ts }
│   │   ├── background/ { BackgroundLayer.tsx, BackgroundPanel.tsx, backgroundStore.ts, scenes.ts }
│   │   ├── todo/       { TodoPanel.tsx, todoStore.ts, dailyReset.ts }
│   │   └── settings/   { SettingsSection.tsx, settingsStore.ts }
│   ├── shared/
│   │   ├── uiStore.ts             # panel đang mở, chế độ Zen
│   │   ├── useMediaQuery.ts  useDayChange.ts  platform.ts (isIOS…)
│   │   ├── notifications.ts       # wrapper Notification API
│   │   └── storage.ts             # key, version, migrate
│   ├── styles/
│   │   └── index.css              # @import "tailwindcss"; @theme { ...tokens }
│   └── types/
├── .github/workflows/ci.yml
├── index.html  vite.config.ts  tsconfig.json  eslint.config.js  vercel.json
└── README.md
```

---

## 4. Thiết kế từng module

### 4.1 Pomodoro: `timerEngine.ts` và `pomodoroStore.ts`

**Vấn đề:** `setInterval(1000)` bị trình duyệt làm chậm khi tab chạy ngầm, nên nếu trừ 1 giây mỗi lần gọi thì timer sẽ lệch.

**Giải pháp:** lưu **thời điểm kết thúc** (`endAt`, epoch ms), rồi mỗi lần vẽ lại thì tính `remaining = endAt - Date.now()`.

```ts
type Mode = 'focus' | 'shortBreak' | 'longBreak';
type Status = 'idle' | 'running' | 'paused' | 'finished';

interface PomodoroState {
  mode: Mode;
  status: Status;
  endAt: number | null;          // khi running
  remainingMs: number;           // khi paused/idle
  completedFocusToday: number;   // reset khi qua ngày
  counterDate: string;           // 'YYYY-MM-DD' theo giờ máy
  start(): void; pause(): void; reset(): void; skip(): void; setMode(m: Mode): void;
}
```

- **Tick:** hook `useTimerTick` dùng `requestAnimationFrame` khi tab đang hiện và `setInterval(1000)` khi tab chạy ngầm (để cập nhật tiêu đề tab). Mỗi lần tick chỉ **tính lại** thời gian còn lại, không trừ dần.
- **Hết giờ:** khi `remaining <= 0` thì chạy `complete()`: phát chime, gửi thông báo, tăng `completedFocusToday` nếu đang ở chế độ focus, rồi `nextMode()` xác định chế độ kế tiếp (long break nếu `completedFocusToday % longBreakInterval === 0`). Nếu auto-start bật thì `start()` luôn.
- **Khôi phục khi mở lại trang:** đọc `endAt` từ localStorage. Nếu `endAt > now` thì tiếp tục chạy; nếu không thì chuyển sang `finished` (không phát chuông cho phiên đã hết lúc trang đóng).
- **Hàm thuần cần test:** `computeRemaining(endAt, now)`, `nextMode(mode, completed, interval)`, `formatMMSS(ms)`.

### 4.2 Music: `youtubePlayer.ts`, `parseYoutubeUrl.ts`, `musicStore.ts`

- **Tải API theo nhu cầu:** script `https://www.youtube.com/iframe_api` chỉ được chèn khi user mở panel Music hoặc bấm Play lần đầu, nhờ vậy không làm chậm lần tải trang đầu.
- **Player:** `new YT.Player(el, { host: 'https://www.youtube-nocookie.com', playerVars: { controls: 0, playsinline: 1, rel: 0, modestbranding: 1 } })`. Phần tử iframe ẩn khỏi màn hình (kích thước 1×1, `aria-hidden`) nhưng **không dùng `display:none`**, vì một số trình duyệt sẽ ngừng phát.
- **Wrapper `youtubePlayer.ts`:** gói API dạng callback của YouTube thành các hàm như `load(source)`, `play()`, `pause()`, `setVolume(v)`, `next()`, `prev()`, và phát sự kiện (`state`, `error`, `title`) vào `musicStore`.
- **Kiểu nguồn nhạc:**
  ```ts
  type MusicSource =
    | { kind: 'video'; videoId: string; title?: string }
    | { kind: 'playlist'; listId: string; index?: number; title?: string };
  ```
- **`parseYoutubeUrl(input)`** là hàm thuần, xử lý các dạng: `youtube.com/watch?v=`, `youtu.be/`, `/live/`, `/shorts/`, `/embed/`, `list=`, `music.youtube.com`, và ID 11 ký tự. Trả về `MusicSource | null`. **Đây là phần cần nhiều test case nhất.**
- **Lỗi:** sự kiện `onError` (mã 2, 5, 100, 101, 150) thì hiện thông báo; nếu nguồn đang phát nằm trong danh sách chọn lọc thì tự chuyển sang stream kế tiếp.
- **iOS:** khi `platform.isIOS()` thì ẩn thanh âm lượng (`setVolume` không có tác dụng trên iOS).
- **Tìm kiếm:** gọi `GET /api/youtube-search?q=` khi user nhấn Enter, có debounce 500ms. Dùng `AbortController` để huỷ request cũ khi có request mới.

### 4.3 Ambient: `audioEngine.ts` (Web Audio API)

**Lý do không dùng `<audio>.volume`:** trên iOS Safari thuộc tính này chỉ đọc được, nên không chỉnh âm lượng từng âm thanh được. Ngoài ra `<audio loop>` thường có khoảng lặng ở điểm nối vòng lặp.

```
AudioContext
  └── masterGain (GainNode) ── destination
        ├── gain[rain]     ← MediaElementSource ← <audio loop src=rain.mp3> (stream)
        ├── gain[campfire] ← MediaElementSource ← <audio loop src=campfire.mp3>
        └── ...
```

- **Mở khoá âm thanh:** chỉ tạo hoặc `resume()` `AudioContext` **bên trong một sự kiện do user tạo ra** (bấm chuột hoặc chạm). Khi khôi phục bản mix đã lưu, engine chờ lần tương tác đầu tiên rồi mới phát.
- **Lazy load:** khi bật lần đầu mới tạo `<audio preload=auto loop>` và chờ `canplay`; phát dạng stream (HTTP range), không decode cả file vào RAM. Mỗi element chỉ tạo `MediaElementSource` một lần. Trong lúc tải, store đặt trạng thái `loading`.
- **Đổi âm lượng mượt:** dùng `gain.setTargetAtTime(value, ctx.currentTime, 0.05)` để không bị tiếng "lụp bụp".
- **Âm lượng thực tế** = `trackVolume × master`, với mute tổng tương đương master bằng 0. Âm lượng dùng thang **gần tuyến tính theo cảm nhận** (`v²`) để kéo thanh trượt nghe tự nhiên.
- **Tạm dừng khi không dùng:** khi không có âm thanh nào bật thì `ctx.suspend()` để tiết kiệm pin.
- **Định dạng file:** MP3 128kbps mono, dài 30–90 giây, đã cắt để lặp liền mạch. Kiểm tra lặp bằng tai trước khi đưa vào project.

### 4.4 Background: `BackgroundLayer.tsx`

- Hai lớp `<div>` hoặc `<img>` chồng lên nhau để **crossfade** khi đổi ảnh. Trình duyệt tải trước ảnh mới bằng `new Image()` rồi mới chuyển.
- URL Unsplash dùng tham số kích thước: `?w={1080|1920}&q=75&auto=format&fit=crop`, chọn theo `window.innerWidth × devicePixelRatio`.
- **Ken Burns:** CSS `@keyframes` với `transform: scale(1.0→1.12) translate(...)`, chạy 50 giây, `alternate infinite`, kèm `will-change: transform`. Tắt hiệu ứng trong `@media (prefers-reduced-motion: reduce)`.
- **Lớp phủ:** `<div class="bg-black" style={{opacity: overlay}}>`.
- **URL ảnh do user nhập:** validate bằng `new URL()` và chỉ nhận `https:`. Ảnh tải lỗi thì giữ ảnh cũ và hiện thông báo.

### 4.5 Todo: `todoStore.ts` và `dailyReset.ts`

```ts
interface Task { id: string; title: string; done: boolean; repeatDaily: boolean; createdAt: number; order: number }
interface TodoState { tasks: Task[]; lastResetDate: string /* 'YYYY-MM-DD' local */ }
```

- **`applyDailyReset(state, today)`** là hàm thuần, dễ test:
  - Nếu `lastResetDate === today` thì giữ nguyên.
  - Nếu khác thì giữ các task có `repeatDaily` và đặt `done=false` cho chúng; bỏ các task còn lại; cập nhật `lastResetDate = today`.
- **Khi nào chạy reset:** (1) lúc store hydrate (mở trang); (2) hook `useDayChange` chạy timeout tới 00:00 kế tiếp và kiểm tra thêm khi sự kiện `visibilitychange` báo tab hiện trở lại. Máy tính ngủ qua đêm vẫn được xử lý đúng.
- **Ngày theo giờ máy:** dùng `toLocaleDateString('en-CA')`, cho ra định dạng `YYYY-MM-DD`. **Không dùng** `toISOString()` vì hàm này trả về giờ UTC.
- **ID task:** dùng `crypto.randomUUID()`.

### 4.6 UI shell: `uiStore.ts`, `Sheet.tsx`, phím tắt

- `uiStore`: `activePanel: 'music' | 'ambient' | 'tasks' | 'background' | null`, `zen: boolean`. **Mỗi lúc chỉ 1 panel**: mở panel mới thì panel cũ tự đóng.
- **`Sheet.tsx`** là một component nhưng có hai cách hiển thị theo `useMediaQuery`:
  - **≥ 768px:** side panel trượt ra từ phải (`translateX`), rộng 400px (tablet 360px), cao toàn màn hình trừ header và dock.
  - **< 768px:** bottom sheet (`translateY`), `max-height: 85dvh`, có thanh kéo, **vuốt xuống để đóng** (Pointer Events: kéo xuống quá 25% chiều cao hoặc vận tốc > 0.5 px/ms thì đóng).
  - **Accessibility:** `role="dialog"`, `aria-modal`, giữ focus trong panel (focus trap), Esc để đóng, đóng xong thì trả focus về nút trên dock.
- **Safe area:** `<meta name="viewport" content="..., viewport-fit=cover">`; dock dùng `padding-bottom: max(16px, env(safe-area-inset-bottom))`.
- **Chiều cao màn hình mobile:** dùng `dvh` thay `vh` để không bị thanh địa chỉ che.
- **Phím tắt:** `useKeyboardShortcuts` lắng nghe `keydown` trên `window`, bỏ qua khi `event.target` là ô nhập (`input`, `textarea`, `contenteditable`).

---

## 5. Design System & Tokens

Khai báo trong `src/styles/index.css`. **Dùng chung bộ token này khi tạo Design System trên Stitch.**

```css
@import "tailwindcss";

@theme {
  /* Colors */
  --color-canvas: #090D10;            /* nền tối, chữ trên nền accent */
  --color-glass: rgb(15 23 42 / 0.45); /* bề mặt panel kính */
  --color-glass-strong: rgb(15 23 42 / 0.70); /* bottom sheet trên mobile, cần đậm hơn */
  --color-border: rgb(255 255 255 / 0.08);
  --color-border-strong: rgb(255 255 255 / 0.20);
  --color-accent: #6BFB9A;            /* xanh mint */
  --color-accent-dim: #4DE082;
  --color-accent-soft: rgb(107 251 154 / 0.20);
  --color-text: #F8FAFC;
  --color-text-muted: #94A3B8;
  --color-track: rgb(255 255 255 / 0.10);
  --color-danger: #F87171;

  /* Typography */
  --font-sans: "Outfit", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  /* Radius */
  --radius-panel: 20px;
  --radius-sheet: 24px;
  --radius-card: 16px;
  --radius-field: 10px;

  /* Shadows */
  --shadow-panel: 0 8px 32px rgb(0 0 0 / 0.35);
  --shadow-dock: 0 10px 40px rgb(0 0 0 / 0.50);
  --shadow-glow: 0 0 20px rgb(74 222 128 / 0.30);

  /* Motion */
  --ease-spring: cubic-bezier(.175, .885, .32, 1.1);
}

.glass {
  background: var(--color-glass);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);   /* cần cả 2 dòng */
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-panel);
}
```

| Thành phần | Desktop | Mobile |
|---|---|---|
| Số đồng hồ | JetBrains Mono 80px/500, màu accent, text-shadow glow | 56px |
| Vòng đồng hồ | 300px | 240px |
| Tiêu đề panel | Outfit 22–24px/700 | 20px |
| Chữ thường / nhãn | Outfit 14px/500; nhãn viết hoa tracking 0.15em 12px | giống desktop |
| Nút dock | 56px tròn | 48px tròn (vùng chạm ≥ 44px) |

**Độ tương phản:** `text-muted #94A3B8` trên nền kính cần kiểm tra lại với ảnh nền sáng nhất. Nếu không đạt 4.5:1 thì tăng độ tối lớp phủ tối thiểu hoặc dùng `glass-strong`.

**Font:** tải Outfit và JetBrains Mono qua Google Fonts với `display=swap`, chỉ lấy các weight cần dùng (400, 500, 700).

---

## 6. Lưu trữ cục bộ (persistence)

| Store | localStorage key | Ghi chú |
|---|---|---|
| `pomodoroStore` | `fs:pomodoro` | Lưu `endAt` để khôi phục timer |
| `settingsStore` | `fs:settings` | Thời lượng, auto-start, âm báo |
| `musicStore` | `fs:music` | `source`, `volume`, `muted`. **Không** lưu trạng thái đang phát |
| `ambientStore` | `fs:ambient` | `{ [soundId]: { on, volume } }`, `master` |
| `backgroundStore` | `fs:background` | `sceneId` hoặc `customUrl`, `overlay` |
| `todoStore` | `fs:todo` | `tasks`, `lastResetDate` |
| `uiStore` | *(không lưu)* | |

- Mỗi store có `version` và hàm `migrate` (tính năng sẵn có của Zustand persist). Khi đổi cấu trúc dữ liệu thì tăng version để dữ liệu cũ không làm hỏng app.
- Đọc localStorage được bọc `try/catch`: ở chế độ ẩn danh hoặc khi hết dung lượng, app vẫn chạy, chỉ không lưu được dữ liệu.

> ☕ **So sánh với Spring:** `version` và `migrate` giống **Flyway/Liquibase migration**, nhưng chạy trên dữ liệu JSON trong trình duyệt.

---

## 7. Serverless API: `api/youtube-search.ts`

**Endpoint:** `GET /api/youtube-search?q=<query>`

| Mục | Đặc tả |
|---|---|
| Validate | `q` bắt buộc, sau khi trim dài 2–100 ký tự; sai thì trả `400` |
| Gọi upstream | `GET https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&videoEmbeddable=true&safeSearch=moderate&q=...&key=${YOUTUBE_API_KEY}` |
| Response `200` | `{ items: [{ videoId, title, channel, thumbnail, isLive }] }` (đã rút gọn, không trả nguyên dữ liệu YouTube) |
| Cache | `Cache-Control: public, s-maxage=86400, stale-while-revalidate=3600`. Vercel CDN cache theo URL, nên từ khoá cần được chuẩn hoá (lowercase, trim) **ở phía client** trước khi gọi |
| Hết quota | Upstream trả `403` với `quotaExceeded` thì API trả `429 { error: 'QUOTA_EXCEEDED' }` |
| Lỗi khác | `502 { error: 'UPSTREAM_ERROR' }` |
| Bảo mật | Key chỉ nằm trong env var của Vercel. Chỉ nhận method `GET`. Không trả key hay lỗi chi tiết của upstream ra ngoài |

**Ước tính quota:** 10.000 đơn vị/ngày ÷ 100 đơn vị/lượt tìm ≈ **100 lượt tìm/ngày** (không tính các lượt được cache). Với dự án portfolio thì mức này đủ dùng.

**Biến môi trường:**

| Tên | Nơi đặt | Mô tả |
|---|---|---|
| `YOUTUBE_API_KEY` | Vercel Project → Settings → Environment Variables (Production và Preview) | Key của YouTube Data API v3. Trên Google Cloud nên **giới hạn key chỉ dùng cho YouTube Data API** |

Khi chạy local: dùng `vercel dev` (chạy cả Vite và function), hoặc `vite` với proxy trỏ tới một mock function.

---

## 8. Quy trình chuyển Stitch → React

```
1. Stitch: tạo Design System từ token §5  →  sinh 11 màn hình (PRD §5)
2. Export: dùng Stitch MCP (get_screen / download_file) để lấy
   - ảnh chụp  → docs/design/<screen>.png
   - HTML/Tailwind → docs/design/<screen>.html  (chỉ để THAM CHIẾU)
3. Phân rã: xác định component dùng chung (GlassPanel, IconButton, Slider…)
   và component riêng của từng tính năng
4. Viết lại component bằng TypeScript + token Tailwind (KHÔNG dán nguyên HTML)
5. So sánh: chạy app, chụp màn hình ở 1440×900 và 390×844, đặt cạnh ảnh Stitch
```

**Quy tắc chuyển đổi:**
- Mã màu viết cứng trong HTML của Stitch, ví dụ `#6bfb9a`, phải thay bằng token như `text-accent`.
- Phần tử lặp lại xuất hiện ≥ 2 lần thì tách thành component trong `components/ui`.
- Bỏ các ảnh placeholder hoặc avatar mà Stitch tự sinh.
- Mọi nút chỉ có icon phải có `aria-label`.

---

## 9. Kiểm thử

| Loại | Công cụ | Phạm vi | Mục tiêu |
|---|---|---|---|
| Unit | Vitest | `timerEngine`, `parseYoutubeUrl`, `dailyReset`, các store, `audioEngine` (mock `AudioContext`) | Coverage ≥ 70% cho `features/**/*.ts` và `shared/**/*.ts` |
| Component | React Testing Library | Pomodoro (start/pause), Todo (thêm/tích/xoá), Sheet (Esc đóng, focus trap) | Các luồng chính |
| API | Vitest (mock `fetch`) | `api/youtube-search.ts`: 400, 200, 429, 502 | Đủ 4 nhánh |
| Thủ công | Thiết bị thật | iPhone (Safari), Android (Chrome), desktop với 4 trình duyệt | Checklist trong PLAN.md |
| Hiệu năng / a11y | Lighthouse (Chrome DevTools) | Desktop và mobile | Ngưỡng ở PRD §6.1 |

**Mẹo test timer:** dùng `vi.useFakeTimers()` và `vi.setSystemTime()` để giả lập thời gian trôi qua và chuyển ngày.

---

## 10. CI/CD & quy trình Git

- **Nhánh:** `main` luôn deploy được; mỗi tính năng làm trên `feat/<tên>`, sửa lỗi trên `fix/<tên>`, rồi mở PR vào `main`.
- **Commit:** theo Conventional Commits, ví dụ `feat(pomodoro): restore timer after reload`.
- **GitHub Actions** (`.github/workflows/ci.yml`) chạy trên mỗi PR và mỗi lần push vào `main`:
  ```
  npm ci → npm run lint → npm run typecheck → npm run test -- --coverage → npm run build
  ```
- **Vercel:** kết nối với repo GitHub. Mỗi PR có một **Preview URL**; merge vào `main` thì deploy **Production**.
- **Scripts trong `package.json`:** `dev`, `build`, `preview`, `lint`, `typecheck` (`tsc --noEmit`), `test`, `test:coverage`, `format`.

---

## 11. Các quyết định kiến trúc (ADR tóm tắt)

| # | Quyết định | Phương án đã loại | Lý do |
|---|---|---|---|
| ADR-1 | SPA thuần + 1 serverless function | Backend Spring Boot | MVP không có tài khoản nên backend chỉ để chuyển tiếp 1 API call, lại tốn chi phí và có cold start. Spring Boot để dành cho giai đoạn 2 (tài khoản và đồng bộ) |
| ADR-2 | Vite thay Next.js | Next.js | Không cần SSR hay SEO; Vite đơn giản hơn |
| ADR-3 | Zustand + localStorage | Redux Toolkit, Context API | Ít boilerplate, có sẵn `persist` |
| ADR-4 | Web Audio API cho âm thanh nền | `<audio>` / Howler.js | Chỉnh âm lượng được trên iOS, lặp liền mạch, không thêm thư viện |
| ADR-5 | Timer tính theo `endAt` | Trừ dần bằng `setInterval` | Không lệch khi tab chạy ngầm, khôi phục được sau khi tải lại trang |
| ADR-6 | Mỗi lúc chỉ 1 panel | Nhiều panel nổi cùng lúc | Bố cục gọn, đồng hồ luôn thấy, thiết kế Stitch đơn giản hơn |
| ADR-7 | HTML Stitch chỉ là tham chiếu | Dán nguyên HTML | Code sạch, tái sử dụng được, đúng token |
| ADR-8 | Âm thanh lưu trong project (không hotlink) | Hotlink từ GitHub của người khác | Không lo link chết. 2026-12-09: theo yêu cầu chủ dự án, 7 file lấy từ nguồn vibe-space dùng; giấy phép gốc chưa xác minh như CC0, cần thay lại CC0 trước khi thương mại hoá. File gốc dài (tới 10 phút) nên engine phát dạng stream `<audio>` → MediaElementSource → GainNode thay vì decode AudioBuffer |

---

## 12. Hướng mở rộng (giai đoạn 2)

- **Backend Spring Boot 3** (Java 21) cho tài khoản và đồng bộ: REST API (`/api/v1/tasks`, `/api/v1/preferences`), PostgreSQL (Supabase hoặc Render), xác thực bằng OAuth2 (Google), deploy lên Render. Frontend thêm bước đồng bộ localStorage ↔ server, xử lý xung đột theo `updatedAt`.
- Thống kê Pomodoro (biểu đồ theo tuần), preset âm thanh do user tự lưu, upload ảnh (IndexedDB), video nền, i18n (tiếng Việt), service worker cho chế độ offline.
