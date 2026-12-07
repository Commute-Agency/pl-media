---
name: pl-script
description: >-
  Create, modify, or delete a PL Media Webflow animation script under scripts/.
  Use when the user asks to add, change, rename, or remove a script, animation,
  component, data-component, or manifest entry in this repo.
---

# PL Media script

One file in `scripts/` is one animation. Webflow only loads `master.js`. Read `README.md` before editing.

## Contract

A page script exports exactly:

```js
export const component = "kebab-name";
export const plugins = [];

export function camelName() {
  const roots = document.querySelectorAll("[data-component='kebab-name']");
  if (!roots.length) return;
}
```

- `component` is the `data-component` value. Unique across `scripts/`.
- `plugins` uses keys from `pluginSources` in `master.js`: `ScrollTrigger`, `Draggable`, `DrawSVGPlugin`, `CustomEase`, `InertiaPlugin`, `MotionPathPlugin`. Core GSAP is already loaded. An empty Club URL makes boot skip this animation.
- The exported function name is what `run` becomes in the manifest. `master.js` calls it. Do not call it at the bottom of the file.
- Do not import GSAP or Lenis. Use the `gsap` global.
- A helper imported by another script (see `case-study-slider.js`) exports only functions. No `component` line, so the manifest ignores it. Do not delete a helper while something still imports it.
- Lenis is started in the Webflow project. Do not add an init script for it here. Scripts may read `window.lenis` when that global already exists.
- Never edit `scripts/manifest.js` by hand.

After any create, modify, or delete that changes `component`, `plugins`, the exported function name, or the file name:

```bash
node tooling/write-manifest.mjs
```

Commit the script and `scripts/manifest.js` together. Do not retag or run `tooling/sync-webflow-urls.mjs` unless the user asks to publish. Publishing and the Webflow footer check are in [pl-publish](../pl-publish/SKILL.md).

## Create

1. Pick a kebab `component` that is not already in `scripts/manifest.js`.
2. Add `scripts/<file>.js` with the contract above. File name may differ from the component (`path-animation.js` → `path`).
3. Run `node tooling/write-manifest.mjs`.
4. Confirm the new row: `component`, `file`, `run`, `plugins`.

## Modify

1. Edit the script. Keep `component` stable unless the user wants the Webflow attribute renamed too.
2. If `component`, `plugins`, the exported function, or the file name changed, rename the file only when asked, then regenerate the manifest.
3. If the file was renamed, update every import of the old path.
4. Leave `master.js` alone unless a new plugin key is required in `pluginSources`.

## Delete

1. Confirm the file is not imported by another script.
2. Delete `scripts/<file>.js`.
3. Run `node tooling/write-manifest.mjs`.
4. Confirm that `component` is gone from `scripts/manifest.js`.
5. Tell the user to remove `data-component="<value>"` in Webflow. Do not edit Webflow from here.
