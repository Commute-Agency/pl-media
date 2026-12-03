// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "logo-slider";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = ["ScrollTrigger","Draggable","InertiaPlugin","MotionPathPlugin"];

export function logoSlider() {
	const root = document.querySelector("[data-component='logo-slider']");
	if (!root) return;

	const pathEl = root.querySelector("[data-target='path']");
	const path =
		pathEl?.tagName === "path" ? pathEl : pathEl?.querySelector("path");
	const slides = gsap.utils.toArray("[data-target='item']", root);

	if (!path || !slides.length) return;

	if (root._revertLogoSlider) root._revertLogoSlider();

	const readNumber = (value, fallback) => {
		const parsed = parseFloat(value);
		return Number.isFinite(parsed) ? parsed : fallback;
	};

	const LOOP_DURATION = readNumber(root.dataset.loopDuration, 28);
	const IDLE_TIME_SCALE = readNumber(root.dataset.idleTimeScale, 1);
	const SCROLL_DEADZONE = readNumber(root.dataset.scrollDeadzone, 80);
	const MAX_SCROLL_SCALE = readNumber(root.dataset.maxScrollScale, 6);
	const RESIZE_DEBOUNCE = readNumber(root.dataset.resizeDebounce, 150);
	const GAP = { mobile: 16, tablet: 28, desktop: 48 };
	const SCROLL_VELOCITY_STEP = 120;
	const SCROLL_BOOST_MIN = 2.6;
	const SCROLL_COAST_MS = 140;
	const SAMPLE_STEP = Math.max(readNumber(root.dataset.sampleStep, 4), 1);

	if (!MotionPathPlugin || !Draggable || !InertiaPlugin || !ScrollTrigger) {
		gsap.registerPlugin(
			MotionPathPlugin,
			Draggable,
			InertiaPlugin,
			ScrollTrigger,
		);
	}

	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;
	const offset = { value: 0 };
	const pixelsPerLoop = () => root.offsetWidth || window.innerWidth;
	const metrics = {
		pathLen: 1,
		totalSpan: 1,
		centers: [],
		sizes: [],
		points: [],
		deltas: [],
		tangent: null,
	};
	let loop;
	let resizeTimer = 0;
	let measuredKey = "";

	const writers = slides.map((slide) => ({
		x: gsap.quickSetter(slide, "x", "px"),
		y: gsap.quickSetter(slide, "y", "px"),
	}));

	gsap.set(slides, { clearProps: "scale", transformOrigin: "50% 50%" });

	const pathLengthPx = () => {
		const svg = path.ownerSVGElement;
		const view = svg?.viewBox?.baseVal;
		const rect = (svg || path).getBoundingClientRect();
		if (!view?.width || !rect.width) return path.getTotalLength();
		return path.getTotalLength() * (rect.width / view.width);
	};

	const gapFor = (width) => {
		if (width < 480) return GAP.mobile;
		if (width < 992) return GAP.tablet;
		return GAP.desktop;
	};

	const px = (value) =>
		typeof value === "number" ? value : parseFloat(value) || 0;

	const bubbleSize = (slide) =>
		Math.max(slide.offsetWidth, slide.offsetHeight) || 1;

	const motionAt = (slide, progress) => {
		gsap.set(slide, {
			autoAlpha: 1,
			transformOrigin: "50% 50%",
			motionPath: {
				path,
				align: path,
				alignOrigin: [0.5, 0.5],
				autoRotate: false,
				start: progress,
				end: progress,
			},
		});
	};

	const readPoint = (slide) => ({
		x: px(gsap.getProperty(slide, "x")),
		y: px(gsap.getProperty(slide, "y")),
	});

	const pointAt = (progress) => {
		const { points, tangent } = metrics;
		const last = points.length - 1;

		if (progress >= 0 && progress <= 1 && last > 0) {
			const scaled = progress * last;
			const index = Math.min(last - 1, Math.floor(scaled));
			const mix = scaled - index;
			const from = points[index];
			const to = points[index + 1];
			return {
				x: from.x + (to.x - from.x) * mix,
				y: from.y + (to.y - from.y) * mix,
			};
		}

		const pastEnd = progress > 1;
		const extra = pastEnd ? progress - 1 : progress;
		return {
			x: pastEnd
				? tangent.x1 + tangent.dx1 * extra
				: tangent.x0 + tangent.dx0 * extra,
			y: pastEnd
				? tangent.y1 + tangent.dy1 * extra
				: tangent.y0 + tangent.dy0 * extra,
		};
	};

	const place = () => {
		if (
			!metrics.centers.length ||
			metrics.points.length < 2 ||
			!metrics.tangent
		)
			return;

		const { pathLen, totalSpan, centers, sizes, deltas } = metrics;
		const scroll = gsap.utils.wrap(0, 1, offset.value) * totalSpan;

		slides.forEach((slide, i) => {
			const width = sizes[i] || 1;
			const fromEnd = gsap.utils.wrap(
				-width,
				totalSpan - width,
				centers[i] + scroll,
			);
			const viewX = pathLen - fromEnd;
			const onStage = viewX > -width / 2 && viewX < pathLen + width / 2;

			if (!onStage) {
				if (slide._logoOnPath !== false) {
					gsap.set(slide, { autoAlpha: 0 });
					slide._logoOnPath = false;
				}
				return;
			}

			if (slide._logoOnPath !== true) {
				gsap.set(slide, { autoAlpha: 1 });
				slide._logoOnPath = true;
			}

			const point = pointAt(viewX / pathLen);
			const delta = deltas[i] || { x: 0, y: 0 };
			writers[i].x(point.x + delta.x);
			writers[i].y(point.y + delta.y);
		});
	};

	const measure = () => {
		const sliderWidth = root.offsetWidth || window.innerWidth;
		const gap = gapFor(sliderWidth);
		const sizes = slides.map(bubbleSize);
		const pathLen = Math.max(pathLengthPx(), 1);
		const key = `${sliderWidth}|${gap}|${pathLen.toFixed(1)}|${SAMPLE_STEP}|${sizes.join(",")}`;
		if (key === measuredKey) return;
		measuredKey = key;

		const centers = [];
		let cursor = 0;

		sizes.forEach((size) => {
			centers.push(cursor + size / 2);
			cursor += size + gap;
		});

		metrics.sizes = sizes;
		metrics.centers = centers;
		metrics.totalSpan = Math.max(cursor, 1);
		metrics.pathLen = pathLen;

		const segments = Math.max(1, Math.ceil(pathLen / SAMPLE_STEP));
		const points = [];
		const probe = slides[0];

		for (let i = 0; i <= segments; i++) {
			motionAt(probe, i / segments);
			points.push(readPoint(probe));
		}

		const origin = points[0];
		const end = points[segments];
		const span = 1 / segments;
		metrics.points = points;
		metrics.deltas = slides.map((slide) => {
			if (slide === probe) return { x: 0, y: 0 };
			motionAt(slide, 0);
			const point = readPoint(slide);
			return { x: point.x - origin.x, y: point.y - origin.y };
		});
		metrics.tangent = {
			x0: origin.x,
			y0: origin.y,
			x1: end.x,
			y1: end.y,
			dx0: (points[1].x - origin.x) / span,
			dy0: (points[1].y - origin.y) / span,
			dx1: (end.x - points[segments - 1].x) / span,
			dy1: (end.y - points[segments - 1].y) / span,
		};

		if (loop) {
			const next = LOOP_DURATION * (metrics.totalSpan / metrics.pathLen);
			const progress = loop.progress();
			loop.duration(next);
			loop.progress(progress);
		}

		place();
	};

	const onResize = () => {
		window.clearTimeout(resizeTimer);
		resizeTimer = window.setTimeout(measure, RESIZE_DEBOUNCE);
	};

	const pendingImages = [];
	slides.forEach((slide) => {
		slide.querySelectorAll("img").forEach((img) => {
			if (img.complete) return;
			img.addEventListener("load", onResize);
			pendingImages.push(img);
		});
	});

	const resizeObserver =
		typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
	resizeObserver?.observe(root);
	slides.forEach((slide) => {
		resizeObserver?.observe(slide);
		return;
	});
	if (path.ownerSVGElement) resizeObserver?.observe(path.ownerSVGElement);

	window.addEventListener("resize", onResize);
	measure();

	// Duration scales with the strip so speed stays one path length per loop.
	loop = gsap.to(offset, {
		value: 1,
		duration: LOOP_DURATION * (metrics.totalSpan / metrics.pathLen),
		ease: "none",
		repeat: -1,
		paused: reduceMotion,
		onUpdate: place,
	});

	const drive = { target: IDLE_TIME_SCALE, velocity: 0 };
	let lastScrollDriveAt = 0;
	let dragOrigin = { offset: 0, x: 0 };
	const dragProxy = document.createElement("div");

	const applyDrag = (x) => {
		offset.value = dragOrigin.offset + (dragOrigin.x - x) / pixelsPerLoop();
		place();
	};

	const resumeLoop = () => {
		const wrapped = gsap.utils.wrap(0, 1, offset.value);
		offset.value = wrapped;
		loop.progress(wrapped);
		place();
		if (!reduceMotion) loop.play();
	};

	const [drag] = Draggable.create(dragProxy, {
		type: "x",
		trigger: root,
		inertia: !reduceMotion,
		cursor: "grab",
		activeCursor: "grabbing",
		allowNativeTouchScrolling: false,
		onPress() {
			loop.pause();
			drive.target = IDLE_TIME_SCALE;
			drive.velocity = 0;
			loop.timeScale(IDLE_TIME_SCALE);
			dragOrigin = { offset: offset.value, x: this.x };
		},
		onDrag() {
			applyDrag(this.x);
		},
		onDragEnd() {
			if (!this.isThrowing) resumeLoop();
		},
		onThrowUpdate() {
			applyDrag(this.x);
		},
		onThrowComplete: resumeLoop,
	});

	const followScrollDrive = () => {
		if (reduceMotion || drag.isPressed || drag.isThrowing) return;

		if (
			drive.target !== IDLE_TIME_SCALE &&
			performance.now() - lastScrollDriveAt > SCROLL_COAST_MS
		) {
			drive.target = IDLE_TIME_SCALE;
		}

		const current = loop.timeScale();
		const target = drive.target;
		if (drive.velocity === 0 && current === target) return;

		const isAccelerating =
			Math.abs(target) > IDLE_TIME_SCALE &&
			(current === 0 || Math.sign(target) === Math.sign(current)) &&
			Math.abs(target) > Math.abs(current) + 0.04;
		const stiffness = isAccelerating ? 0.18 : 0.028;
		const damping = isAccelerating ? 0.62 : 0.86;

		drive.velocity =
			(drive.velocity + (target - current) * stiffness) * damping;
		const next = current + drive.velocity;

		if (Math.abs(target - next) < 0.02 && Math.abs(drive.velocity) < 0.02) {
			loop.timeScale(target);
			drive.velocity = 0;
			return;
		}

		loop.timeScale(next);
	};

	gsap.ticker.add(followScrollDrive);

	const scrollDriver = ScrollTrigger.create({
		trigger: root,
		start: "top bottom",
		end: "bottom top",
		onToggle(self) {
			if (reduceMotion || drag.isPressed || drag.isThrowing) return;
			if (self.isActive) {
				loop.play();
				return;
			}
			drive.target = IDLE_TIME_SCALE;
			drive.velocity = 0;
			loop.timeScale(IDLE_TIME_SCALE);
			loop.pause();
		},
		onUpdate(self) {
			if (reduceMotion || drag.isPressed || drag.isThrowing) return;

			lastScrollDriveAt = performance.now();
			const velocity = self.getVelocity();
			const speed = Math.abs(velocity);

			if (speed < SCROLL_DEADZONE) {
				drive.target = IDLE_TIME_SCALE;
				return;
			}

			const direction = velocity > 0 ? 1 : -1;
			const magnitude = gsap.utils.clamp(
				SCROLL_BOOST_MIN,
				MAX_SCROLL_SCALE,
				speed / SCROLL_VELOCITY_STEP,
			);
			drive.target = direction * magnitude;
		},
	});

	root._revertLogoSlider = () => {
		window.clearTimeout(resizeTimer);
		window.removeEventListener("resize", onResize);
		resizeObserver?.disconnect();
		pendingImages.forEach((img) => {
			img.removeEventListener("load", onResize);
			return;
		});
		gsap.ticker.remove(followScrollDrive);
		loop.kill();
		drag.kill();
		scrollDriver.kill();
		slides.forEach((slide) => {
			slide._logoOnPath = undefined;
		});
		gsap.set(slides, { clearProps: "opacity,visibility,x,y,scale" });
	};
}

