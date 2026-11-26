# AI Security Lab

A website about AI security (the OWASP Top 10 for LLM Applications, 2025), built on the Swarm cursor engine.

The page is a normal, static site. Its build animation is the Swarm Rebuild engine: press **Build this page with the swarm** and cursors snapshot the live DOM, wipe the page, and rebuild it piece by piece with crosshair boxes, typed text, pen-tool lines, ruler guides and duplicates. Sound is synthesized in the browser. **Go live** returns the real, clickable page.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview   # serve dist/ on http://localhost:4173
```

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | All page content: hero, risk cards, defense layers, guardrail demo, checklist |
| `public/swarm/swarm.js` | The Swarm Rebuild engine, copied unchanged from `DhvanilPatel/swarm-cursors/swarm-rebuild/swarm.js` (commit `eef4b5e`) |
| `src/main.js` | Loads the engine on the build button. A second press toggles it off, the same way the extension's icon does |
| `src/ui.js` | The guardrail demo (a scripted simulation, no model is called) |
| `src/style.css` | Light "design canvas" styling in the Swarm palette |

## How the page fits the engine

The engine rebuilds whatever the DOM looks like, so the layout is kept simple enough to capture well: flat cards with borders, a single left edge for ruler guides, repeated card markup (which the engine turns into duplicates), and real text. Avoid WebGL, video and heavy 3D transforms, since the engine can't rebuild those (see the upstream README, "Limits").

The engine waits for scrolling to unlock work below the fold. Scroll, or use **Tour**, to keep it building.

## License and credit

- The engine is adapted from Joel Califa's [Swarm](https://califa.github.io/swarm-site/). The upstream repository, [`swarm-cursors`](https://github.com/DhvanilPatel/swarm-cursors), has **no license yet** and asks that reuse be checked with Joel Califa first.
- This repository copies that code verbatim. Before publishing this site or reusing the code, get permission from the upstream author and from Joel Califa.
- OWASP content is summarized from the [OWASP Top 10 for LLM Applications (2025)](https://genai.owasp.org/llm-top-10/).
- The guardrail demo is an educational simulation, not a security audit.
