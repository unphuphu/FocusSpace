# Design references (Google Stitch)

Stitch project: **FocusSpace** (`projects/16526065787639961512`) · Design system: **FocusSpace Zen Glass** (`assets/2996907032820572243`)

Ảnh `.jpg` và HTML `.html` ở đây **chỉ để tham chiếu** (TECH_ARCHITECTURE §8). Code thật được viết lại thành component dùng token.

| Màn | File |
|---|---|
| D1 Home (idle) | `D1-home.*` |
| D2 Focus running | `D2-focus-running.*` |
| D3 Music panel | `D3-music-panel.*` |
| D4 Ambient panel | `D4-ambient-panel.*` |
| D5 Tasks panel | `D5-tasks-panel.*` |
| D6 Customize (Background & Timer) | `D6-customize-panel.*` |
| M1 Mobile home | `M1-mobile-home.*` |
| M2 Mobile Music sheet | `M2-mobile-music.*` |
| M3 Mobile Ambient sheet | `M3-mobile-ambient.*` |
| M4 Mobile Tasks sheet | `M4-mobile-tasks.*` |
| M5 Mobile Customize sheet | Stitch chưa sinh được; dựng theo D6 trong layout bottom sheet |

**Lưu ý:** D3–D6 có vài mảng "rác" do Stitch tự chèn phía sau panel (chữ "D4 – Ambient Mixer", "03", danh sách mờ). Bỏ qua chúng khi code.
