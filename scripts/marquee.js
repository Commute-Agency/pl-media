// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "marquee";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = [];

export function marquee() {
	const roots = document.querySelectorAll("[data-component='marquee']");
	if (!roots.length) return;

	roots.forEach((root) => {
		if (root._revertMarquee) root._revertMarquee();

		const lists = gsap.utils.toArray("[data-target='list']", root);
		if (!lists.length) return;

		const readNumber = (value, fallback) => {
			const parsed = parseFloat(value);
			return Number.isFinite(parsed) ? parsed : fallback;
		};

		// Pixels per frame at 60fps. 0.35 is the reference rail's idle speed.
		const IDLE = readNumber(root.dataset.velocity, 0.35);
		// Share of the velocity gap closed on a 60fps frame.
		const LERP = gsap.utils.clamp(0.01, 1, readNumber(root.dataset.lerp, 0.12));
		const RESIZE_DEBOUNCE = readNumber(root.dataset.resizeDebounce, 150);
		// Reference adds abs(scroll velocity) * 0.5 * idle * 0.6.
		const SCROLL_INFLUENCE = 0.3;
		const SCROLL_DEADZONE = 0.5;

		const tracks = lists
			.map((list, index) => {
				const originals = [...list.children];
				if (!originals.length) return null;

				const direction = readNumber(
					list.dataset.direction,
					index % 2 === 0 ? 1 : -1,
				);
				const sign = direction < 0 ? -1 : 1;

				return {
					list,
					originals,
					clones: [],
					base: sign,
					setter: gsap.quickSetter(list, "x", "px"),
					x: 0,
					velocity: sign * IDLE,
					stride: 1,
					key: "",
				};
			})
			.filter(Boolean);

		if (!tracks.length) return;

		// Last scroll sign. The ticker keeps it after the scroll ends.
		let direction = readNumber(root.dataset.direction, 1);
		direction = direction < 0 ? -1 : 1;
		tracks.forEach((track) => {
			track.velocity = track.base * direction * IDLE;
		});

		let resizeTimer = 0;
		let playing = false;
		let lastScroll = window.scrollY || 0;

		const gapOf = (list) => {
			const gap = parseFloat(getComputedStyle(list).columnGap);
			return Number.isFinite(gap) ? gap : 0;
		};

		const clearClones = (track) => {
			track.clones.forEach((node) => {
				node.remove();
			});
			track.clones = [];
		};

		const measure = () => {
			const coverWidth = root.clientWidth || 1;

			tracks.forEach((track) => {
				track.setter(0);

				const first = track.originals[0].getBoundingClientRect();
				const last =
					track.originals[track.originals.length - 1].getBoundingClientRect();
				const stride = Math.max(last.right - first.left + gapOf(track.list), 1);
				const copies = Math.max(1, Math.ceil(coverWidth / stride));
				const key = `${Math.round(coverWidth)}|${Math.round(stride)}|${copies}`;

				if (key === track.key) {
					track.setter(track.x);
					return;
				}

				const progress = track.key
					? gsap.utils.wrap(0, 1, -track.x / track.stride)
					: track.base > 0
						? 1
						: 0;

				clearClones(track);

				const fragment = document.createDocumentFragment();

				for (let copy = 0; copy < copies; copy++) {
					track.originals.forEach((item) => {
						const clone = item.cloneNode(true);
						clone.setAttribute("aria-hidden", "true");
						clone.inert = true;
						track.clones.push(clone);
						fragment.appendChild(clone);
					});
				}

				track.list.appendChild(fragment);
				track.stride = stride;
				track.key = key;
				track.x = -progress * stride;
				track.setter(track.x);
			});
		};

		const readScroll = () => {
			const lenis = window.lenis;

			if (lenis && typeof lenis.velocity === "number") {
				lastScroll =
					typeof lenis.animatedScroll === "number"
						? lenis.animatedScroll
						: window.scrollY || 0;
				return {
					delta: lenis.velocity,
					direction: lenis.direction || 0,
				};
			}

			const y = window.scrollY || 0;
			const delta = y - lastScroll;
			lastScroll = y;
			return { delta, direction: Math.sign(delta) };
		};

		const tick = () => {
			const frame = gsap.ticker.deltaRatio(60) || 1;
			const { delta, direction: scrollDirection } = readScroll();
			const scrollDir = Math.sign(scrollDirection || delta);
			if (scrollDir) direction = scrollDir;

			if (document.hidden || !playing) return;

			const perFrame = gsap.utils.clamp(-80, 80, delta / frame);
			const scrolling = Math.abs(perFrame) > SCROLL_DEADZONE;
			const boost = scrolling ? Math.abs(perFrame) * SCROLL_INFLUENCE : 0;
			const mix = 1 - (1 - LERP) ** frame;

			tracks.forEach((track) => {
				const target = track.base * direction * IDLE * (1 + boost);
				track.velocity += (target - track.velocity) * mix;
				track.x = gsap.utils.wrap(
					-track.stride,
					0,
					track.x + track.velocity * frame,
				);
				track.setter(track.x);
			});
		};

		const onResize = () => {
			window.clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(measure, RESIZE_DEBOUNCE);
		};

		let pendingImages = [];
		const resizeObserver =
			typeof ResizeObserver === "undefined"
				? null
				: new ResizeObserver(onResize);
		const visibility = new IntersectionObserver((entries) => {
			playing = entries.some((entry) => entry.isIntersecting);
		});

		const release = () => {
			window.clearTimeout(resizeTimer);
			window.removeEventListener("resize", onResize);
			resizeObserver?.disconnect();
			visibility.disconnect();
			gsap.ticker.remove(tick);
			pendingImages.forEach((img) => {
				img.removeEventListener("load", onResize);
			});
			pendingImages = [];
			tracks.forEach((track) => {
				clearClones(track);
				track.key = "";
				track.x = 0;
				gsap.set(track.list, { clearProps: "transform" });
			});
		};

		const mm = gsap.matchMedia();

		mm.add("(prefers-reduced-motion: no-preference)", () => {
			const rect = root.getBoundingClientRect();
			playing = rect.bottom > 0 && rect.top < window.innerHeight;

			tracks.forEach((track) => {
				track.originals.forEach((item) => {
					item.querySelectorAll("img").forEach((img) => {
						if (img.complete) return;
						img.addEventListener("load", onResize);
						pendingImages.push(img);
					});
				});
			});

			measure();
			visibility.observe(root);
			resizeObserver?.observe(root);
			tracks.forEach((track) => {
				track.originals.forEach((item) => {resizeObserver?.observe(item)});
			});
			window.addEventListener("resize", onResize);
			gsap.ticker.add(tick);

			return release;
		});

		root._revertMarquee = () => {
			mm.revert();
		};
	});
}

