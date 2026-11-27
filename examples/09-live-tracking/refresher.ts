/**
 * Runs a task now and then repeatedly (arch §5). The next run is scheduled only after the
 * previous one finishes, so slow networks never cause overlapping requests. Nothing is scheduled while
 * the browser tab is hidden; on return, the task runs at once if it's due.
 */
export class Refresher {
    private timer: ReturnType<typeof setTimeout> | undefined;
    private controller: AbortController | undefined;
    private running = false;
    private scheduling = false;
    private stopped = false;
    private lastRun = 0;

    /**
     * @param task Gets a signal that aborts when the refresher stops. It should handle its own errors;
     * a rejection is only logged.
     * @param interval Milliseconds between the end of one run and the start of the next.
     */
    constructor(
        private readonly task: (signal: AbortSignal) => Promise<void>,
        private readonly interval: number,
    ) {}

    /** Runs the task now and keeps refreshing until `stopScheduling()` or `stop()`. */
    start(): void {
        if (this.stopped || this.scheduling) {
            return;
        }
        this.scheduling = true;
        document.addEventListener('visibilitychange', this.onVisibilityChange);
        this.runNow();
    }

    /** Runs the task now, unless it's running already, e.g. for Retry. */
    runNow(): void {
        if (this.stopped || this.running) {
            return;
        }
        clearTimeout(this.timer);
        this.timer = undefined;
        void this.run();
    }

    /** Stops scheduling further runs; a run in progress completes. */
    stopScheduling(): void {
        this.scheduling = false;
        clearTimeout(this.timer);
        this.timer = undefined;
        document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }

    /** Stops for good and aborts a run in progress. */
    stop(): void {
        this.stopScheduling();
        this.stopped = true;
        this.controller?.abort();
    }

    private async run(): Promise<void> {
        this.running = true;
        this.controller = new AbortController();
        try {
            await this.task(this.controller.signal);
        } catch (err) {
            console.warn('Refresh failed', err);
        } finally {
            this.running = false;
            this.lastRun = Date.now();
        }
        this.schedule(this.interval);
    }

    private schedule(delay: number): void {
        if (this.scheduling && !this.stopped && !document.hidden) {
            this.timer = setTimeout(() => this.runNow(), delay);
        }
    }

    private readonly onVisibilityChange = (): void => {
        clearTimeout(this.timer);
        this.timer = undefined;
        if (document.hidden || this.running) {
            return;
        }
        const due = this.lastRun + this.interval - Date.now();
        if (due <= 0) {
            this.runNow();
        } else {
            this.schedule(due);
        }
    };
}
