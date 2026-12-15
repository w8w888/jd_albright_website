# JD Albright Portfolio Website

JD Albright's portfolio site, presented as a working recreation of the Xbox 360 "Blades" dashboard.
Each blade is a section (about, experience, projects, skills, contact); highlight an item to see a summary,
select it to open the full details or follow the link.

The default modern view is a single scrolling page. It opens on a band of VHS sky, a looping cloud video recorded
through [ntsc-rs](https://ntsc.rs/), with a still frame of the same tape for browsers that can't (or, with reduced
motion, shouldn't) play it. A large cut-out portrait stands on the white page below, beside the introduction, an
internship status pill, a résumé link (`site/resume.pdf`) and a column with highlights and follow links. Inter
throughout: Black for headings, regular weights for text. Its GitHub section shows pinned repositories (listed in
`data.js`) and a language mix fetched live from the GitHub REST API (cached for 6 hours). The dashboard view is
reached from the hero ("Try the Xbox 360 mode"), the Xbox project card ("Try it live") and a gamepad button in the
footer; its corner button switches back. The choice is remembered, and
`?view=modern` / `?view=classic` links straight to one.

## Run it

```sh
npm run dev            # serves site/ at http://localhost:8080
```

No build step: `site/` is plain HTML, CSS and ES modules. It deploys as a Cloudflare Worker with static
assets (`wrangler.jsonc`); pushes to `main` redeploy automatically.

## Layout

| Path | Contents |
|---|---|
| `site/js/data.js` | All portfolio content: blades, items, descriptions, links (used by both views) |
| `site/index.html`, `site/js/boot.js` | Picks the view and its stylesheet; the view switch |
| `site/js/modern.js`, `site/css/modern.css` | The modern view |
| `site/js/layout.js`, `site/css/dashboard.css` | Stage size and positions |
| `site/js/blades.js`, `site/js/colorbg.js` | Blade strips (SVG) and the colour background |
| `site/js/main.js`, `site/js/input.js` | State, blade switching, panels; mouse, touch, keyboard and controller input |
| `site/assets/` | Dashboard images and sounds, plus `images/portfolio/` for the site's own images |
| `tools/shot.mjs` | Screenshot the site (optionally diff it against an image) |
| `tools/icons.py` | Redraws the icons the console only ships at 32px as SVGs |
| `tools/sky/` | The modern view's sky: cloud generator (`sky.html`, `render.mjs`) and ntsc-rs preset |
| `tools/cutout.swift` | Cuts a person out of a photo with macOS Vision (for the portrait) |

## Controls

| Action | Mouse | Touch | Keyboard |
|---|---|---|---|
| Switch blade | Click a blade tab; horizontal or Shift+wheel | Swipe left/right | ←/→, PgUp/PgDn |
| Move highlight | Hover; wheel | Drag up/down | ↑/↓ |
| Select | Click | Tap | Enter/Space |
| Back | "B Back", browser Back | Back gesture | Esc/Backspace |

A controller works too (loaded only when one connects).

## The sky

`site/assets/sky/sky.mp4` is procedural clouds (seamless 30 s loop, 848×480) run through ntsc-rs. To re-render,
with the ntsc-rs standalone app from https://ntsc.rs/download/ (its CLI ships inside it):

```sh
node tools/sky/render.mjs --out sky.y4m --seconds 30 --fps 24          # clouds, raw video
ntsc-rs-cli -i sky.y4m -o site/assets/sky/sky.mp4 -p tools/sky/preset.json -c h264 --quality 18 --chroma-subsampling -y
ntsc-rs-cli -i sky.y4m -o still-fx.png -p tools/sky/preset.json -c png --single-frame-time 0 -y   # fallback frame
```

Then save `still-fx.png` as `site/assets/sky/sky.jpg`. The tape noise is expensive to encode, so the video uses a
low quality setting. The blue shade behind the hero text and the vignette are drawn by `sky.html` into the video
itself: layering them over the video in CSS made Firefox repaint the whole hero on every frame.

The hero portrait (`site/assets/images/portfolio/portrait.webp`, 960×1206 with transparency) was cut out on a Mac
with `swift tools/cutout.swift photo.jpg cutout.png person 0.2 0.4` (person segmentation, +0.2 EV exposure,
shadows lifted 0.4), then cropped to the figure and saved as WebP. Its bottom edge sits on the hero's. Playwright's bundled Chromium can't play H.264, so pass
`--channel chrome` to `tools/shot.mjs` to see the video in screenshots.

## Screenshots

```sh
npm install            # Playwright, pixelmatch, pngjs (dev only)
npx playwright install chromium
node tools/shot.mjs --hash '#/projects' --out shot.png [--ref other.png --diff diff.png]
```

## Credits

A fan-made tribute, not affiliated with or endorsed by Microsoft. Xbox, Xbox 360 and the dashboard's
artwork, sounds and ConvectionUI font belong to Microsoft. Selawik (fallback font) is © Microsoft under the
SIL Open Font License. Inter (© The Inter Project Authors) is under the SIL Open Font License. The sky's VHS look
is rendered with ntsc-rs.
