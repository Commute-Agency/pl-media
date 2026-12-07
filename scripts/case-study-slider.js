export function caseStudySlider() {
	const component = document.querySelector("[data-component='case-slider']");
	if (!component) return;

	if (component._revertCaseSlider) component._revertCaseSlider();

	const wrapper = component.querySelector("[data-target='wrapper']");
	const list = component.querySelector("[data-target='list']");
	const items = gsap.utils.toArray("[data-target='item']", list || component);
	const pagination = component.querySelector("[data-target='pagination']");

	if (!list || !items.length) return;

	if (!Draggable || !InertiaPlugin) {
		gsap.registerPlugin(Draggable, InertiaPlugin);
	}

	const readNumber = (value, fallback) => {
		const parsed = parseFloat(value);
		return Number.isFinite(parsed) ? parsed : fallback;
	};

	// data-stack, data-stack-limit, data-scale, data-threshold, data-duration, data-ease
	const STACK = readNumber(component.dataset.stack, 36);
	const STACK_LIMIT = Math.max(1, readNumber(component.dataset.stackLimit, 4));
	const BEHIND_SCALE = readNumber(component.dataset.scale, 0.94);
	const THRESHOLD = readNumber(component.dataset.threshold, 0.2);
	const DURATION = readNumber(component.dataset.duration, 0.7);
	const EASE = component.dataset.ease || "power3.out";
	const RESIZE_DEBOUNCE = readNumber(component.dataset.resizeDebounce, 150);
	const ACTIVE_CLASS = "is-active";

	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;

	const proxy = document.createElement("div");
	let buttons = [];
	let drag = null;
	let observer = null;
	let resizeTimer = 0;
	let commitTimer = null;
	let cardWidth = 1;
	let activeIndex = 0;
	let settledX = 0;
	let progress = 0;
	let safeX = 0;
	let columnGap = 0;

	const readColumnGap = () => {
		const raw = parseFloat(getComputedStyle(list).columnGap);
		columnGap = Number.isFinite(raw) ? raw : 0;
	};

	const pose = (index, amount) => {
		const width = cardWidth || 1;
		const slot = index - amount;
		const stepsBehind = Math.max(0, -slot);
		const incoming = slot > 0 && slot < 1;
		let x = safeX - Math.min(stepsBehind, STACK_LIMIT) * STACK;

		if (slot > 0) x = safeX + slot * (width + columnGap);

		return {
			x,
			y: 0,
			rotation: 0,
			scale: BEHIND_SCALE ** stepsBehind,
			filter: `brightness(${gsap.utils.clamp(0, 1, 1 - stepsBehind / 30)}) blur(${gsap.utils.clamp(0, 2.5, stepsBehind * 2)}px)`,
			zIndex: Math.round(
				incoming || slot === 1 ? items.length + 5 : items.length + slot,
			),
			transformOrigin: "left center",
			force3D: true,
			pointerEvents: Math.abs(slot) < 0.5 ? "auto" : "none",
		};
	};

	const layout = (amount) => {
		const span = Math.max(1, items.length - 1);
		progress = gsap.utils.clamp(0, 100, (amount / span) * 100);
		component.dataset.progress = String(Math.round(progress * 10) / 10);
		items.forEach((item, index) => {
			gsap.set(item, pose(index, amount));
		});
	};

	const boundsFor = () => {
		const width = cardWidth || 1;
		const last = -(items.length - 1) * width;

		return {
			minX: Math.max(last, settledX - width),
			maxX: Math.min(0, settledX + width),
		};
	};

	const snapX = (endValue) => {
		const width = cardWidth || 1;
		const { minX, maxX } = boundsFor();
		const projected = gsap.utils.clamp(minX, maxX, endValue);
		const delta = projected - settledX;
		const limit = width * THRESHOLD;
		let target = settledX;

		if (delta <= -limit) target = settledX - width;
		else if (delta >= limit) target = settledX + width;

		return gsap.utils.clamp(minX, maxX, target);
	};

	const updatePagination = () => {
		buttons.forEach((button, index) => {
			const isActive = index === activeIndex;
			button.classList.toggle(ACTIVE_CLASS, isActive);
			button.setAttribute("aria-pressed", isActive ? "true" : "false");
			if (isActive) button.setAttribute("aria-current", "true");
			else button.removeAttribute("aria-current");
		});

		items.forEach((item, index) => {
			const isActive = index === activeIndex;
			item.classList.toggle(ACTIVE_CLASS, isActive);
			item.setAttribute("aria-hidden", isActive ? "false" : "true");
			item.style.pointerEvents = isActive ? "auto" : "none";
		});
	};

	const commit = (x) => {
		const width = cardWidth || 1;
		const index = gsap.utils.clamp(0, items.length - 1, Math.round(-x / width));

		activeIndex = index;
		settledX = -index * width;

		if (
			Math.abs((Number(gsap.getProperty(proxy, "x")) || 0) - settledX) > 0.5
		) {
			gsap.set(proxy, { x: settledX });
			drag?.update();
		}

		layout(index);
		updatePagination();
		drag?.applyBounds(boundsFor());
	};

	const queueCommit = () => {
		commitTimer?.kill();
		commitTimer = gsap.delayedCall(0.03, () => {
			if (drag?.isThrowing) return;
			commit(Number(gsap.getProperty(proxy, "x")) || 0);
		});
	};

	const moveToSlide = (index) => {
		const width = cardWidth || 1;
		const next = gsap.utils.clamp(0, items.length - 1, index);
		const target = -next * width;
		const current = Number(gsap.getProperty(proxy, "x")) || 0;

		if (next === activeIndex && Math.abs(current - target) < 1) return;

		commitTimer?.kill();
		drag?.tween?.kill();
		gsap.killTweensOf(proxy);
		gsap.to(proxy, {
			x: target,
			duration: reduceMotion ? 0 : DURATION,
			ease: EASE,
			overwrite: true,
			onUpdate: () =>
				layout(-(Number(gsap.getProperty(proxy, "x")) || 0) / width),
			onComplete: () => {
				gsap.set(proxy, { x: target });
				drag?.update();
				commit(target);
			},
		});
	};

	const setPagination = () => {
		if (!pagination) return;

		const template =
			pagination._template || pagination.firstElementChild?.cloneNode(true);
		if (!template) return;

		pagination._template = template;
		buttons = items.map((item, index) => {
			const button = template.cloneNode(true);
			const label = button.children[0];
			const title = item.dataset.companyName || `Slide ${index + 1}`;

			if (label) label.textContent = title;
			button.onclick = null;
			button.setAttribute("role", "button");
			button.setAttribute("tabindex", "0");
			button.setAttribute("aria-label", `Go to slide ${index + 1}`);
			if (button.tagName === "BUTTON" && !button.getAttribute("type")) {
				button.setAttribute("type", "button");
			}
			button.addEventListener("click", () => moveToSlide(index));
			button.addEventListener("keydown", (event) => {
				if (event.key !== "Enter" && event.key !== " ") return;
				event.preventDefault();
				moveToSlide(index);
			});
			return button;
		});

		pagination.innerHTML = "";
		buttons.forEach((button) => {
			pagination.appendChild(button);
		});
		updatePagination();
	};

	const placeCards = () => {
		gsap.set(items, {
			gridColumn: "1 / -1",
			gridRow: "1",
			position: "relative",
			justifySelf: "stretch",
			alignSelf: "stretch",
			minWidth: 0,
			transformOrigin: "left center",
			force3D: true,
		});
	};

	const measureSafeArea = () => {
		const sample = items[0];
		const previousX = Number(gsap.getProperty(sample, "x")) || 0;
		const previousScale = Number(gsap.getProperty(sample, "scale")) || 1;
		gsap.set(sample, { x: 0, scale: 1 });
		const card = sample.getBoundingClientRect();
		const area = (wrapper || list).getBoundingClientRect();
		safeX = area.left + area.width / 2 - (card.left + card.width / 2);
		gsap.set(sample, { x: previousX, scale: previousScale });
	};

	const measure = () => {
		readColumnGap();
		cardWidth = items[0].offsetWidth || list.clientWidth || 1;
		measureSafeArea();
		settledX = -activeIndex * cardWidth;
		gsap.set(proxy, { x: settledX });
		drag?.update();
		drag?.applyBounds(boundsFor());
		layout(activeIndex);
	};

	const onKeyDown = (event) => {
		if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
		const tag = document.activeElement?.tagName;
		if (tag === "INPUT" || tag === "TEXTAREA") return;
		event.preventDefault();
		moveToSlide(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
	};

	const bindDrag = () => {
		list.style.touchAction = "pan-y";
		drag = Draggable.create(proxy, {
			type: "x",
			trigger: list,
			bounds: boundsFor(),
			inertia: !reduceMotion,
			snap: { x: snapX },
			edgeResistance: 0.8,
			overshootTolerance: 0,
			minDuration: 0.25,
			maxDuration: DURATION,
			dragClickables: false,
			zIndexBoost: false,
			cursor: "grab",
			activeCursor: "grabbing",
			allowNativeTouchScrolling: true,
			onPress() {
				commitTimer?.kill();
				this.tween?.kill();
				gsap.killTweensOf(proxy);
				this.update();
				const width = cardWidth || 1;
				const index = gsap.utils.clamp(
					0,
					items.length - 1,
					Math.round(-this.x / width),
				);
				activeIndex = index;
				settledX = -index * width;
				this.applyBounds(boundsFor());
				list.style.touchAction = "pan-y";
			},
			onDrag() {
				layout(-this.x / (cardWidth || 1));
			},
			onDragEnd() {
				layout(-this.x / (cardWidth || 1));
				if (reduceMotion) {
					const x = snapX(this.x);
					gsap.set(proxy, { x });
					this.update();
					layout(-x / (cardWidth || 1));
					commit(x);
					return;
				}
				queueCommit();
			},
			onThrowUpdate() {
				layout(-this.x / (cardWidth || 1));
			},
			onThrowComplete() {
				commitTimer?.kill();
				commit(this.x);
			},
		})[0];
	};

	const bindResize = () => {
		observer = new ResizeObserver(() => {
			window.clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(measure, RESIZE_DEBOUNCE);
		});
		observer.observe(list);
		if (wrapper) observer.observe(wrapper);
		observer.observe(items[0]);
	};

	function init() {
		placeCards();
		measure();
		setPagination();
		bindDrag();
		bindResize();
		component.addEventListener("keydown", onKeyDown);
	}

	init();

	const slider = {
		get progress() {
			return progress;
		},
	};
	component.caseSlider = slider;

	component._revertCaseSlider = () => {
		window.clearTimeout(resizeTimer);
		commitTimer?.kill();
		drag?.kill();
		observer?.disconnect();
		component.removeEventListener("keydown", onKeyDown);
		gsap.killTweensOf(proxy);
		gsap.killTweensOf(items);
		delete component.caseSlider;
		delete component.dataset.progress;
	};

	return slider;
}
