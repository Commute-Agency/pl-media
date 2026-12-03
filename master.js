import manifest from "./scripts/manifest.js";

const GSAP_VERSION = "3.12.7";

const gsapFile = (file) =>
	`https://cdn.jsdelivr.net/npm/gsap@${GSAP_VERSION}/dist/${file}`;

/**
 * Public plugins come from jsDelivr.
 * Club plugins are the minified files from your GSAP account, uploaded as
 * Webflow assets. Paste those URLs here. An empty string means the plugin
 * is not available, and boot skips every animation that needs it.
 */
export const pluginSources = {
	ScrollTrigger: gsapFile("ScrollTrigger.min.js"),
	Draggable: gsapFile("Draggable.min.js"),
	DrawSVGPlugin: "",
	CustomEase: "",
	InertiaPlugin: "",
	MotionPathPlugin: "",
};

const components = Object.fromEntries(
	manifest.map((entry) => [entry.component, entry]),
);

export function plan(names, { lenis = false } = {}) {
	const modules = [];
	const plugins = new Set();
	const skipped = [];

	if (lenis) plugins.add("ScrollTrigger");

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

	const needsGsap = modules.length > 0 || lenis;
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
	const lenis = typeof Lenis !== "undefined";
	const next = plan(names, { lenis });

	for (const { name, missing } of next.skipped) {
		console.warn(
			`[pl-media] skipped ${name}: set pluginSources.${missing.join(", pluginSources.")} in master.js`,
		);
	}

	if (!next.gsap) return next;

	await loadScript(gsapFile("gsap.min.js"));
	await Promise.all(next.plugins.map((plugin) => loadScript(pluginSources[plugin])));

	const loaded = next.plugins.map((plugin) => window[plugin]).filter(Boolean);
	if (loaded.length) gsap.registerPlugin(...loaded);

	if (lenis) {
		const { initLenis } = await import("./scripts/init-lenis.js");
		whenWebflowReady(() => initLenis());
	}

	await Promise.all(
		next.modules.map(async (component) => {
			const module = await import(`./scripts/${component.file}`);
			whenWebflowReady(() => module[component.run]());
		}),
	);

	return next;
}

if (typeof document !== "undefined") {
	start();
}
