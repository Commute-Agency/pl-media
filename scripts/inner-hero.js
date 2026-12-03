// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "inner-hero";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = [];

export function innerHero() {
	const component = document.querySelector("[data-component='inner-hero']");
	if (!component) return;

	console.log(component);
	const background = component.querySelector("[data-target='background']");
	const content = component.querySelector("[data-target='content']");
	if (!background || !content) return;

	const hasChildren = content.children.length > 0;

	function magneticField(element) {
		if (!element) return;

		const config = {
			pushPerPx: 1,
			rotatePerPx: 0.5,
			maxPush: 20,
			maxSpin: 20,
			decay: 0.5,
			pushDuration: 0.25,
			pushEase: "power3.out",
			restoreDelay: 0.08,
			restoreDuration: 1,
			// One bounce, then rest. A longer period keeps the image wobbling.
			restoreEase: "elastic.out(1, 0.42)",
		};

		const clampPush = gsap.utils.clamp(-config.maxPush, config.maxPush);
		const clampSpin = gsap.utils.clamp(-config.maxSpin, config.maxSpin);

		const mm = gsap.matchMedia();

		// Absent under reduced motion: the image stays on its CSS position.
		mm.add(
			"(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
			() => {
				let prevX = 0;
				let prevY = 0;
				let offsetX = 0;
				let offsetY = 0;
				let offsetR = 0;
				let hasPrev = false;
				let hovering = false;
				let held = false;
				let box = null;

				const readBox = () => {
					const x = Number(gsap.getProperty(element, "x")) || 0;
					const y = Number(gsap.getProperty(element, "y")) || 0;
					const rect = element.getBoundingClientRect();

					box = {
						left: rect.left - x,
						top: rect.top - y,
						width: rect.width,
						height: rect.height,
					};
				};

				const inside = (clientX, clientY) => {
					if (!hovering || !box) readBox();

					return (
						clientX >= box.left &&
						clientX <= box.left + box.width &&
						clientY >= box.top &&
						clientY <= box.top + box.height
					);
				};

				const release = () => {
					if (!held) return;
					held = false;
					offsetX = 0;
					offsetY = 0;
					offsetR = 0;
					gsap.to(element, {
						x: 0,
						y: 0,
						rotation: 0,
						duration: config.restoreDuration,
						delay: config.restoreDelay,
						ease: config.restoreEase,
						overwrite: "auto",
						force3D: true,
					});
				};

				const applyForce = (deltaX, deltaY) => {
					const fromX = Number(gsap.getProperty(element, "x")) || 0;
					const fromY = Number(gsap.getProperty(element, "y")) || 0;
					const fromR = Number(gsap.getProperty(element, "rotation")) || 0;

					offsetX = clampPush(fromX * config.decay + deltaX * config.pushPerPx);
					offsetY = clampPush(fromY * config.decay + deltaY * config.pushPerPx);
					offsetR = clampSpin(
						fromR * config.decay + deltaX * config.rotatePerPx,
					);
					held = true;

					gsap.killTweensOf(element, "x,y,rotation");
					gsap.to(element, {
						x: offsetX,
						y: offsetY,
						rotation: offsetR,
						duration: config.pushDuration,
						ease: config.pushEase,
						overwrite: "auto",
						force3D: true,
						onComplete: release,
					});
				};

				const onMove = (event) => {
					if (!inside(event.clientX, event.clientY)) {
						if (hovering) {
							hovering = false;
							box = null;
						}
						prevX = event.clientX;
						prevY = event.clientY;
						hasPrev = true;
						return;
					}

					const deltaX = hasPrev ? event.clientX - prevX : 0;
					const deltaY = hasPrev ? event.clientY - prevY : 0;
					prevX = event.clientX;
					prevY = event.clientY;
					hasPrev = true;

					// One kick as the pointer crosses in. Later moves inside do not follow.
					if (hovering || (deltaX === 0 && deltaY === 0)) return;

					hovering = true;
					gsap.set(element, {
						force3D: true,
						transformOrigin: "50% 50%",
					});
					applyForce(deltaX, deltaY);
				};

				const onLeave = () => {
					hovering = false;
					hasPrev = false;
					box = null;
				};

				component.addEventListener("pointermove", onMove);
				component.addEventListener("pointerleave", onLeave);

				return () => {
					component.removeEventListener("pointermove", onMove);
					component.removeEventListener("pointerleave", onLeave);
					gsap.killTweensOf(element, "x,y,rotation");
					gsap.set(element, {
						clearProps: "x,y,rotation,transformOrigin",
					});
				};
			},
		);

	}

	function backgroundAnimation() {
		const animation = gsap.timeline();
		const children = gsap.utils.toArray("img", background);

		const bounds = background.getBoundingClientRect();
		const centerX = bounds.left + bounds.width / 2;
		const centerY = bounds.top + bounds.height / 2;

		// Offset from the image's resting center to the background center.
		const calculateCenterPosition = (element) => {
			const rect = element.getBoundingClientRect();
			return {
				x: centerX - (rect.left + rect.width / 2),
				y: centerY - (rect.top + rect.height / 2),
			};
		};

		const fromCenter = new Map(
			children.map((element) => [element, calculateCenterPosition(element)]),
		);

		animation.from(children, {
			x: (index, element) => fromCenter.get(element).x,
			y: (index, element) => fromCenter.get(element).y,
			scale: 0,
			rotation: (index) => (index % 2 === 0 ? -45 : 45),
			stagger: 0.05,
			duration: 1,
			ease: "power3.out",
		});

		return animation;
	}

	function contentAnimation() {
		const animation = gsap.timeline({
			id: "contentAnimation",
			delay: 0.25,
		});

		animation.from(content.children, {
			opacity: 0,
			y: 100,
			filter: "blur(10px)",
			duration: 0.75,
			ease: "power3.out",
			stagger: 0.05,
		});

		return animation;
	}

	function init() {
		if (hasChildren) {
			const children = gsap.utils.toArray("img", background);
			backgroundAnimation().then(children.forEach(magneticField));
		}

		contentAnimation();
	}

	init();
}

