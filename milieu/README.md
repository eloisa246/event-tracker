# Milieu

Prototype of a personal relationship atlas. Vite + React (htm templates, no JSX build step needed). All data is fictional and stored in localStorage.

```bash
cd milieu
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs dist/
```

## Structure
- `src/tokens.css`: colour and type tokens (light and dark)
- `src/app.css`: layout and components
- `src/lib/`: dates, vocabulary, seed data, scoring (`intelligence.js`), logging, Atlas layout
- `src/ui/`: Glyph, Track and other atoms; sheets (log, plan, add person, capacity)
- `src/screens/`: Today, Atlas, People, Profile, Possibilities, Plans
- `references/` and `DESIGN.md`: visual direction

## Deploy on Vercel
1. On vercel.com, choose **Add New → Project** and import `eloisa246/event-tracker`.
2. Set **Root Directory** to `milieu`. The framework is detected as Vite: build command `npm run build`, output `dist`.
3. Pick the production branch (`claude/milieu-interactive-prototype-8hgvoj` until it's merged). Every push then deploys, and branches get preview URLs.
