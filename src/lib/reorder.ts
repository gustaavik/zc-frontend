import type { Attachment } from 'svelte/attachments';

/** A copy of the list with the item at `from` moved to place `to`. */
export function reorder<T>(list: T[], from: number, to: number): T[] {
	const out = [...list];
	out.splice(to, 0, ...out.splice(from, 1));
	return out;
}

let dragged: { node: HTMLElement; i: number } | undefined;

/** Lets the list item at place i be dragged to another place in the same list; `move` is called on the way there.
 * The browser starts the drag: at once with a mouse, after a hold on a touch screen. Give it keyed items and undraggable images. */
export function sortable(i: number, move: (from: number, to: number) => void): Attachment<HTMLElement> {
	return (node) => {
		node.draggable = true;
		node.style.cursor = 'grab';
		node.style.setProperty('-webkit-touch-callout', 'none');
		const listeners = new AbortController();
		const { signal } = listeners;
		const here = () => dragged && dragged.node.parentElement === node.parentElement;
		node.addEventListener(
			'dragstart',
			(e) => {
				dragged = { node, i };
				if (!e.dataTransfer) return;
				e.dataTransfer.effectAllowed = 'move';
				e.dataTransfer.setData('text/plain', ''); // Firefox drags nothing without data
			},
			{ signal }
		);
		node.addEventListener(
			'dragover',
			(e) => {
				if (!dragged || !here()) return;
				e.preventDefault();
				// An item still sliding to its new place passes under the pointer: moving on it would swap them back
				if (dragged.node === node || node.getAnimations().length) return;
				move(dragged.i, i);
				dragged.i = i;
			},
			{ signal }
		);
		node.addEventListener('drop', (e) => here() && e.preventDefault(), { signal });
		node.addEventListener('dragend', () => (dragged = undefined), { signal });
		return () => listeners.abort();
	};
}
