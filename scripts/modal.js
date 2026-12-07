// component: data-component value in Webflow. master.js runs this file only when that attribute is on the page.
export const component = "modal";
// plugins: names from pluginSources in master.js. Core GSAP is loaded for you. A name with no URL there skips this animation.
export const plugins = [];

export function modal() {
	const components = document.querySelectorAll("[data-component='modal']");
	if (!components.length) return;

	const cleanups = [];

	components.forEach((component) => {
		component._cleanUpModal?.();

		const dialog = component.querySelector("[data-modal='dialog']");
		const opener = component.querySelector("[data-modal='open']");
		const closer = component.querySelector("[data-modal='close']");
		
		if (!dialog || !opener || !closer) return;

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

		opener.addEventListener("click", onOpen);
		closer.addEventListener("click", onClose);
		setOpen(false);

		const cleanup = () => {
			opener.removeEventListener("click", onOpen);
			closer.removeEventListener("click", onClose);
			setOpen(false);
			delete component._cleanUpModal;	
		};

		component._cleanUpModal = cleanup;
		cleanups.push(cleanup);
	});

	return () => {
		cleanups.forEach((cleanup) => {cleanup()});
	};
}
