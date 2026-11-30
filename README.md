# BLURA LTD

Landing page for BLURA LTD. Static HTML and CSS, with self-hosted type and a small amount of motion on the homepage. No analytics and no cookies.

## Run locally

```bash
bash scripts/build.sh
python3 -m http.server 4321 -d dist
```

Open http://localhost:4321

Clean paths such as `/privacy` are rewritten in `netlify.toml`. The local Python server serves the `.html` files directly, so use `/privacy.html` locally, or open the Netlify preview for the clean URLs and the form.

## Deploy

Connect the GitHub repository to Netlify. `netlify.toml` sets:

- Build command: `bash scripts/build.sh`
- Publish directory: `dist`

No environment variables are required. The enquiry form uses Netlify Forms (`data-netlify="true"` on the homepage). `netlify.toml` sets `ignore_html_forms = false` so the deploy scans the form even if the Netlify UI still says form detection is off. After a deploy, the live homepage should no longer contain `data-netlify`. Netlify strips that attribute once it has registered the form.

Pushes to the production branch publish the site. Pull requests get a deploy preview.

## One config file

Edit only [`site/config.json`](site/config.json).

| Field | Now | On the page until it is filled in |
| --- | --- | --- |
| `price` | `£[TBC]` | Price on request |
| `duration` | `[X] working days` | Agreed when we scope the diagnostic |
| `bookingUrl` | `#book` | Kept for later. The page opens the enquiry form from “Let’s talk” |
| `siteOrigin` | `https://blura-landing.netlify.app` | Canonical, Open Graph, sitemap, robots, llms.txt |

When `price` or `duration` no longer looks unfinished, the build prints that value instead of the public sentence. Set `SITE_ORIGIN` in the Netlify UI only when the public domain changes. It is not a secret. After changing the origin, the build recalculates the Content-Security-Policy hash for the JSON-LD script.

Privacy, cookies and terms are drafts and need review.

The monogram and Open Graph image can be regenerated with `python3 scripts/render_assets.py` (Pillow and fontTools). That script is not part of the Netlify build.

## Fonts and motion

[Onest](https://github.com/googlefonts/onest) is self-hosted under the SIL Open Font License. The licence is in `site/fonts/`.

The homepage loads self-hosted Lenis 1.3.23 from `site/js/lenis.mjs`. Nothing is loaded from a third-party CDN. Smooth scroll is off on touch, and motion is skipped when the visitor prefers reduced motion. The hero photographs are the Lumora layer assets, stored under `site/assets/hero/`.
