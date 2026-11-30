/**
 * Svelte action keeping the keys pressed in a form field from Windy's keyboard shortcuts. Those
 * listen on the whole page and take the key: F opens Windy's search, space plays the animation,
 * + and - zoom and the left and right arrows move the timeline. Escape still reaches Windy.
 */
export function noShortcuts(node: HTMLElement): { destroy: () => void } {
    const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape') {
            event.stopPropagation();
        }
    };
    node.addEventListener('keydown', onKeyDown);
    return {
        destroy: () => node.removeEventListener('keydown', onKeyDown),
    };
}
