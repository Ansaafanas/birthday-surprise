# Birthday Surprise — Interactive 3D Envelope Template

An interactive 3D birthday envelope built with **Three.js** and **Vite**. Click or tap the envelope to open the flap, reveal a personal letter and a stack of Polaroid photos, drag to orbit in 3D, and swipe or use arrow keys to browse the photo gallery.

## Features

- **3D Interactive Envelope**: Orbit (`drag`), zoom (`scroll` / `pinch`), and tap/click to open the animated flap.
- **Letter View**: Click the rising letter to inspect it full-screen; click outside or press `Escape` to return.
- **3D Polaroid Stack Gallery**: Click the photo peeking out of the envelope to open a 3D stacked gallery. Swipe on touch/mouse or use `ArrowLeft` / `ArrowRight` keys to flip through photos.
- **Drop-In Photo Folder**: Automatically loads all images placed inside `assets/photos/` in natural filename order (`01.png`, `02.png`, ...).
- **Mobile & Portrait Optimized**: Responsive camera FOV, scale, pinch-to-zoom, and portrait layout tuning.

## Quick Start

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
npm run preview
```

## Customizing Your Birthday Surprise

All visual assets live inside `assets/`:

| File | Purpose | Recommended Size / Format |
| --- | --- | --- |
| `assets/envelope_front.png` | Front of the envelope | `2000×1200` (5:3) PNG |
| `assets/envelope_back.png` | Back of the envelope | `2000×1200` (5:3) PNG |
| `assets/flap.png` | Top envelope flap | `2000×250` (8:1) PNG |
| `assets/letter.png` | Letter inside the envelope | `1800×2400` (3:4) PNG |
| `assets/icon.png` | Browser tab favicon | `250×250` PNG (transparent background) |
| `assets/photos/*.png` | Polaroid gallery photos | Any `.png`, `.jpg`, `.jpeg`, or `.webp` (transparent PNGs with Polaroid frames work best) |

### Additional Tweaks

- **Page Title**: Edit `<title>` in `index.html`.
- **Envelope Edge & Fog Color**: Edit `THEME_CONFIG` in `config.js` (if you change the envelope artwork color, update `envelopeEdgeColor` to match).
- **Background Lighting & Glow**: Edit CSS variables (`--bg-top`, `--bg-bottom`, `--warm`, `--warm-soft`) in `style.css`.
- **Adding/Removing Photos**: Simply add or replace images in `assets/photos/`. They are sorted naturally (`01.png`, `02.png`, ..., `10.png`), and the first photo is shown peeking out of the open envelope.

## Deployment

Since this is a static Vite app, you can deploy it directly to **Vercel**, **Netlify**, **Cloudflare Pages**, or **GitHub Pages**:

- **Build command**: `npm run build`
- **Output directory**: `dist`

## License

[MIT](./LICENSE)
