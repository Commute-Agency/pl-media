import { caseStudySlider } from "./case-study-slider.js";

// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "case-study";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = ["ScrollTrigger","DrawSVGPlugin","Draggable","InertiaPlugin"];


export function caseStudySection() {
	const root = document.querySelector("[data-component='case-study']");
	if (!root) return;

	const path = root.querySelector("[data-target='path'] path");

	function enterPathAnimation() {
		if (!path) return;

		if (!DrawSVGPlugin || !ScrollTrigger) {
			gsap.registerPlugin(DrawSVGPlugin, ScrollTrigger);
		}

		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;

		if (reduceMotion) {
			gsap.set(path, { drawSVG: "0% 100%" });
			return;
		}

		gsap.fromTo(
			path,
			{ drawSVG: "0% 0%" },
			{
				drawSVG: "0% 100%",
				ease: "none",
				scrollTrigger: {
					id: "enter-path-animation",
					trigger: root,
					start: "top center",
					end: "bottom center",
					toggleActions: "play reverse play reverse",
				},
			},
		);
	}

	function movePathFromSliderProgress() {
		const svg = path?.ownerSVGElement;
		if (!path || !svg) return;

		const slider = document.querySelector("[data-component='case-slider']");
		if (!slider) return;

		root._revertCasePath?.();

		const viewBox = svg.viewBox?.baseVal;
		const base = viewBox?.width
			? {
					x: viewBox.x,
					y: viewBox.y,
					width: viewBox.width,
					height: viewBox.height,
				}
			: {
					x: 0,
					y: 0,
					width: svg.clientWidth || 1,
					height: svg.clientHeight || 1,
				};

		let distance = 0;
		let resizeTimer = 0;
		const setX = gsap.quickSetter(path, "x", "px");
		const overflowResets = [];

		const apply = () => {
			const progress = gsap.utils.clamp(
				0,
				100,
				parseFloat(slider.dataset.progress) || 0,
			);
			setX(gsap.utils.mapRange(0, 100, 0, -distance, progress));
		};

		const fitSvg = () => {
			svg.style.width = "";
			svg.style.height = "";
			svg.style.left = "";
			svg.style.right = "";
			svg.style.marginLeft = "";
			svg.style.maxWidth = "";
			svg.setAttribute(
				"viewBox",
				`${base.x} ${base.y} ${base.width} ${base.height}`,
			);

			const width = svg.clientWidth || window.innerWidth;
			const height = svg.clientHeight;
			const position = getComputedStyle(svg).position;
			const configured = parseFloat(root.dataset.pathShift);
			distance = Number.isFinite(configured) ? configured : width * 0.12;

			const pxPerUnit = width / base.width || 1;
			const stroke = parseFloat(path.getAttribute("stroke-width")) || 0;
			const room = distance + (stroke / 2) * pxPerUnit;
			const pad = room / pxPerUnit;

			svg.setAttribute(
				"viewBox",
				`${base.x - pad} ${base.y} ${base.width + pad} ${base.height}`,
			);
			svg.style.overflow = "visible";
			svg.style.maxWidth = "none";
			svg.style.width = `${width + room}px`;
			if (height) svg.style.height = `${height}px`;

			if (position === "static") {
				svg.style.marginLeft = `-${room}px`;
			} else {
				svg.style.right = "auto";
				svg.style.left = `-${room}px`;
			}

			apply();
		};

		let node = svg;
		while (node && node !== root.parentElement) {
			overflowResets.push([node, node.style.overflow]);
			node.style.overflow = "visible";
			node = node.parentElement;
		}

		fitSvg();

		const progressObserver = new MutationObserver(apply);
		progressObserver.observe(slider, {
			attributes: true,
			attributeFilter: ["data-progress"],
		});

		const onResize = () => {
			window.clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(fitSvg, 150);
		};
		window.addEventListener("resize", onResize);

		root._revertCasePath = () => {
			progressObserver.disconnect();
			window.removeEventListener("resize", onResize);
			window.clearTimeout(resizeTimer);
			gsap.set(path, { clearProps: "x" });
			svg.setAttribute(
				"viewBox",
				`${base.x} ${base.y} ${base.width} ${base.height}`,
			);
			gsap.set(svg, {
				clearProps: "overflow,width,height,marginLeft,left,right,maxWidth",
			});
			overflowResets.forEach(([element, overflow]) => {
				element.style.overflow = overflow;
			});
		};
	}

	function init() {
		caseStudySlider();
		enterPathAnimation();
		movePathFromSliderProgress();
	}

	init();
}

