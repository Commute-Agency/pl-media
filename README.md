# PL Media scripts

One file in `scripts/` is one Webflow animation. GSAP and Lenis stay on the page. Production loads a **tag**. The next change gets a new tag.

```text
pl-media/
├── master.js                    reads the manifest and loads GSAP + the animations
├── scripts/
│   ├── manifest.js              generated from each file's component and plugins
│   ├── inner-hero.js            [data-component="inner-hero"]
│   ├── path-animation.js        [data-component="path"]
│   ├── radial-slider.js         [data-component="radial-slider"]
│   ├── logo-slider.js           [data-component="logo-slider"]
│   ├── marquee.js               [data-component="marquee"]
│   ├── result-section.js        [data-component="results"]
│   ├── solutions-section.js     [data-component="solutions"]
│   ├── magnetic-cards.js        [data-component="magnetic-cards"]
│   ├── case-study-section.js    [data-component="case-study"]
│   ├── case-study-slider.js     imported by case-study-section.js
│   ├── follow-cursor.js         [data-component="cursor"]
│   └── init-lenis.js            called by boot when the Lenis global exists
└── tooling/
    ├── write-manifest.mjs       rebuilds scripts/manifest.js
    └── sync-webflow-urls.mjs    fills the URL below from origin + current tag or commit
```

## On a Webflow page

```text
Designer element
  data-component = value in the tree
        │
        ▼
Site settings → Custom code → Footer code
  1. Lenis         the library only; master starts it
  2. master.js     loads GSAP, the plugins, and the animations on the page
        │
        ▼
Publish
```

`master.js` is the only file pasted in Webflow. It reads `[data-component]` on that page and requests GSAP plus the plugins declared by those files. ScrollTrigger and Draggable come from jsDelivr. DrawSVG, CustomEase, Inertia, and MotionPath need their Webflow asset URLs in `pluginSources` inside `master.js`. Until a Club URL is set, master skips that animation and leaves the others running.

<!-- cdn-sync -->

Latest ref: `1af6c00869c3375310cda72f3cdd364d7db5f114` on `Commute-Agency/pl-media` (commit; tag a release before production).

Lenis, then boot:

```html
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js"></script>
<script type="module" src="https://cdn.jsdelivr.net/gh/Commute-Agency/pl-media@1af6c00869c3375310cda72f3cdd364d7db5f114/master.js"></script>
```

<!-- /cdn-sync -->

Refresh that URL after a release:

```bash
node tooling/sync-webflow-urls.mjs
```

## New version

```text
edit scripts/<file>.js → node tooling/write-manifest.mjs → push → test with the commit SHA
        → merge → git tag 1.0.1 && git push origin 1.0.1
        → node tooling/sync-webflow-urls.mjs → paste in Webflow → publish
```

A tag already used in Webflow stays frozen. jsDelivr keeps that URL. Do not move it.

## New script

Webflow still pastes only `master.js`. A new animation is a file under `scripts/` that the manifest can see.

```text
scripts/<file>.js
  export const component   →  data-component on the element
  export const plugins     →  names from pluginSources in master.js
  export function …        →  the name master calls
        │
        ▼
node tooling/write-manifest.mjs
        │
        ▼
scripts/manifest.js        generated — do not edit
```

```js
export const component = "marquee";
export const plugins = [];

export function marquee() {
  const roots = document.querySelectorAll("[data-component='marquee']");
  if (!roots.length) return;
}
```

`plugins` uses the keys in `pluginSources`: `ScrollTrigger`, `Draggable`, `DrawSVGPlugin`, `CustomEase`, `InertiaPlugin`, `MotionPathPlugin`. Core GSAP is loaded for you. A Club plugin with an empty URL in `master.js` makes boot skip this animation until that URL is set.

Do not import GSAP or Lenis. Do not call the function at the bottom of the file. `master.js` does that when the attribute is on the page.

Commit the new file and `scripts/manifest.js` together.

A helper that another script imports, such as `case-study-slider.js`, exports only its function. No `component` line, so `write-manifest.mjs` leaves it out. `init-lenis.js` is the same: `master.js` calls it when the Lenis library is already on the page.
