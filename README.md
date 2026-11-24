# lplinc — Fahim Shariar (Reyan)

Personal site and journal, built with Astro in the Lumio design system
(warm ivory, Inter, glass cards, three signature gradients). Page behaviour —
smooth scroll, reveals, theme toggle, project tabs — is in `src/scripts/site.ts`.

## Edit the content

| What | Where |
| --- | --- |
| Name, contact links, projects, education, experience | `src/data/site.ts` |
| Photos | `src/assets/` (Astro resizes and compresses them on build) |
| Journal posts | `src/content/blog/*.md` (front matter: title, description, date, tags, draft) |
| CV download | `public/fahim-shariar-cv.docx` (swap for a PDF and update `contact.cv`) |
| Colours and type scale | tokens at the top of `src/styles/global.css` |

Items marked `TODO` in `site.ts` are placeholders to confirm (your exact part in
each project).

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
