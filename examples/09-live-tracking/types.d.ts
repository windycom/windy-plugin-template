/** `src/event-config/map-features.kml` as a string, or null when the file doesn't exist. */
declare module 'virtual:map-features' {
    const kml: string | null;
    export default kml;
}

/** `src/event-config/course.gpx` as a string, or null when the file doesn't exist. */
declare module 'virtual:course' {
    const gpx: string | null;
    export default gpx;
}

/** File contents as a string (Vite, used in tests). */
declare module '*?raw' {
    const content: string;
    export default content;
}
