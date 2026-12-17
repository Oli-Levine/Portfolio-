# Oli Levine – portfolio

A static site written in plain HTML, CSS and JS. There's no build step and no dependencies.

```
index.html                       Home
about/index.html                 "More about me"
projects/bcl-job-tracker/        Case study 01 (BCL job tracker & insights)
projects/fantasy-tennis/         Case study 02
404.html
assets/css/base.css              Shared tokens, header, footer, links, motion
assets/css/{home,tennis,bcl,about}.css   Per-page styles
assets/js/site.js                Scroll reveal, count-up, scroll-linked ball/card
assets/js/about.js               About page: retyping question bar, photo stacks
```

## Run locally

    python3 -m http.server 8000    # then open http://localhost:8000

## Deploy

Every page links to the others with relative paths, so the site works at a domain root or in a subfolder.

- **Vercel / Netlify / Cloudflare Pages**: import the repo, with no framework, no build command and the repo root as the output directory.
- **GitHub Pages**: Settings → Pages → deploy from branch, root folder.

The 404 page uses root-relative links, so it is correct when the site is served at a domain root.

## Still to write

Nothing outstanding.

The CV page is `cv/`. It shows `assets/img/cv.svg` and offers `assets/oli-levine-cv.pdf` as a download. To update it, replace the PDF and regenerate the image with `pdftocairo -svg assets/oli-levine-cv.pdf assets/img/cv.svg`. If the contact line moves, check the tap targets in `cv/index.html`. Search for `[` to find any other placeholder.

Any number written as `<span data-count="25">25</span>` counts up on scroll.

BCL report pages are `assets/img/bcl/report-NN.jpg` (1600px, opened in the viewer) and `report-NN-sm.jpg` (720px thumbnails), rendered from the PDF. For a new edition, re-render both and update the captions.

## Link preview

Every page shares one preview image, `assets/og-image.png` (1200×630), at `https://www.olilevine.com/assets/og-image.png`. Each page keeps its own title and description. The source is `design/og-card.html`: open it at 1200×630 and screenshot it to regenerate the image. If the domain changes, update the `og:url`, `og:image` and `canonical` tags.

## Motion

Pages fade and rise on load, sections reveal on scroll, link underlines draw on hover and arrows nudge right. The tennis court lines draw in and the players play one serve and return. On the tennis page a ball rolls along the timeline, and on the BCL page a card moves through the pipeline. When `prefers-reduced-motion` is set, all of this is switched off and the final states show straight away.

## Analytics

Every page loads Vercel Web Analytics (`/_vercel/insights/script.js`, in each `<head>`). It is cookieless, so no cookie banner is needed. The script only exists once the site is deployed on Vercel, so it shows as a 404 when you run the site locally; that's expected. Data appears under vercel.com → portfolio → Analytics. A new page needs the same three lines in its `<head>`.
