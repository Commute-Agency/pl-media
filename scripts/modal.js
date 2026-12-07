// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "modal";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = [];

export function modal() {
	const components = document.querySelectorAll("[data-component='modal']");
	if (!components.length) return () => {};

	const cleanups = [];

	components.forEach((component) => {
		component._revertModal?.();

		const dialog = component.querySelector("[data-modal='dialog']");
		const openers = [
			...(component.matches("[data-modal='open']") ? [component] : []),
			...component.querySelectorAll("[data-modal='open']"),
		];
		const closers = component.querySelectorAll("[data-modal='close']");
		if (!dialog || !openers.length) return;

		const setOpen = (isOpen) => {
			component.dataset.modalState = isOpen ? "open" : "closed";
		};

		const onOpen = (event) => {
			event.preventDefault();
			setOpen(true);
			dialog.showModal();
		};

		const onClose = (event) => {
			event.preventDefault();
			setOpen(false);
			dialog.close();
		};

		openers.forEach((button) => {button.addEventListener("click", onOpen)});
		closers.forEach((button) => {button.addEventListener("click", onClose)});
		setOpen(false);

		const cleanup = () => {
			openers.forEach((button) => {button.removeEventListener("click", onOpen)});
			closers.forEach((button) => {button.removeEventListener("click", onClose)});
			setOpen(false);
			delete component._revertModal;	
		};

		component._revertModal = cleanup;
		cleanups.push(cleanup);
	});

	return () => {
		cleanups.forEach((cleanup) => {cleanup()});
	};
}
