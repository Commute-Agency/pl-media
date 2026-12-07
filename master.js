import manifest from "./scripts/manifest.js";

const GSAP_VERSION = "3.15.0";

const gsapFile = (file) =>
	`https://cdn.jsdelivr.net/npm/gsap@${GSAP_VERSION}/dist/${file}`;

const clubFile = (file) =>
	`https://cdn.prod.website-files.com/gsap/${GSAP_VERSION}/${file}`;

/**
 * Public plugins come from jsDelivr.
 * Club plugins are the minified files from your GSAP account, uploaded as
 * Webflow assets. Paste those URLs here. An empty string means the plugin
 * is not available, and boot skips every animation that needs it.
 */
export const pluginSources = {
	ScrollTrigger: gsapFile("ScrollTrigger.min.js"),
	Draggable: gsapFile("Draggable.min.js"),
	DrawSVGPlugin: clubFile("DrawSVGPlugin.min.js"),
	CustomEase: clubFile("CustomEase.min.js"),
	InertiaPlugin: clubFile("InertiaPlugin.min.js"),
	MotionPathPlugin: clubFile("MotionPathPlugin.min.js"),
};

const components = Object.fromEntries(
	manifest.map((entry) => [entry.component, entry]),
);

export function plan(names) {
	const modules = [];
	const plugins = new Set();
	const skipped = [];

	for (const name of new Set(names)) {
		const component = components[name];
		if (!component) continue;

		const missing = component.plugins.filter((plugin) => !pluginSources[plugin]);
		if (missing.length) {
			skipped.push({ name, missing });
			continue;
		}

		modules.push(component);
		for (const plugin of component.plugins) plugins.add(plugin);
	}

	const needsGsap = modules.length > 0;
	return {
		gsap: needsGsap,
		plugins: needsGsap ? [...plugins] : [],
		modules,
		skipped,
	};
}

function loadScript(src) {
	return new Promise((resolve, reject) => {
		const script = document.createElement("script");
		script.src = src;
		script.onload = () => resolve(src);
		script.onerror = () => reject(new Error(`Failed to load ${src}`));
		document.head.appendChild(script);
	});
}

function whenWebflowReady(run) {
	window.Webflow ||= [];
	window.Webflow.push(run);
}

export async function start(root = document) {
	const names = [...root.querySelectorAll("[data-component]")].map(
		(element) => element.getAttribute("data-component"),
	);
	const next = plan(names);

	for (const { name, missing } of next.skipped) {
		console.warn(
			`[pl-media] skipped ${name}: set pluginSources.${missing.join(", pluginSources.")} in master.js`,
		);
	}

	if (!next.gsap) return next;

	/* Webflow can already ship GSAP (site setting) and Lenis binds to that copy.
	   Loading a second copy splits ScrollTrigger in two, so reuse what exists. */
	if (!window.gsap) await loadScript(gsapFile("gsap.min.js"));
	await Promise.all(
		next.plugins
			.filter((plugin) => !window[plugin])
			.map((plugin) => loadScript(pluginSources[plugin])),
	);

	const loaded = next.plugins.map((plugin) => window[plugin]).filter(Boolean);
	if (loaded.length) gsap.registerPlugin(...loaded);

	/* Import in parallel, but run in one pass and in page order. Pinned
	   ScrollTriggers must be created top to bottom, or a lower pin ignores
	   the spacer of a pin above it and starts too early. */
	const loadedModules = await Promise.all(
		next.modules.map(async (component) => ({
			component,
			module: await import(`./scripts/${component.file}`),
		})),
	);

	const pageOrder = (name) =>
		[...root.querySelectorAll("[data-component]")].findIndex(
			(element) => element.getAttribute("data-component") === name,
		);
	loadedModules.sort(
		(a, b) => pageOrder(a.component.component) - pageOrder(b.component.component),
	);

	whenWebflowReady(() => {
		for (const { component, module } of loadedModules) {
			try {
				module[component.run]();
			} catch (error) {
				console.error(`[pl-media] ${component.component} failed`, error);
			}
		}

		if (window.ScrollTrigger) {
			ScrollTrigger.sort();
			ScrollTrigger.refresh();
		}
	});

	return next;
}

if (typeof document !== "undefined") {
	start();
}
