interface Sample {
  t: number; // epoch ms
  v: number;
}

/**
 * Per-metric rolling-window rate. Call {@link record} on each sample tick;
 * {@link rate} returns the smoothed units/sec over the retained window, or null
 * when there isn't enough movement to report an honest rate.
 */
export class RateSampler {
  private readonly windows = new Map<string, Sample[]>();
  private readonly maxSamples: number;
  private readonly minSpanMs: number;

  constructor(maxSamples = 6, minSpanMs = 1500) {
    this.maxSamples = maxSamples;
    this.minSpanMs = minSpanMs;
  }

  record(key: string, value: number, now: number = Date.now()): void {
    const w = this.windows.get(key) ?? [];
    const last = w[w.length - 1];
    if (last && now - last.t < this.minSpanMs) return; // throttle
    w.push({ t: now, v: value });
    while (w.length > this.maxSamples) w.shift();
    this.windows.set(key, w);
  }

  /** Smoothed units/sec across the window, or null if indeterminate. */
  rate(key: string): null | number {
    const w = this.windows.get(key);
    if (!w || w.length < 2) return null;
    const first = w[0];
    const last = w[w.length - 1];
    const spanS = (last.t - first.t) / 1000;
    if (spanS <= 0) return null;
    const delta = last.v - first.v;
    if (delta <= 0) return null;
    return delta / spanS;
  }

  /** Drop a metric's window (e.g. when a build finishes). */
  reset(key: string): void {
    this.windows.delete(key);
  }
}
