# Buni SF-Kit Firmware Docs

Documentation site for the Buni SF-Kit gateway and node firmware, built with [MkDocs Material](https://squidfunk.github.io/mkdocs-material/).

## Preview locally

```powershell
pip install -r requirements.txt
mkdocs serve
```

Open http://127.0.0.1:8000. Pages reload as you save.

## Edit

| What | Where |
| --- | --- |
| Pages | `docs/*.md`, one file per page |
| Sidebar order | `nav:` in `mkdocs.yml` |
| MQTT payload spec | `docs/asyncapi.yaml` |
| Styles | `docs/assets/extra.css` |

After changing `docs/asyncapi.yaml`, rebuild the API reference page (needs Node.js):

```powershell
npm install      # once
npm run api
```

`docs/api/` is generated. Commit it, but don't edit it by hand.

## Publish

Check the build first. `--strict` fails on broken links:

```powershell
mkdocs build --strict
```

**Cloudflare Pages** (free, works with private repos): connect the repo, then set

- Build command: `pip install -r requirements.txt && mkdocs build`
- Build output directory: `site`

**GitHub Pages**: the workflow in `.github/workflows/docs.yml` publishes on every push to `main`. Turn it on under repo Settings > Pages > Source: GitHub Actions. Private repos need a paid GitHub plan for Pages.
