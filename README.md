# lplinc — Fahim Shariar (Reyan)

Personal site and journal. Astro, no UI framework; the motion engine (one rAF
ticker, react-spring-style springs, text reveals, the sticky stack), the WebGL
hero, the circuit map and the contour canvases are hand-written in `src/scripts/`.

## Edit the content

| What | Where |
| --- | --- |
| Name, contact links, projects, timeline, hobbies | `src/data/site.ts` |
| Journal posts | `src/content/blog/*.md` (front matter: title, description, date, tags, draft) |
| CV download | `public/fahim-shariar-cv.docx` (swap for a PDF and update `contact.cv`) |
| Colours and type scale | tokens at the top of `src/styles/global.css` |

Items marked `TODO` in `site.ts` are placeholders to confirm (your exact part in
each project, the year you started at Taylor's).

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

## Publish on GitHub Pages

1. Create a repo on GitHub (e.g. `lplinc`) and push this folder to its `main` branch.
2. In the repo: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` deploys. The site lands at
   `https://<username>.github.io/lplinc/` (or at the root if the repo is named
   `<username>.github.io`).

### When you buy the lplinc domain

Add a file `public/CNAME` containing just the domain (e.g. `lplinc.com`), point
the domain's DNS at GitHub Pages, and push — the workflow switches the base path
to `/` automatically.
