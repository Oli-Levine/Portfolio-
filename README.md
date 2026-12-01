# Oli Levine – portfolio

A static site written in plain HTML, CSS and JS. There's no build step and no dependencies.

```
index.html                       Home
about/index.html                 "More about me" (a stub until the destination is decided)
projects/fantasy-tennis/         Case study 01
projects/bcl-job-tracker/        Case study 02 (BCL job tracker & insights)
projects/dissertation/           Case study 03 (layout done, copy still to write)
404.html
assets/css/base.css              Shared tokens, header, footer, links, motion
assets/css/{home,tennis,bcl,dissertation}.css   Per-page styles
assets/js/site.js                Scroll reveal, count-up, scroll-linked ball/card
```

## Run locally

    python3 -m http.server 8000    # then open http://localhost:8000

## Deploy

Every page links to the others with relative paths, so the site works at a domain root or in a subfolder.

- **Vercel / Netlify / Cloudflare Pages**: import the repo, with no framework, no build command and the repo root as the output directory.
- **GitHub Pages**: Settings → Pages → deploy from branch, root folder.

The 404 page uses root-relative links, so it is correct when the site is served at a domain root.

## Still to write

Search for `[` to find every placeholder:

- the closing line in the footer (it's repeated in each page's footer)
- the About page and where "More about me" should go
- BCL: the three impact numbers and "What I learnt"
- the dissertation question, title, abstract, AI research, findings and the Fig. 1 caption
  (Fig. 1 is illustrative, so swap it for a real chart)
- "What I learnt" on each case study

Any number written as `<span data-count="25">25</span>` counts up on scroll.

BCL report pages are `assets/img/bcl/report-NN.jpg` (1600px, opened in the viewer) and `report-NN-sm.jpg` (720px thumbnails), rendered from the PDF. For a new edition, re-render both and update the captions.

## Motion

Pages fade and rise on load, sections reveal on scroll, link underlines draw on hover and arrows nudge right. The tennis court lines draw in and the players play one serve and return. On the tennis page a ball rolls along the timeline, and on the BCL page a card moves through the pipeline. When `prefers-reduced-motion` is set, all of this is switched off and the final states show straight away.
