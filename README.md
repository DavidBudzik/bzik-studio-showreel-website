# BZIK — interactive tools for marketing architectural projects

Static site (Hebrew RTL by default, English toggle), no build step. Netlify publishes the repository root (`netlify.toml`).

## What's here
| Path | Contents |
| --- | --- |
| `index.html`, `style.css`, `app.js`, `i18n.js` | The main page. Hebrew copy is inline with `data-i18n` keys; English lives in `i18n.js`. |
| `assets/img`, `assets/video`, `assets/fonts` | Optimised images (webp), the studio and Guest House films, fonts. |
| `container-house/` | Container House interactive sales presentation (from `container-house-presentation`, commit 513e3f5). |
| `guest-house/` | Forest Guest House 12-slide sales presentation with the live 3D model. |
| `tools/rz-plan/`, `tools/rz-3d/` | RZ Residence page (3D model, room-by-room renders) and the 3D viewer it embeds (three.js, GLB exported from the RZ styleguide Blender file with export-from-blender.py, about 9 MB, loads only when the model scrolls into view). |
| `tools/finish-selection/`, `tools/room-explorer/` | Finish Selection Studio and 360° Room Explorer (official BZIK logo). |
| `apps/prompt-studio/` | BZIK Prompt Studio (single offline HTML) and its user guide. |
| `projects/villa-galilee/` | Villa Galilee: SketchUp model / colour map / render compare across eight views. |
| `demos/wellness-axo.html` | Wellness Club axonometric scroll story. |
| `_redirects` | `/container-house` and `/guest-house` to their folders. |

## Sections of the main page
Hero · Intro · Stats · Toolkit (13 apps) · Who it's for · Experience tabs · Modular buildings (Container House + Forest Guest House) ·
Projects · Try it (facade and interior compare) · Process · Packages · Studio · Contact

## Run locally
Serve the folder over HTTP (`npx serve .` or `python -m http.server`), then open the printed address.

## Notes
- Some images are AI-assisted visualisations and are labelled in the gallery (Shenkin 46, the 3D floor plan).
- Container House is a demonstration project; Truframe is marked "in development".
- App cards 02–04 and 11 link to demos on bzik-white-label.netlify.app.
- The previous showreel version of this repository is tagged `showreel-2026-11`.
