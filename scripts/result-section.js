// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "results";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = ["ScrollTrigger"];

export function resultSection() {
	const root = document.querySelector("[data-component='results']");
	if (!root) return;

	const list = root.querySelector("[data-target='list']");
	const cards = gsap.utils.toArray("[data-target='list'] > *", root);

	if (!cards.length) return;

	gsap.registerPlugin(ScrollTrigger);

	const readNumber = (value, fallback) => {
		const parsed = parseFloat(value);
		return Number.isFinite(parsed) ? parsed : fallback;
	};

	const ROTATE_VALUE = readNumber(root.dataset.rotate, 10);
	const STACK_STEP = readNumber(root.dataset.stackStep, 10);
	const ENTER_DISTANCE = readNumber(root.dataset.enterDistance, 120);
	const SETTLE = readNumber(root.dataset.settle, 0.25);
	const STAGGER = readNumber(root.dataset.stagger, 0.5);

	const SCRUB =
		root.dataset.scrub == null || root.dataset.scrub === ""
			? true
			: readNumber(root.dataset.scrub, 1);
	const SCROLL_DURATION = readNumber(root.dataset.scrollDuration, 3);

	const rotate = (index) => (index % 2 === 0 ? -ROTATE_VALUE : ROTATE_VALUE);

	if (root._revertResults) root._revertResults();

	const mm = gsap.matchMedia();

	mm.add(
		"(prefers-reduced-motion: no-preference) and (min-width: 600px)",
		() => {
			gsap.killTweensOf(cards);

			gsap.set(list, {
				display: "grid",
				gridTemplateColumns: `1fr`,
				gridTemplateRows: `1fr`,
			});

			gsap.set(cards, {
				gridArea: "1/1",
				yPercent: (index) => index * STACK_STEP,
				rotate: (index) => -rotate(index) * SETTLE,
				force3D: true,
			});

			const timeline = gsap.timeline();

			timeline.addLabel("start").from(
				cards,
				{
					rotate: (index) => rotate(index),
					yPercent: (index) => (index === 0 ? 1 : index) * ENTER_DISTANCE,
					stagger: STAGGER,
					force3D: true,
				},
				"start",
			);

			ScrollTrigger.create({
				trigger: root,
				start: `center center`,
				end: () => `+=${window.innerHeight * SCROLL_DURATION}`,
				scrub: SCRUB,
				pin: true,
				pinSpacing: true,
				animation: timeline,
			});

			return () => {
				gsap.set(cards, { clearProps: "transform" });
			};
		},
	);

	root._revertResults = () => mm.revert();
}

