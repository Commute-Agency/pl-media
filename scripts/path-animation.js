export function pathAnimation() {
	const components = document.querySelectorAll("[data-component='path']");
	if (!components.length) return;

	function pathMotion(component) {
		const trigger = component.closest("section");
		const path = gsap.utils.toArray("path", component);

		const cofig = {
			scrub:
				typeof component.dataset.scrub === "boolean"
					? component.dataset.scrub
					: 2,
			playOnReverse:
				typeof component.dataset.playOnReverse === "boolean"
					? component.dataset.playOnReverse
					: true,
		};

		const animation = gsap.timeline({
			id: "pathMotion",
			scrollTrigger: {
				trigger,
				start: "top center",
				// markers: true,
				scrub: cofig.scrub,
				toggleActions: cofig.playOnReverse
					? "play pause resume reverse"
					: "play pause resume",
			},
		});

		animation.from(path, {
			drawSVG: 1,
			duration: 2,
			ease: CustomEase.create("custom", "M0,0 C0.65,0 0.35,1 1,1 "),
		});

		return animation;
	}

	function initPathMotion() {
		components.forEach((component) => {
			setTimeout(() => {
				pathMotion(component);
			}, 100);
		});
	}

	function init() {
		initPathMotion();
	}

	init();
}

window.Webflow ||= [];
window.Webflow.push(() => {
	pathAnimation();
});
