# PL Media scripts

Versioned animation scripts for Webflow. Each public animation is one file. GSAP, Club plugins, and Lenis stay on the page as globals and are not bundled.

Push to GitHub. Webflow loads a file from jsDelivr. Pin a tag on production.

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/USER/pl-media@1.0.0/scripts/inner-hero.js"></script>
```

While testing a branch, use the commit SHA so the CDN does not serve a stale `main`:

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/USER/pl-media@COMMIT/scripts/inner-hero.js"></script>
```

`case-study-slider.js` is imported by `case-study-section.js`. Do not add it on its own.

Public files: `inner-hero`, `path-animation`, `radial-slider`, `logo-slider`, `marquee`, `result-section`, `solutions-section`, `magnetic-cards`, `case-study-section`, `follow-cursor`, `init-lenis`.

## Change a script

1. Edit `scripts/<name>.js`.
2. Commit and push.
3. Open the jsDelivr URL with that commit SHA and confirm the file.
4. Tag a release and point the Webflow `src` at `@<tag>`.

A tag already used in Webflow stays frozen. The next change gets a new tag.

## Add a script

1. Add `scripts/<name>.js`. Select a root with `[data-component='…']` and return if it is missing. GSAP and Lenis are globals; do not import them.
2. Register it on `window.Webflow` at the bottom of the file, same as the other scripts.
3. Push, confirm the URL, then paste that URL into Webflow.
