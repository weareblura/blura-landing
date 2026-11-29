# BLURA LTD

Static landing page for BLURA LTD. HTML and CSS only. No analytics, no cookies, no secrets.

## Run locally

```bash
bash scripts/build.sh
python3 -m http.server 4321 -d dist
```

Open http://localhost:4321

The build copies `site/` into `dist/`. Serve `dist/`, so root-relative links resolve.

## Deploy on Netlify

Connect this GitHub repository to Netlify. Build settings are already in `netlify.toml`:

- Build command: `bash scripts/build.sh`
- Publish directory: `dist`

No environment variables are required. Do not add analytics tokens or other secrets.

Pushes to the production branch publish the site. Pull requests get a deploy preview.

### Before sharing the live site

1. Replace `https://blura.example` with the production origin (canonical URL, Open Graph, `robots.txt`, `sitemap.xml`). Search the repo for `blura.example`. Alternatively set `SITE_ORIGIN` in the Netlify UI, for example `https://blura.co.uk`, and the build will rewrite it. That value is a public URL, not a secret.
2. Replace `mailto:book@blura.example` with the real booking link. It is not a live inbox. Search for `TODO`.
3. Have the Privacy and Cookies pages reviewed. Both are marked as drafts and are not finished legal documents. `privacy@blura.example` is a placeholder.

Unknown URLs serve `404.html`. `/privacy` and `/cookies` rewrite to the matching pages.

## Fonts

[Bodoni Moda](https://github.com/indestructible-type/Bodoni) and [IBM Plex Sans](https://github.com/IBM/plex) are self-hosted under the SIL Open Font License. Licence texts are in `site/fonts/`.

The monogram and Open Graph image can be regenerated with `python3 scripts/render_assets.py` (needs Pillow and fontTools). That script is not part of the Netlify build.
