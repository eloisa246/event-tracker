# Milieu design direction

Tagline: *A life, in relation.* Think of it as an object you'd collect, not an expensive journal.

## References (`references/`)
| File | What to take from it |
|---|---|
| `01-wired-new-commons.png` | Confident flat colour blocks (one big moss field), grainy black spheres, tick-mark dials, grids of crosses, a small heavy sans headline in the corner. Geometry stands in for data. |
| `02-lupi-postcard.png` | Concentric-ring circles on stems. Ring count is a data value. Hand-drawn warmth, a limited palette of red, blue and black, faint tally marks along the bottom. |
| `03-watercolour-orbits.jpg` | Translucent overlapping discs, radiating hairlines from a centre point, small hatched grids as annotations, a ruled and dashed ground. Layering shows overlap between circles. |
| `05-lupi-tally-bundles.png` | Bundles of tally strokes with a coloured lead bar, light and dark versions. Use for logged moments and history: each stroke is one interaction. |
| `06-lupi-paper-mobile.png` | Cut-paper discs in yellow, red and black with pie wedges and spokes. This is the Possibilities atmosphere: playful and tactile. |
| `07-lupi-scrapbook-geometric.png` | Hatched planes, colour-striped bars, a small grid of filled cells, handwritten tallies. Use as annotation language for Plans and the read. |
| `04-lupi-search-engines.png` | Fan and branch glyphs joined by dotted paths, ovals in rows as a calendar. Every mark encodes something. |

## Atmospheres (one system, five registers)
| Area | Feeling | Treatment |
|---|---|---|
| Today | Purposeful, energetic | Moss colour block, 30-day dial |
| Atlas | Immersive, exploratory | Night ground, ivory marks, grain spheres |
| Profiles | Intimate, sentimental | Warm paper, more serif, circle-colour header |
| Possibilities | Playful, imaginative | Yellow field with red and black cut-paper discs |
| Plans | Clean, utilitarian | Near-white, thin rules, no ornament |

Area tokens are overridden on `.area-*` in `src/app.css`.

## Rules
- **Colour:** ivory ground, ink, plus moss, oxblood, periwinkle, amber, clay, slate and plum. One solid colour block per screen at most. Tokens live in `src/tokens.css`.
- **Type:** Archivo, expanded and black, for display; Archivo for body; JetBrains Mono for labels and data. Instrument Serif is reserved for the briefing and "How you met".
- **Marks:** every circle, ring, ray and tick must encode a value. The relationship signature (`ui/atoms.js` → `Glyph`) is the signature element: rays for the eight qualities, inner rings for the stage, a dashed ring for the trajectory.
- **Texture:** grain only on spheres, the user's centre point and quiet relationships (stippled). Never as a full-page wash.
- **Avoid:** rounded cards everywhere, gradients, hearts, badges or streaks, cartoon avatars.

## Next design moves
1. Swap the CSS approximations for drawn SVG assets that match the references: grain spheres, a cross grid for "room to grow", hatched annotation grids.
2. Build a component sheet page (`/system`) to tune tokens visually.
3. Add motion for the Atlas: settle-in on load, and morph between the Now and past snapshots.
