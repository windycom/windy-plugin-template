/**
 * Svelte action moving the element to `<body>`, so overlays aren't clipped or transformed by
 * Windy's plugin container. The element still gets its component's scoped styles.
 */
export function portal(node: HTMLElement): { destroy: () => void } {
    document.body.appendChild(node);
    return {
        destroy: () => node.remove(),
    };
}
