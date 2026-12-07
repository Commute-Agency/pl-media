# Scripts de PL Media

Cada funcionalidad o animación vive en `scripts/`. `master.js` es el coordinador: mira la página y arranca solo los archivos cuyo `component` coincide con un `data-component` del DOM. Producción carga una **etiqueta**. El siguiente cambio recibe una etiqueta nueva.

```text
pl-media/
├── master.js                    lee el manifiesto y carga GSAP y las animaciones
├── scripts/
│   ├── manifest.js              generado a partir del component y los plugins de cada archivo
│   └── [script-animacion].js    [data-component="{selector}"]
└── tooling/
    ├── write-manifest.mjs       regenera scripts/manifest.js
    └── sync-webflow-urls.mjs    rellena la URL de abajo con origin y la etiqueta o el commit actual
```



---

## Cómo incrustarlo

Hay dos formas. La habitual es una sola etiqueta en el pie del sitio. La otra carga un archivo de `scripts/` y sus dependencias a mano.

### A - Todo el sitio, desde el pie

1. En el Designer, pon `data-component` en el elemento. El valor es el `component` de ese archivo (`modal`, `marquee`, `path`…).
2. Ve a **Ajustes del sitio → Código personalizado → Código del pie**.
3. Pega este código en el pie.
4. Publica.

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/Commute-Agency/pl-media@1af6c00869c3375310cda72f3cdd364d7db5f114/master.js"></script>
```

`master.js` recorre la página, arranca solo los archivos que coinciden y carga las dependencias que cada uno declara. Si un plugin no tiene URL en `pluginSources`, esa funcionalidad se omite y el resto sigue. La misma etiqueta, con la referencia actual, está en [Etiqueta](#etiqueta).

### B - Una sola funcionalidad

Sustituye `master.js` por la ruta del archivo, por ejemplo `scripts/modal.js`. Antes de esa etiqueta tienen que estar sus dependencias: GSAP y, si el archivo lista `plugins`, esos plugins. El archivo no se llama solo: hay que ejecutar la función que exporta.

```html
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<script type="module">
  import { modal } from "https://cdn.jsdelivr.net/gh/Commute-Agency/pl-media@[ETIQUETA AQUÍ]/scripts/modal.js";
  modal();
</script>
```

Sustituye `[ETIQUETA AQUÍ]` por la [referencia de abajo](#etiqueta). El nombre de la función y los plugins están al principio de cada archivo. ScrollTrigger y Draggable salen de jsDelivr. DrawSVG, CustomEase, Inertia y MotionPath usan las URLs de `pluginSources` en `master.js`.  


---

## Etiqueta

La etiqueta se genera sola al hacer push a `develop`, o al publicar una etiqueta de versión.

```html
1af6c00869c3375310cda72f3cdd364d7db5f114
```



Desde aquí puedes usarla para cargar `master.js` en el proyecto, o el módulo que necesites, como en [Cómo incrustarlo](#cómo-incrustarlo).

## Script nuevo

Crea `scripts/<archivo>.js`. El nombre del archivo puede diferir del componente (`path-animation.js` → `path`).

- `component`: valor único de `data-component` en Webflow.
- `plugins`: lista de `pluginSources` en `master.js`, o `[]`. Claves: `ScrollTrigger`, `Draggable`, `DrawSVGPlugin`, `CustomEase`, `InertiaPlugin`, `MotionPathPlugin`.
- La función exportada es la que llama `master.js`. No la invoques al final del archivo. Usa el global `gsap`; no lo importes.

```js
export const component = "my-component";
export const plugins = [];

export function myComponent() {
  const components = document.querySelectorAll("[data-component='my-component']");
  if (!components.length) return;

  function initMyComponent(component) {
    // Inicializa este elemento.
  }

  function init() {
    components.forEach(initMyComponent);
  }

  init();
}
```

Después, sigue [Cómo incrustarlo](#cómo-incrustarlo) para usarlo en el sitio.
