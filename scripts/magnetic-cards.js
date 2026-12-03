// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "magnetic-cards";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = ["InertiaPlugin"];

export function magneticCards() {
	const root = document.querySelector("[data-component='magnetic-cards']");
	if (!root) return;
	if (root._revertMagnetic) root._revertMagnetic();

	const element = root;
	const cards = gsap.utils.toArray("[data-target='item']", element);
	if (!cards.length) return;

	if (!InertiaPlugin) gsap.registerPlugin(InertiaPlugin);

	const VELOCITY_SCALE = 30;
	const ROTATION_SCALE = 0.85;
	const MAX_VELOCITY = 1500;
	const MAX_SPIN = 70;
	const MAX_PUSH = 100;
	const FALLOFF_RATIO = 10;
	const PUSH_DURATION = 0.35;
	const RESET_DURATION = 0.5;

	const restRotation = (index) => (index % 2 === 0 ? -5 : 5);
	const clampVelocity = gsap.utils.clamp(-MAX_VELOCITY, MAX_VELOCITY);
	const clampSpin = gsap.utils.clamp(-MAX_SPIN, MAX_SPIN);

	const setCards = () => {
		gsap.killTweensOf(cards);
		cards.forEach((card, index) => {
			gsap.set(card, {
				x: 0,
				y: 0,
				rotation: restRotation(index),
				zIndex: index,
				filter: "grayscale(0)",
			});
		});
	};

	const restBox = (card) => {
		const x = Number(gsap.getProperty(card, "x")) || 0;
		const y = Number(gsap.getProperty(card, "y")) || 0;
		const rect = card.getBoundingClientRect();

		return {
			left: rect.left - x,
			top: rect.top - y,
			width: rect.width,
			height: rect.height,
			cx: rect.left + rect.width / 2 - x,
			cy: rect.top + rect.height / 2 - y,
		};
	};

	const cardAt = (clientX, clientY) => {
		let hit = null;

		cards.forEach((card) => {
			const box = restBox(card);
			const inside =
				clientX >= box.left &&
				clientX <= box.left + box.width &&
				clientY >= box.top &&
				clientY <= box.top + box.height;

			if (inside) hit = card;
		});

		return hit;
	};

	const clearCardProps = () => {
		gsap.killTweensOf(cards);
		gsap.set(cards, { clearProps: "x,y,rotation,zIndex,filter" });
	};

	const resetCards = () => {
		cards.forEach((card, index) => {
			gsap.killTweensOf(card, "x,y,rotation,filter");
			gsap.set(card, { zIndex: index });
			gsap.to(card, {
				x: 0,
				y: 0,
				rotation: restRotation(index),
				filter: "grayscale(0)",
				duration: RESET_DURATION,
				ease: "power3.out",
				overwrite: "auto",
			});
		});
	};

	const mm = gsap.matchMedia();

	mm.add("(max-width: 767px)", () => {
		clearCardProps();
	});

	mm.add("(min-width: 768px)", () => {
		setCards();
	});

	mm.add(
		"(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (min-width: 768px)",
		() => {
			let prevX = 0;
			let prevY = 0;
			let deltaX = 0;
			let deltaY = 0;
			let hasPrev = false;
			let active = null;

			const throwCard = (card) => {
				const index = cards.indexOf(card);

				gsap.killTweensOf(card, "x,y,rotation");
				gsap.to(card, {
					inertia: {
						x: { velocity: clampVelocity(deltaX * VELOCITY_SCALE), end: 0 },
						y: { velocity: clampVelocity(deltaY * VELOCITY_SCALE), end: 0 },
						rotation: {
							velocity: clampSpin(deltaX * ROTATION_SCALE),
							end: restRotation(index),
						},
					},
					overwrite: "auto",
				});
			};

			const pushSiblings = (hovered) => {
				const boxes = cards.map(restBox);
				const origin = boxes[cards.indexOf(hovered)];
				const falloff = FALLOFF_RATIO * Math.max(origin.width, origin.height);

				cards.forEach((card, index) => {
					if (card === hovered) return;

					const box = boxes[index];
					const dx = box.cx - origin.cx;
					const dy = box.cy - origin.cy;
					const dist = Math.hypot(dx, dy) || 1;
					const strength = gsap.utils.clamp(0, 1, 1 - dist / falloff);
					const push = strength * MAX_PUSH;

					gsap.killTweensOf(card, "x,y,rotation");
					gsap.to(card, {
						x: (dx / dist) * push,
						y: (dy / dist) * push,
						rotation: restRotation(index),
						duration: PUSH_DURATION,
						ease: "power3.out",
						overwrite: "auto",
					});
				});
			};

			const raiseCard = (hovered) => {
				cards.forEach((card, index) => {
					gsap.set(card, { zIndex: card === hovered ? cards.length : index });
				});
			};

			const desaturateSiblings = (hovered) => {
				cards.forEach((card) => {
					gsap.killTweensOf(card, "filter");
					gsap.to(card, {
						filter:
							card === hovered
								? "grayscale(0) blur(0px)"
								: "grayscale(0.65) blur(2px)",
						duration: PUSH_DURATION,
						ease: "power3.out",
						overwrite: "auto",
					});
				});
			};

			const onEnter = (event) => {
				prevX = event.clientX;
				prevY = event.clientY;
				deltaX = 0;
				deltaY = 0;
				hasPrev = true;
			};

			const onMove = (event) => {
				if (!hasPrev) {
					prevX = event.clientX;
					prevY = event.clientY;
					hasPrev = true;
					return;
				}

				deltaX = event.clientX - prevX;
				deltaY = event.clientY - prevY;
				prevX = event.clientX;
				prevY = event.clientY;

				const hit = cardAt(event.clientX, event.clientY);
				if (!hit || hit === active) return;

				active = hit;
				raiseCard(hit);
				throwCard(hit);
				pushSiblings(hit);
				desaturateSiblings(hit);
			};

			const onLeave = () => {
				active = null;
				hasPrev = false;
				resetCards();
			};

			element.addEventListener("pointerenter", onEnter);
			element.addEventListener("pointermove", onMove);
			element.addEventListener("pointerleave", onLeave);

			return () => {
				element.removeEventListener("pointerenter", onEnter);
				element.removeEventListener("pointermove", onMove);
				element.removeEventListener("pointerleave", onLeave);
				gsap.killTweensOf(cards);
				if (window.matchMedia("(max-width: 767px)").matches) clearCardProps();
				else setCards();
			};
		},
	);

	root._revertMagnetic = () => {
		mm.revert();
		gsap.killTweensOf(cards);
		resetCards();
	};
}

