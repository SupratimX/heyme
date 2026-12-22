<div align="center">

# heyme™

*a private music companion, 3d scroll road & polycarbonate disc archive — made for you.*

![Crimson](https://img.shields.io/badge/hero_%26_zone_01-C70230?style=for-the-badge&labelColor=1C1412)
![Purple](https://img.shields.io/badge/zone_02-551F6D?style=for-the-badge&labelColor=1C1412)
![Blue](https://img.shields.io/badge/zone_03-2360AB?style=for-the-badge&labelColor=1C1412)
![Orange](https://img.shields.io/badge/zone_04-DC801E?style=for-the-badge&labelColor=1C1412)
![Obsidian](https://img.shields.io/badge/3d_disc_archive-050304?style=for-the-badge&labelColor=FBF2E1)

</div>

---

## what it is

**heyme** turns a static playlist into a tactile, two-world keepsake:

1. **crimson opening & hero (`#C70230` / `#FBF2E1`)** — time-aware greeting that materializes `heyme` and blends straight into the front page, rotating hero lines every 5 seconds, and a live `since we last met` chronometer (`days : hrs : min : sec`).
2. **3d scroll road (`12,000` units)** — scrolling tilts the crimson hero back into a perspective highway across four color-coded mood zones with extruded 3d titles, toast-shaped mini demos, smiling jar mascots, distance markers (`500` → `12,000`), and blur-to-sharp road lists:
   - `zone 01` · **miss you** (`#C70230`)
   - `zone 02` · **can't sleep** (`#551F6D`)
   - `zone 03` · **breathe** (`#2360AB`)
   - `zone 04` · **smile** (`#DC801E`)
3. **3d jewel-case music library (`#050304`)** — 12 translucent polycarbonate cd cases arranged in a curved diagonal fan with a curved svg timeline arc, `wave / shelf` view toggle, native html5 audio playback, lock-screen media controls (`navigator.mediaSession`), and a spinning bottom-right corner mini-disc dock.
4. **ask me anything** — a cream & espresso note box right before the finale where she can write whatever is on her mind and receive a warm note paired with a matching disc from the playlist.

---

## the 12 pressings (`public/music/`)

| # | track | vibe |
|---|---|---|
| `01` | **Bairi Piya** | warm intro |
| `02` | **Dil ki hai batein** | soft confession |
| `03` | **I Met Her Again** | keepsake |
| `04` | **Jeevan Ki Dor** | timeless |
| `05` | **Jun Tora** | moonlight |
| `06` | **Khoya** | late night drift |
| `07` | **Makhmali** | velvet calm |
| `08` | **Shaam Se** | golden dusk |
| `09` | **Tera Hua Sahiba** | devotion |
| `10` | **Tujhi Mein** | quiet comfort |
| `11` | **Upohar** | gift for you |
| `12` | **Valentine's** | encore |

---

## stack

- **react + vite** (`src/App.jsx`)
- **gsap scrolltrigger + lenis** (`src/components/ScrollRoad.jsx`)
- **css 3d transforms** (`perspective`, `rotateX`, `translate3d`) — sharp dom text, `60fps` compositor motion, `prefers-reduced-motion` support
- **html5 audio + pwa** (`src/hooks/useAudioPlayer.js`, `public/manifest.json`, `public/sw.js`)

---

## run locally

```bash
npm install
npm run dev
```

open `http://localhost:5173/` on desktop, or `http://<your-local-ip>:5173/` on your phone.

### optional env (`.env.local`)

```env
VITE_GEMINI_API_KEY=your_api_key_here
```

> if no key is present or offline, `src/utils/gemini.js` automatically falls back to handcrafted notes so every mood card and the ask-anything section still work.

### production build

```bash
npm run build
npm run preview
```

---

<div align="center">

*crafted in polycarbonate, crimson & light — made for you.*

</div>
