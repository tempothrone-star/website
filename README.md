# AI Security Lab

A 3D website about AI security, built with Vite and Three.js. It covers the OWASP Top 10 for LLM Applications (2025), shows defense in depth, includes a simulated prompt-injection demo, and integrates the [Swarm Rebuild](https://github.com/DhvanilPatel/swarm-cursors) Chrome extension.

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
| `index.html` | All page content and sections |
| `src/scene.js` | Three.js hero: a protected core, orbit rings, and a flocking swarm of cursor agents that scatter from the pointer |
| `src/ui.js` | Scroll reveals, 3D tilt cards, the pointer-driven defense stack, and the guardrail demo |
| `src/style.css` | Styles, including the responsive and reduced-motion rules |
| `public/favicon.svg` | Site icon |

## Integration with Swarm Rebuild

The extension rebuilds any normal web page, including this one. The "Swarm Rebuild" section links to the Chrome Web Store listing, explains how to use the extension, and embeds its demo image from the upstream repository.

The site and the extension are separate. The site does not contain or call the extension's code, and no data passes between them. The upstream repository has no license yet, so its code is not reused here.

## Notes

- The guardrail demo is a scripted simulation. No model is called.
- Under `prefers-reduced-motion`, the hero draws a still frame instead of animating.
- If WebGL is unavailable, the hero falls back to a CSS gradient.
