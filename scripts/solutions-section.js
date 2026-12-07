// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "solutions";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = ["ScrollTrigger","DrawSVGPlugin","CustomEase"];

/*
 * 3D card stack, modelled on brandappart.com/#services:
 * - the list pins in the middle of the viewport
 * - cards behind peek out below, smaller through depth (translateZ + perspective)
 * - on scroll the front card leaves upwards tilting back (rotateX)
 *   while the rest move forward one slot
 */
export function solutionsSection() {
	const root = document.querySelector("[data-component='solutions']");
	if (!root) return;

	if (root._revertSolutions) root._revertSolutions();

	const section = root.closest("section") || root;
	const path = root.querySelector("[data-target='path'] path");
	const list = root.querySelector("[data-target='list']");
	const cards = gsap.utils.toArray("[data-target='list'] > *", root);

	if (!list || cards.length < 2) return;

	const PERSPECTIVE = 288; // px, same as the reference
	const DEPTH = 30; // px of translateZ per slot
	const OFFSET_Y = 9.25; // yPercent per slot: how much each card peeks out below
	const EXIT_ROTATE = 15; // deg of rotateX while leaving
	const STEP = 1; // viewports of scroll per card
	const HOLD = 0.25; // pause on the last card before the pin releases

	const mm = gsap.matchMedia();

	mm.add("(prefers-reduced-motion: no-preference)", () => {
		const steps = cards.length - 1;

		gsap.set(list, {
			display: "grid",
			gridTemplateColumns: "1fr",
			gridTemplateRows: "1fr",
			perspective: PERSPECTIVE,
		});

		gsap.set(cards, {
			gridArea: "1/1",
			transformOrigin: "50% 50%",
			zIndex: (index, _card, all) => all.length - index,
			yPercent: (index) => index * OFFSET_Y,
			z: (index) => -index * DEPTH,
			rotateX: 0,
			force3D: true,
		});

		const timeline = gsap.timeline({
			id: "cardsScrubAnimation",
			defaults: { duration: 1, ease: "power2.inOut" },
			scrollTrigger: {
				trigger: list,
				start: "center center",
				end: () => `+=${window.innerHeight * (steps * STEP + HOLD)}`,
				pin: true,
				pinSpacing: true,
				scrub: 0.6,
				// no anticipatePin: with Lenis smoothing it pins ~50px early and the list jumps
				invalidateOnRefresh: true,
			},
		});

		for (let step = 0; step < steps; step += 1) {
			timeline.to(
				cards[step],
				{
					y: () => -window.innerHeight * 1.05,
					rotateX: EXIT_ROTATE,
				},
				step,
			);

			for (let index = step + 1; index < cards.length; index += 1) {
				const slot = index - step - 1;
				timeline.to(
					cards[index],
					{
						yPercent: slot * OFFSET_Y,
						z: -slot * DEPTH,
					},
					step,
				);
			}
		}

		timeline.to({}, { duration: HOLD });
	});

	if (path) {
		gsap.from(path, {
			drawSVG: 1,
			duration: 2,
			ease: CustomEase.create("solutionsPath", "M0,0 C0.65,0 0.35,1 1,1 "),
			scrollTrigger: {
				trigger: section,
				start: "top center",
				scrub: 1,
			},
		});
	}

	root._revertSolutions = () => mm.revert();
}
