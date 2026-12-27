# Kolam: A Pongal Celebration

> *Celebrate Pongal through the art of kolam.*

**Kolam: A Pongal Celebration** is a meditative, browser-based geometric puzzle game inspired by traditional Tamil *pulli* kolam art. Trace glowing, continuous single-stroke patterns around symmetrical dot grids using your mouse or touchscreen to welcome the spirit of Pongal.

Built entirely with **free, zero-dependency HTML, CSS, vanilla JavaScript, SVG, and HTML5 Canvas** — no frameworks, no paid APIs, no external assets, and no AI-generated artwork.

---

## Play the Game

Play **Kolam: A Pongal Celebration** directly in your browser:

[🎮 Play Kolam: A Pongal Celebration](https://n-136.github.io/kolam-pongal/)

---

## Festival Theme & Game Concept

**Pongal** is a traditional Tamil harvest festival celebrated in gratitude for nature, the Sun, cattle, and a successful harvest. One of its beautiful traditions is creating intricate kolam designs at the entrances of homes using dots and flowing patterns.

Inspired by this tradition, **Kolam: A Pongal Celebration** transforms the art of kolam drawing into an interactive geometric puzzle game.

### Objectives

- Introduce players to the traditional art of Tamil pulli kolam.
- Create an enjoyable and relaxing drawing-based puzzle experience.
- Challenge players to trace increasingly complex geometric patterns with precision.
- Celebrate Pongal through festive visuals, traditional motifs, and interactive gameplay.

---

## Screenshots

| Level 3 — Gameplay | Level 3 — End Screen | Level 6 — Thai Thirunaal (Mobile) |
| :---: | :---: | :---: |
| ![Level 3 Gameplay](screenshots/level-3-gameplay.png) | ![Level 3 End Screen](screenshots/level-3-endscreen.png) | ![Level 6 Mobile](screenshots/level-6-mobile.png) |

| Main Menu (Desktop) | Level Select (6 Levels) |
| :---: | :---: |
| ![Main Menu](screenshots/main-menu.png) | ![Level Select](screenshots/level-select.png) |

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

## Browser Compatibility

The game is designed to run in modern web browsers, including:

- Google Chrome
- Microsoft Edge
- Mozilla Firefox
- Apple Safari

A stable internet connection is required to initially access the deployed game. Once loaded, the game can run without external API calls or additional network dependencies.

---

## Technologies Used

- **HTML5** (semantic markup & Canvas 2D)
- **CSS3** (custom properties, responsive 2×3 / 1-column layouts, keyframe animations, `prefers-reduced-motion`)
- **Vanilla JavaScript** (ES5/ES6 browser APIs, Pointer Events, `requestAnimationFrame`, `localStorage`)
- **Inline SVG** (hand-coded geometric Pongal emblems and corner flourishes)

### Development Tools & Platforms

- **Visual Studio Code (VS Code)** – Editing and modifying source code.
- **Google Antigravity** – AI-assisted coding and project development.
- **Git** – Version control and tracking project changes.
- **GitHub** – Source-code repository and collaboration-free project hosting.
- **GitHub Pages** – Free deployment and hosting of the playable game.

---

## System Architecture

The game follows a modular, client-side architecture built with HTML, CSS, and vanilla JavaScript.

### Core Components

- **Presentation Layer:** HTML and CSS manage the game interface, menus, level selection, modals, and responsive layouts.
- **Level Management:** `levels.js` stores the predefined Kolam dot grids and tracing paths for all six levels.
- **Drawing Engine:** `game.js` handles mouse and touch input, pointer tracking, and drawing interactions.
- **Rendering & Scoring:** `kolam.js` uses HTML5 Canvas to render the patterns and calculate tracing accuracy based on coverage and precision.
- **Visual Effects:** `effects.js` manages animations, particles, tracing effects, and festive visual feedback.
- **Game State Management:** `main.js` handles navigation, level unlocking, star tracking, progress persistence, and completion.

### Gameplay Flow

1. The player selects an available level.
2. The game loads the corresponding dot grid and reference path.
3. The player traces the pattern using mouse or touch input.
4. The drawing engine captures the stroke.
5. The scoring system evaluates coverage and precision.
6. The game awards stars and updates level progression.
7. Progress is saved locally using `localStorage`.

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

## Deployment

**Kolam: A Pongal Celebration** is hosted for free using GitHub Pages.

### Play Online

Play the game here:

🎮 **[https://n-136.github.io/kolam-pongal/](https://n-136.github.io/kolam-pongal/)**

### Hosting Details

- **Platform:** GitHub Pages
- **Repository:** [N-136/kolam-pongal](https://github.com/N-136/kolam-pongal)
- **Branch:** `main`
- **Deployment folder:** `/ (root)`
- **Build process:** No build step required.

### Updating the Live Game

If you make changes to the project, follow these steps from the project folder:

```bash
git add .
git commit -m "Describe your changes"
git push origin main
```

GitHub Pages automatically deploys the latest changes from the `main` branch.

You can check the deployment status under **GitHub Repository → Actions**.

### Running Your Own Deployment

If you want to host your own copy:

1. Fork or create a copy of this repository on GitHub.
2. Open your repository and navigate to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select the `main` branch and `/ (root)` folder.
5. Click **Save**.
6. Wait for GitHub Pages to publish your site.
7. Open the deployment URL shown in your Pages settings.

No paid hosting, external APIs, or build tools are required.

---

## Credits & Acknowledgements

- **Kolam Inspiration:** Traditional Tamil pulli kolam art and Pongal celebrations.
- **Visual Assets:** Geometric patterns, ornaments, and visual effects are implemented directly using CSS, inline SVG, and HTML5 Canvas.
- **External Assets:** No third-party images, audio, fonts, or external visual assets are used.
- **Development Assistance:** Google Antigravity was used as an AI-assisted development tool.

This project is an original interactive interpretation of traditional kolam art.

---

## License

This project is released under the [MIT License](LICENSE).
