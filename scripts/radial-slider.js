// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "radial-slider";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = ["Draggable","InertiaPlugin"];

export function radialSlider() {
	const component = document.querySelector("[data-component='radial-slider']");
	if (!component) return;

	if (component._revertRadial) component._revertRadial();

	const sources = gsap.utils.toArray("[data-target='item']", component);
	if (sources.length < 2) return;

	if (!Draggable || !InertiaPlugin) {
		gsap.registerPlugin(Draggable, InertiaPlugin);
	}

	const readNumber = (value, fallback) => {
		const parsed = parseFloat(value);
		return Number.isFinite(parsed) ? parsed : fallback;
	};

	const config = {
		visible: Math.max(2, readNumber(component.dataset.visible, 6)),
		radius: readNumber(component.dataset.radius, 1),
		stagger: readNumber(component.dataset.stagger, 1),
		start: readNumber(component.dataset.start, -90),
		autoplay: readNumber(component.dataset.autoplay, 0),
		drag: readNumber(component.dataset.drag, 0.35),
		resizeDebounce: readNumber(component.dataset.resizeDebounce, 150),
	};

	const properties = [
		{
			property: "rotateZ",
			input: [-2, 0, 2],
			output: [-50, 0, 50],
			factor: 1.25,
		},
		{
			property: "scale",
			input: [-1, 0, 1],
			output: [0.95, 1, 0.95],
			factor: 0.95,
		},
		{
			property: "rotateY",
			input: [-1, 0, 1],
			output: [-25, 0, 25],
			factor: -2,
		},
		{
			property: "opacity",
			input: [-1, 0, 1],
			output: [0.95, 1, 0.95],
			factor: 0.2,
		},
	];

	const gsapProperty = {
		rotateZ: "rotation",
		rotateY: "rotationY",
	};

	const DEG = Math.PI / 180;
	const PX_PER_DEG = 3;
	const copies = Math.max(1, Math.ceil((config.visible * 2) / sources.length));
	const clones = [];
	const cards = [];

	for (let copy = 0; copy < copies; copy += 1) {
		sources.forEach((card) => {
			if (copy === 0) {
				cards.push(card);
				return;
			}
			const node = card.cloneNode(true);
			node.inert = true;
			node.setAttribute("aria-hidden", "true");
			node.dataset.clone = "true";
			component.appendChild(node);
			clones.push(node);
			cards.push(node);
		});
	}

	const step = 360 / cards.length;
	const stepPx = (step * PX_PER_DEG) / config.drag;
	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;
	const proxy = document.createElement("div");
	let radius = 0;
	let drag = null;
	let observer = null;
	let activeIndex = -1;
	let resizeTimer = 0;

	const offsetOf = () =>
		((Number(gsap.getProperty(proxy, "x")) || 0) / PX_PER_DEG) * config.drag;

	const fromTop = (degrees) => {
		const wrapped = (((degrees + 90) % 360) + 360) % 360;
		return wrapped > 180 ? wrapped - 360 : wrapped;
	};

	const blend = (input, output, value) => {
		const amount = gsap.utils.clamp(input[0], input[2], value);
		const index = amount <= input[1] ? 0 : 1;
		const span = input[index + 1] - input[index] || 1;
		return gsap.utils.interpolate(
			output[index],
			output[index + 1],
			(amount - input[index]) / span,
		);
	};

	const pose = (index, degrees) => {
		const lane = index % 2 === 0 ? config.stagger : -config.stagger;
		const delta = fromTop(degrees);
		const orbit = radius + lane;
		const place = delta / step;
		const vars = {
			x: Math.cos(degrees * DEG) * orbit,
			y: orbit * (1 + Math.sin(degrees * DEG)),
			zIndex: Math.round(1000 - Math.abs(delta)),
			force3D: true,
			transformPerspective: 1200,
		};

		properties.forEach(({ property, input, output, factor = 1 }) => {
			vars[gsapProperty[property] || property] = blend(
				input,
				output,
				place * factor,
			);
		});

		return vars;
	};

	const layout = () => {
		const offset = offsetOf();
		let nearest = 0;
		let nearestDistance = Infinity;

		cards.forEach((card, index) => {
			const degrees = index * step + offset;
			const delta = fromTop(degrees);

			gsap.set(card, pose(index, degrees));

			if (Math.abs(delta) < nearestDistance) {
				nearestDistance = Math.abs(delta);
				nearest = index;
			}
		});

		if (nearest === activeIndex) return;
		activeIndex = nearest;
		cards.forEach((card, index) => {
			card.setAttribute("aria-current", index === nearest ? "true" : "false");
		});
	};

	const measure = () => {
		const width =
			component.clientWidth || component.parentElement?.clientWidth || 1;
		const cardHeight = sources[0].offsetHeight || 1;
		const edge = (Math.min(config.visible, cards.length) / 2) * step * DEG;
		const arc = (width / 2) * config.radius * (1 - Math.cos(edge)) + cardHeight;
		const cap = parseFloat(getComputedStyle(component).maxHeight);

		radius = (width / 2) * config.radius;
		gsap.set(component, {
			height: Number.isFinite(cap) ? Math.min(arc, cap) : arc,
		});
		layout();
	};

	const tick = () => {
		if (document.hidden || drag?.isPressed || drag?.isThrowing) return;
		const x = Number(gsap.getProperty(proxy, "x")) || 0;
		gsap.set(proxy, {
			x:
				x +
				((config.autoplay * PX_PER_DEG) / config.drag) *
					(gsap.ticker.deltaRatio(60) / 60),
		});
		layout();
	};

	const centerPx = (config.start * PX_PER_DEG) / config.drag;
	const snapX = (endValue) =>
		centerPx + Math.round((endValue - centerPx) / stepPx) * stepPx;

	gsap.set(component, { clearProps: "width", position: "relative" });
	gsap.set(cards, {
		position: "absolute",
		left: "50%",
		top: 0,
		xPercent: -50,
		yPercent: 0,
	});
	gsap.set(proxy, { x: centerPx });
	measure();

	drag = Draggable.create(proxy, {
		type: "x",
		trigger: component,
		inertia: !reduceMotion,
		cursor: "grab",
		activeCursor: "grabbing",
		zIndexBoost: false,
		allowNativeTouchScrolling: true,
		snap: { x: snapX },
		onPress() {
			component.style.touchAction = "pan-y";
		},
		onDrag: layout,
		onDragEnd: layout,
		onThrowUpdate: layout,
		onThrowComplete: layout,
	})[0];
	component.style.touchAction = "pan-y";

	if (!reduceMotion && config.autoplay !== 0) gsap.ticker.add(tick);

	observer = new ResizeObserver(() => {
		window.clearTimeout(resizeTimer);
		resizeTimer = window.setTimeout(measure, config.resizeDebounce);
	});
	observer.observe(component);

	component._revertRadial = () => {
		window.clearTimeout(resizeTimer);
		drag?.kill();
		gsap.ticker.remove(tick);
		observer?.disconnect();
		clones.forEach((node) => {
			node.remove();
			return;
		});
	};
}

