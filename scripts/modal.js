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
		const opener = component.querySelector("[data-modal='open']") || component;
        const closer = component.querySelector("[data-modal='close']");
        const videoIframe = dialog.querySelector('iframe') || null;

        let isOpen = false

		
		if (!dialog || !opener ) return;

		const setOpen = (state) => {
            isOpen = state;
			component.dataset.modalState = state ? "open" : "closed";
		};

		const onOpen = (event) => {
			event.preventDefault();
			setOpen(true);
			dialog.showModal();
            videoIframe?.contentWindow.postMessage('{"method":"play"}', '*');
		};

		const onClose = (event) => {
            if(!isOpen) return
			event.stopPropagation();
            const {target} = event;
            const isCloseArea = target === dialog || closer?.contains(target);


            if(isCloseArea) {
                setOpen(false);
                dialog.close();
                videoIframe?.contentWindow.postMessage('{"method":"pause"}', '*');
            }
		};

		opener?.addEventListener("click", onOpen);
        closer?.addEventListener("click", onClose);
        window.addEventListener("click", onClose, {capture: true});


		const cleanup = () => {
			opener.removeEventListener("click", onOpen);
			window.removeEventListener("click", onClose, {capture: true});
			closer?.removeEventListener("click", onClose);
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
