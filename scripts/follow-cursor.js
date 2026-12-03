// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "cursor";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = [];

export function followCursor() {
	const cursorWrapper = document.querySelector('[data-component="cursor"]');
	if (!cursorWrapper) return;
	if (cursorWrapper._revertCursor) cursorWrapper._revertCursor();

	const components = document.querySelectorAll("[data-cursor]");
	const label = cursorWrapper.querySelector('[data-target="label"]');
	const pointer = cursorWrapper.querySelector('[data-target="pointer"]');
	if (!components.length || (!label && !pointer)) return;

	if (label) {
		gsap.set(label, { autoAlpha: 0 });
	}
	if (pointer) {
		gsap.set("[data-pointer]", { autoAlpha: 0 });
	}

	const config = {
		followDuration: 0.5,
		tiltDuration: 0.35,
		tiltMin: -15,
		tiltMax: 15,
		tiltPerPx: 0.8,
		restoreDelay: 80,
		offset: 20,
	};

	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;

	let moveLabelX = null;
	let moveLabelY = null;
	let movePointer = null;
	let rotateLabel = null;
	let rotatePointer = null;
	let labelIntro = null;
	let pointerIntro = null;
	let motionReady = false;
	let lastX = null;
	let restoreTimer = 0;

	const ensureCursorMotion = () => {
		if (motionReady) return;
		motionReady = true;

		const follow = {
			duration: config.followDuration,
			ease: "power3.out",
		};
		const tilt = {
			duration: config.tiltDuration,
			ease: "power3.out",
		};

		if (label) {
			moveLabelX = gsap.quickTo(label, "x", follow);
			moveLabelY = gsap.quickTo(label, "y", follow);
			rotateLabel = gsap.quickTo(label, "rotation", tilt);
			labelIntro = gsap.timeline({
				paused: true,
				defaults: { ease: "power3.out", duration: 0.5 },
			});
			labelIntro.from(label, { scale: 0 });
		}

		if (pointer) {
			const pointerX = gsap.quickSetter(pointer, "x", "px");
			const pointerY = gsap.quickSetter(pointer, "y", "px");
			movePointer = (x, y) => {
				pointerX(x - pointer.offsetLeft - pointer.offsetWidth / 2);
				pointerY(y - pointer.offsetTop - pointer.offsetHeight / 2);
			};
			rotatePointer = gsap.quickTo(pointer, "rotation", tilt);
			pointerIntro = gsap.timeline({
				paused: true,
				defaults: { ease: "power3.out", duration: 0.5 },
			});
			pointerIntro.from(pointer, { scale: 0 });
		}
	};

	function setMouseOver(component) {
		const hasLabel =
			Boolean(label) && component.hasAttribute("data-cursor-label");
		const pointerType = component.getAttribute("data-cursor-pointer");
		const hasPointer = Boolean(pointer) && Boolean(pointerType);

		if (!hasLabel && !hasPointer) return;

		const applyTilt = (value) => {
			if (hasLabel && rotateLabel) rotateLabel(value);
			if (hasPointer && rotatePointer) rotatePointer(value);
		};

		const followMouse = (x, y) => {
			if (hasLabel && moveLabelX) {
				moveLabelX(x - label.offsetLeft + config.offset);
				moveLabelY(y - label.offsetTop + config.offset);
			}
			if (hasPointer && movePointer) movePointer(x, y);

			if (reduceMotion) return;

			if (lastX != null) {
				applyTilt(
					gsap.utils.clamp(
						config.tiltMin,
						config.tiltMax,
						(x - lastX) * config.tiltPerPx,
					),
				);
			}
			lastX = x;
			window.clearTimeout(restoreTimer);
			restoreTimer = window.setTimeout(() => {
				applyTilt(0);
			}, config.restoreDelay);
		};

		const toggleVisibility = (visible) => {
			gsap.set(cursorWrapper, {
				visibility: visible ? "visible" : "hidden",
			});

			if (label) {
				gsap.set(label, { autoAlpha: visible && hasLabel ? 1 : 0 });
			}

			if (!pointer) return;

			gsap.set("[data-pointer]", { autoAlpha: 0 });
			if (!hasPointer) return;

			gsap.set(component, {
				cursor: visible ? "none" : "default",
			});
			gsap.set(`[data-pointer="${pointerType}"]`, {
				autoAlpha: visible ? 1 : 0,
			});
		};

		const mouseEnter = (event) => {
			if (hasLabel) {
				const textTarget = label.firstElementChild || label;
				textTarget.textContent =
					component.getAttribute("data-cursor-label") || "";
			}
			ensureCursorMotion();
			toggleVisibility(true);
			if (hasLabel && labelIntro) labelIntro.timeScale(1).play();
			if (hasPointer && pointerIntro) pointerIntro.timeScale(1).play();
			followMouse(event.clientX, event.clientY);
		};

		const mouseLeave = () => {
			window.clearTimeout(restoreTimer);
			lastX = null;
			applyTilt(0);
			if (hasLabel && labelIntro) labelIntro.timeScale(3).reverse();
			if (hasPointer && pointerIntro) pointerIntro.timeScale(3).reverse();
			toggleVisibility(false);
		};

		const mouseMove = ({ clientX, clientY }) => {
			followMouse(clientX, clientY);
		};

		const clearMouseEvents = () => {
			component.removeEventListener("mouseenter", mouseEnter);
			component.removeEventListener("mouseleave", mouseLeave);
			component.removeEventListener("mousemove", mouseMove);
			window.clearTimeout(restoreTimer);
			gsap.set(component, { clearProps: "cursor" });
		};

		component.addEventListener("mouseenter", mouseEnter);
		component.addEventListener("mouseleave", mouseLeave);
		component.addEventListener("mousemove", mouseMove);

		return clearMouseEvents;
	}

	const mm = gsap.matchMedia();

	function init() {
		// Coarse and touch pointers keep the native cursor.
		mm.add("(hover: hover) and (pointer: fine)", () => {
			const cleanups = [];

			components.forEach((component) => {
				const clear = setMouseOver(component);
				if (clear) cleanups.push(clear);
			});

			return () => {
				cleanups.forEach((clear) => {
					clear();
				});
				window.clearTimeout(restoreTimer);
				lastX = null;
				motionReady = false;
				moveLabelX = null;
				moveLabelY = null;
				movePointer = null;
				rotateLabel = null;
				rotatePointer = null;
				labelIntro = null;
				pointerIntro = null;
				gsap.killTweensOf([label, pointer].filter(Boolean));
				if (label) gsap.set(label, { autoAlpha: 0 });
				if (pointer) gsap.set("[data-pointer]", { autoAlpha: 0 });
				gsap.set(cursorWrapper, { visibility: "hidden" });
			};
		});
	}

	init();

	cursorWrapper._revertCursor = () => {
		mm.revert();
	};
}

