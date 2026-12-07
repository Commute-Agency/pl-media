# PL Media scripts

One file in `scripts/` is one Webflow animation. GSAP stays on the page. Lenis is started in the Webflow project, not by this repo. Production loads a **tag**. The next change gets a new tag.

```text
pl-media/
├── master.js                    reads the manifest and loads GSAP + the animations
├── scripts/
│   ├── manifest.js              generated from each file's component and plugins
│   └── [animaiton-script].js    [data-component="{selector}"]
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
  1. Lenis         library and startup live in the Webflow project
  2. master.js     loads GSAP, the plugins, and the animations on the page
        │
        ▼
Publish
```

`master.js` is the only file pasted in Webflow. It reads `[data-component]` on that page and requests GSAP plus the plugins declared by those files. ScrollTrigger and Draggable come from jsDelivr. DrawSVG, CustomEase, Inertia, and MotionPath need their Webflow asset URLs in `pluginSources` inside `master.js`. Until a Club URL is set, master skips that animation and leaves the others running.



<!-- cdn-sync -->

Latest ref: `e04a750c15bea80ab2b5fff5e9e5101b030f5fca` on `Commute-Agency/pl-media` (commit; tag a release before production).

Boot:

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/Commute-Agency/pl-media@1af6c00869c3375310cda72f3cdd364d7db5f114/master.js"></script>
```

<!-- /cdn-sync -->



Pushing a tag runs `.github/workflows/sync-webflow-url.yml`, which fills the URL above and commits it on the default branch. The tag stays where it is. To fill the same block locally:

```bash
node tooling/sync-webflow-urls.mjs
node tooling/sync-webflow-urls.mjs 1.0.1
```

## New version

```text
edit scripts/<file>.js → node tooling/write-manifest.mjs → push → test with the commit SHA
        → merge → git tag 1.0.1 && git push origin 1.0.1
        → the tag push updates this README → paste in Webflow → publish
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

A helper that another script imports, such as `case-study-slider.js`, exports only its function. No `component` line, so `write-manifest.mjs` leaves it out. Lenis is not part of this repo. If a script reads `window.lenis`, that instance comes from the Webflow project.
