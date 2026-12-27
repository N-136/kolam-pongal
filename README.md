# Kolam: A Pongal Celebration

> *Celebrate Pongal through the art of kolam.*

**Kolam: A Pongal Celebration** is a meditative, browser-based geometric puzzle game inspired by traditional Tamil *pulli* kolam art. Trace glowing, continuous single-stroke patterns around symmetrical dot grids using your mouse or touchscreen to welcome the spirit of Pongal.

Built entirely with **free, zero-dependency HTML, CSS, vanilla JavaScript, SVG, and HTML5 Canvas** — no frameworks, no paid APIs, no external assets, and no AI-generated artwork.

---

## Screenshots

| Main Menu (Desktop) | Level Select (6 Levels) | Level 6 — Thai Thirunaal (Mobile) |
| :---: | :---: | :---: |
| ![Main Menu](screenshots/main-menu.png) | ![Level Select](screenshots/level-select.png) | ![Level 6 Mobile](screenshots/level-6-mobile.png) |

---

## Features

- **Six Handcrafted Single-Stroke Levels:**

  | Level | Name | Difficulty | Pattern & Dots | Turns |
  | :---: | :--- | :---: | :--- | :---: |
  | **1** | **Udayam** | `BEGINNER` | Dawn Lotus · 5 Dots | 1 |
  | **2** | **Floral Harmony** | `EASY` | 8-Petal Mandala · 9 Dots | 1 |
  | **3** | **Pongal Celebration** | `MEDIUM` | Braided Surya Star · 16 Dots | 2 |
  | **4** | **Malligai Poo** | `HARD` | 12-Petal Jasmine Garland · 13 Dots | 1 |
  | **5** | **Neli Kolam** | `EXPERT` | Interwoven Sikku Weave · 8 Dots | 3 |
  | **6** | **Thai Thirunaal** | `EXTREME` | Grand 8-Pointed Pongal Mandala · 17 Dots | 5 |

- **Fair, Cheat-Resistant Accuracy Scoring:** Evaluates both **Coverage** (how completely you traced the kolam) and **Precision** (how closely you followed the guide), with progressively tighter tolerances and an anti-scribble length penalty so random lines and plain circles cannot earn high scores.
- **Progressive Unlocking & Saved Stars (18 Total):** Earn at least **60%** to unlock the next level. Best stars (`X / 18`) and accuracy are saved locally in `localStorage` with backward-compatible migration for earlier 3-level saves.
- **Animated Hint & Instant Visual Feedback:** Watch a luminous golden spark trace the exact continuous path before you draw (scaled to each level's complexity). After lifting, accurate strokes glow ivory/gold while missed segments highlight in muted rose.
- **Unified Mouse & Touch Support:** Built on Pointer Events with `touch-action: none` so phone and tablet tracing works smoothly without accidental scrolling.
- **Festive, Accessible Visual Craft:** Designed in midnight charcoal (`#171923`), ivory (`#E8DCC6`), gold (`#D6A64D`), muted rose (`#B96C79`), and sage (`#78977C`), with smooth quadratic curve rendering, level-specific Pongal ornaments (jasmine buds, brass diamonds, Surya rays, marigold garland beads, and sugarcane arcs), particle celebrations, ambient motes, and `prefers-reduced-motion` support.
- **Offline & GitHub Pages Ready:** Uses classic scripts with zero build step and works directly from static hosting or `file://`.

---

## How to Play

1. Choose **Start Game** (or open **Select Level** to pick any unlocked pattern).
2. Find the pulsing **golden ring** marking the recommended starting point.
3. Press and drag with your **mouse** or **finger** to trace the dotted kolam guide in **one continuous stroke** around the *pulli* dots.
4. Lift to complete your stroke and view your accuracy breakdown, star rating, and color-coded comparison.
5. Score **60% or higher** to unlock the next level and complete all six to reach the **Iniya Pongal!** celebration screen (`18` total stars).

### Scoring Thresholds

| Accuracy | Rating | Progression |
| :--- | :---: | :--- |
| **90% – 100%** | ★★★ (3 Stars) | Passed — unlocks next level |
| **75% – 89%** | ★★☆ (2 Stars) | Passed — unlocks next level |
| **60% – 74%** | ★☆☆ (1 Star) | Passed — unlocks next level |
| **Below 60%** | Retry | Try again to unlock |

---

## Controls

| Action | Mouse / Touch | Keyboard |
| :--- | :--- | :--- |
| **Trace kolam** | Click & drag / Touch & drag | — |
| **Watch Hint guide** | **Hint** button | `H` |
| **Clear & Reset** | **Reset** button | `R` |
| **Close active modal** | `×` / **Close** / backdrop click | `Esc` |

---

## 🎮 Play the Game

Play **Kolam: A Pongal Celebration** directly in your browser:

👉 https://n-136.github.io/kolam-pongal/

---

## Technologies Used

- **HTML5** (semantic markup & Canvas 2D)
- **CSS3** (custom properties, responsive 2×3 / 1-column layouts, keyframe animations, `prefers-reduced-motion`)
- **Vanilla JavaScript** (ES5/ES6 browser APIs, Pointer Events, `requestAnimationFrame`, `localStorage`)
- **Inline SVG** (hand-coded geometric Pongal emblems and corner flourishes)

---

## Project Structure

```text
Kolam/
├── index.html              # Screens, HUD, modals, and geometric SVG emblems
├── css/
│   └── style.css           # Palette, typography, badges, 2x3 grids, responsive rules
├── js/
│   ├── levels.js           # Reusable pulli dot grids and 6 single-stroke paths
│   ├── kolam.js            # Resampling, Coverage x Precision scoring, Canvas themes
│   ├── effects.js          # Ambient motes, tracing sparkles, rings, and petal bursts
│   ├── game.js             # Game loop, pointer/touch handling, hint & resize logic
│   └── main.js             # UI wiring, level select, unlocks, localStorage, completion
├── screenshots/            # Real browser screenshots of the finished 6-level game
├── LICENSE                 # MIT License
├── .gitignore              # Git ignore rules
└── README.md               # Documentation & GitHub Pages deployment guide
```

---

## Run Locally

No build tools or package installs are required!

### Option 1: Open directly
Double-click `index.html` to open it in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run a local static server (recommended)
With Python installed, run this inside the project folder:

```bash
python -m http.server 8090 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8090/` in your browser.

---

## Deploy for Free with GitHub Pages

*(Note: Live deployment is a manual step for the repository owner — verify the live URL in your browser after enabling Pages.)*

1. Create a new **public** repository on GitHub (for example, `kolam-pongal-celebration`).
2. Inside the project folder, initialize Git and push your files:
   ```bash
   git init
   git add .
   git commit -m "Release 6-level Kolam: A Pongal Celebration"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```
3. On GitHub, open your repository and go to **Settings → Pages**.
4. Under **Build and deployment → Source**, select **Deploy from a branch**.
5. Choose Branch **`main`**, Folder **`/ (root)`**, and click **Save**.
6. Wait 1–2 minutes for GitHub to build your site, then open:
   `https://<your-username>.github.io/<your-repo-name>/`
7. Test the live URL on both desktop and mobile (menu, all 6 levels, Hint/Reset, progression, saved progress, completion screen, and browser console).

---

## License

This project is released under the [MIT License](LICENSE).
