---
name: pl-publish
description: >-
  Publish PL Media and check the Webflow boot script. Use when the user asks
  to publish, ship, go live, sync the CDN URL, or update master.js in Webflow.
---

# PL Media publish

Webflow loads one module: `master.js` from jsDelivr. Lenis and Barba stay in the site footer. Do this only when the user asks to publish.

Site: **PL Media Content** (`6ac5480de63b3924301d31de`), `https://pl-media-content.webflow.io`. No custom domains.

## Check

1. Read `<!-- cdn-sync -->` in `README.md` and `git rev-parse HEAD`.
2. Read the site footer with `data_scripts_tool` → `get_site_freeform_code` (`location: footer`).
3. Fetch the live homepage and read `cdn.jsdelivr.net/gh/Commute-Agency/pl-media@…/master.js`.

The footer draft and the live HTML can disagree. Trust the live HTML for what visitors get. Trust the footer draft for what the next publish will ship.

## Update the footer

Change the footer only when its `pl-media@…/master.js` src is not the ref that should go live (the README tag, or `HEAD` when there is no tag).

Replace that `src` only. Keep every other line, including Lenis and Barba. Write it back with `set_site_freeform_code` (`location: footer`). Do not register a hosted script. Do not clear scripts.

If the live page is already on that ref and the footer draft is older, fix the draft and do not publish. Publishing would roll the live script back and would also ship other unpublished Designer edits.

## Publish the site

Publish with `data_sites_tool` → `publish_site` only when the live HTML is behind the ref and the user asked to publish.

```json
{ "site_id": "6ac5480de63b3924301d31de", "customDomains": [], "publishToWebflowSubdomain": true }
```

Fetch the homepage again. Stop when the live `src` matches the ref. Do not publish a second time to chase a timestamp.

Leave `tooling/sync-webflow-urls.mjs` and git tags alone unless the user also asks to cut a release. A tag push updates the README through `.github/workflows/sync-webflow-url.yml`. Do not move a tag Webflow already uses.
