export function initLenis() {
	if (typeof Lenis === "undefined" || window.lenis) return;

	const hasScrollTrigger = typeof ScrollTrigger !== "undefined";
	if (hasScrollTrigger) gsap.registerPlugin(ScrollTrigger);

	const LERP = 0.1;

	const lenis = new Lenis({
		smoothWheel: true,
		allowNestedScroll: true,
		lerp: LERP,
		anchors: true,
		touchMultiplier: 2,
	});

	window.lenis = lenis;

	if (hasScrollTrigger) lenis.on("scroll", ScrollTrigger.update);

	gsap.ticker.add((time) => {
		lenis.raf(time * 1000);
	});

	gsap.ticker.lagSmoothing(0);
}

window.Webflow ||= [];
window.Webflow.push(() => {
	initLenis();
});
