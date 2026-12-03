// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "solutions";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = ["ScrollTrigger","DrawSVGPlugin","CustomEase"];

export function solutionsSection() {
	const root = document.querySelector("[data-component='solutions']");

	if (!root) return;

	const section = root.closest("section") || root;
	const path = root.querySelector("[data-target='path'] path");
	const list = root.querySelector("[data-target='list']");
	const cards = gsap.utils.toArray("[data-target='list'] > *", root);

	const CARDS_OFFSET = 0.05;
	const SCROLL_DURATION = 1;

	if (!cards.length) return;

	if (!ScrollTrigger || !DrawSVGPlugin || CustomEase) {
		gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, CustomEase);
	}

	const placeStackCards = () => {
		gsap.set(list, {
			display: "grid",
			gridTemplateColumns: "1fr",
			gridTemplateRows: "1fr",
		});

		gsap.set(cards, {
			gridArea: "1/1",
			transformOrigin: "50% 0%",
			zIndex: (index, _card, all) => all.length - index,
			scale: (index) => 1 - index * CARDS_OFFSET,
			yPercent: (index) => -index * CARDS_OFFSET * 100,
			force3D: true,
		});
	};

	const cardsEnterAnimation = () => {
		const animation = gsap.timeline({
			id: "cardsEnterAnimation",
			scrollTrigger: {
				trigger: section,
				start: "top center",
				end: "bottom center",
				toggleActions: "play pause resume reverse",
			},
		});

		animation.from(cards, {
			yPercent: 100,
			stagger: 0.09,
			ease: CustomEase.create("custom", "M0,0 C0.68,-0.6 0.32,1.6 1,1 "),
			duration: 1,
		});
		return animation;
	};

	const cardsScrubAnimation = () => {
		const steps = Math.max(cards.length - 1, 0);
		const animation = gsap.timeline({
			id: "cardsScrubAnimation",
			defaults: {
				duration: 1,
				ease: "none",
				force3D: true,
				delay: (index) => (index === 0 ? 0.1 : 1),
			},
			scrollTrigger: {
				trigger: list,
				start: "center center",
				end: () => `+=${window.innerHeight * cards.length * SCROLL_DURATION}`,
				pin: true,
				pinSpacing: true,
				scrub: 0.5,
				toggleActions: "play pause resume reverse",
			},
		});

		for (let step = 0; step < steps; step += 1) {
			animation.to(
				cards[step],
				{
					yPercent: -120,
					rotateX: 10,
				},
				step,
			);

			for (let index = step + 1; index < cards.length; index += 1) {
				const slot = index - step - 1;
				animation.to(
					cards[index],
					{
						yPercent: -slot * CARDS_OFFSET * 100,
						scale: 1 - slot * CARDS_OFFSET,
					},
					step,
				);
			}
		}

		return animation;
	};

	const pathMotion = () => {
		const animation = gsap.timeline({
			id: "pathMotion",
			scrollTrigger: {
				trigger: section,
				start: "top center",
				scrub: 1,
				toggleActions: "play pause resume reverse",
			},
		});

		animation.from(path, {
			drawSVG: 1,
			duration: 2,
			ease: CustomEase.create("custom", "M0,0 C0.65,0 0.35,1 1,1 "),
		});

		return animation;
	};

	function init() {
		placeStackCards();
		// cardsEnterAnimation();
		cardsScrubAnimation();
		pathMotion();
	}

	init();
}

