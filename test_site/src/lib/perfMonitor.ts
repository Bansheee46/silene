export type FpsStats = {
  frames: number;
  duration: number;
  avg: number;
  min: number;
  max: number;
  p50: number;
  p95: number;
  p99: number;
  spread: number;
  jitter: number;
  stddev: number;
  dropped: number;
  longFrames: number;
  histogram: number[];
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  bestMs: number;
  worstMs: number;
  sub16: number;
  mid16to33: number;
  mid33to50: number;
  over50: number;
};

let deltas: number[] = [];
let running = false;
let last = 0;
let frame = 0;
let longTasks = 0;
let longTaskMs = 0;
let layoutShifts = 0;
let observers: PerformanceObserver[] = [];
let pointerEvents = 0;
let keyEvents = 0;
let scrollEvents = 0;
let lastInteractionAt = 0;
let heapBaseline = 0;
const interactionCleanup: Array<() => void> = [];

function loop(now: number) {
  const dt = now - last;
  last = now;
  if (dt > 0 && dt < 1000) {
    deltas.push(dt);
    if (deltas.length > 2400) deltas.shift();
  }
  frame = requestAnimationFrame(loop);
}

export function startPerfMonitor() {
  if (running) return;
  running = true;
  last = performance.now();
  frame = requestAnimationFrame(loop);

  const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  heapBaseline = mem?.usedJSHeapSize ?? 0;

  const onPointer = () => { pointerEvents++; lastInteractionAt = performance.now(); };
  const onKey = () => { keyEvents++; lastInteractionAt = performance.now(); };
  const onScroll = () => { scrollEvents++; lastInteractionAt = performance.now(); };
  window.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });
  interactionCleanup.push(() => {
    window.removeEventListener('pointerdown', onPointer);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', onScroll);
  });

  if ('PerformanceObserver' in window) {
    try {
      const longTaskObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          longTasks++;
          longTaskMs += entry.duration;
        });
      });
      longTaskObserver.observe({ type: 'longtask', buffered: true });
      observers.push(longTaskObserver);
    } catch { /* unsupported */ }
    try {
      const shiftObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (!(entry as PerformanceEntry & { hadRecentInput?: boolean }).hadRecentInput) layoutShifts++;
        });
      });
      shiftObserver.observe({ type: 'layout-shift', buffered: true });
      observers.push(shiftObserver);
    } catch { /* unsupported */ }
  }
}

export function stopPerfMonitor() {
  cancelAnimationFrame(frame);
  observers.forEach((observer) => observer.disconnect());
  observers = [];
  interactionCleanup.forEach((fn) => fn());
  interactionCleanup.length = 0;
  running = false;
}

export function resetPerfSamples() {
  deltas = [];
  longTasks = 0;
  longTaskMs = 0;
  layoutShifts = 0;
  pointerEvents = 0;
  keyEvents = 0;
  scrollEvents = 0;
  lastInteractionAt = 0;
  const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  heapBaseline = mem?.usedJSHeapSize ?? 0;
}

export function getAnomalyCounters() {
  return { longTasks, longTaskMs, layoutShifts };
}

export function getInteractionCounters() {
  return {
    pointerEvents,
    keyEvents,
    scrollEvents,
    lastInteractionAt,
    heapBaseline,
  };
}

export function getFpsStats(): FpsStats {
  const empty: FpsStats = {
    frames: 0, duration: 0, avg: 0, min: 0, max: 0, p50: 0, p95: 0, p99: 0,
    spread: 0, jitter: 0, stddev: 0, dropped: 0, longFrames: 0,
    histogram: [0, 0, 0, 0, 0, 0],
    p50Ms: 0, p95Ms: 0, p99Ms: 0, bestMs: 0, worstMs: 0,
    sub16: 0, mid16to33: 0, mid33to50: 0, over50: 0,
  };
  if (!deltas.length) return empty;

  const sorted = [...deltas].sort((a, b) => a - b);
  const fps = deltas.map((d) => 1000 / d);
  const sortedFps = [...fps].sort((a, b) => a - b);
  const avg = fps.reduce((sum, value) => sum + value, 0) / fps.length;
  const variance = fps.reduce((sum, value) => sum + (value - avg) ** 2, 0) / fps.length;
  const quantile = (q: number) => sortedFps[Math.min(sortedFps.length - 1, Math.floor(sortedFps.length * q))];
  const jitter = sorted.reduce((sum, value, i) => sum + Math.abs(value - (sorted[i - 1] ?? value)), 0) / sorted.length;

  const histogram = [0, 0, 0, 0, 0, 0];
  fps.forEach((value) => {
    if (value < 20) histogram[0]++;
    else if (value < 30) histogram[1]++;
    else if (value < 40) histogram[2]++;
    else if (value < 50) histogram[3]++;
    else if (value < 60) histogram[4]++;
    else histogram[5]++;
  });

  return {
    frames: fps.length,
    duration: deltas.reduce((sum, value) => sum + value, 0),
    avg,
    min: sortedFps[0],
    max: sortedFps[sortedFps.length - 1],
    p50: quantile(0.5),
    p95: quantile(0.95),
    p99: quantile(0.99),
    spread: sortedFps[sortedFps.length - 1] - sortedFps[0],
    jitter,
    stddev: Math.sqrt(variance),
    dropped: deltas.filter((d) => d > 33.3).length,
    longFrames: deltas.filter((d) => d > 50).length,
    histogram,
    p50Ms: sorted[Math.floor(sorted.length * 0.5)],
    p95Ms: sorted[Math.floor(sorted.length * 0.95)],
    p99Ms: sorted[Math.floor(sorted.length * 0.99)],
    bestMs: sorted[0],
    worstMs: sorted[sorted.length - 1],
    sub16: deltas.filter((d) => d <= 16.7).length,
    mid16to33: deltas.filter((d) => d > 16.7 && d <= 33.3).length,
    mid33to50: deltas.filter((d) => d > 33.3 && d <= 50).length,
    over50: deltas.filter((d) => d > 50).length,
  };
}
