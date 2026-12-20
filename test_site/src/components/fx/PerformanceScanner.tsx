import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from '../../lib/gsap';
import { collectDeviceInfo } from '../../lib/deviceInfo';
import { getAnomalyCounters, getFpsStats, getInteractionCounters, resetPerfSamples, type FpsStats } from '../../lib/perfMonitor';
import { pick, rand } from '../../lib/utils';

type Phase = 'idle' | 'scanning' | 'results';
type Section = { title: string; rows: Array<[string, string]> };
type Report = {
  timestamp: string;
  grade: string;
  verdict: string;
  stats: FpsStats;
  histogram: number[];
  sections: Section[];
};

const SCAN_LINES = [
  'PROBING RENDER PIPELINE',
  'SAMPLING FRAME INTERVALS',
  'READING GPU DEBUG EXTENSIONS',
  'ENUMERATING HEAP SEGMENTS',
  'TRACING RESOURCE TRANSFERS',
  'MEASURING INPUT LATENCY',
  'AUDITING COMPOSITOR LAYERS',
  'COLLECTING LONG TASKS',
  'SCANNING LAYOUT SHIFTS',
  'INTERROGATING NETWORK STACK',
  'INDEXING DOM TOPOLOGY',
  'CALIBRATING CHAOS SATURATION',
];

function fmtBytes(bytes: number) {
  if (bytes > 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes > 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes > 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

async function buildReport(): Promise<Report> {
  const stats = getFpsStats();
  const anomalies = getAnomalyCounters();
  const interaction = getInteractionCounters();
  const device = await collectDeviceInfo();

  const memoryPerf = performance as Performance & {
    memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number };
  };
  const mem = memoryPerf.memory;
  const usedHeap = mem?.usedJSHeapSize ?? 0;
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const transfer = resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
  const decoded = resources.reduce((sum, entry) => sum + (entry.decodedBodySize || 0), 0);
  const durations = resources.map((entry) => entry.duration).sort((a, b) => a - b);
  const avgResource = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  const medianResource = durations[Math.floor(durations.length / 2)] ?? 0;
  const slowest = resources.reduce<PerformanceResourceTiming | null>((best, entry) => (!best || entry.duration > best.duration ? entry : best), null);
  const fastest = resources.reduce<PerformanceResourceTiming | null>((best, entry) => (!best || entry.duration < best.duration ? entry : best), null);
  const largest = resources.reduce<PerformanceResourceTiming | null>((best, entry) => (!best || (entry.transferSize || 0) > (best.transferSize || 0) ? entry : best), null);
  const cached = resources.filter((entry) => entry.transferSize === 0).length;
  const httpsCount = resources.filter((entry) => entry.name.startsWith('https:')).length;
  const httpCount = resources.filter((entry) => entry.name.startsWith('http:')).length;
  const origins = new Set<string>();
  resources.forEach((entry) => {
    try { origins.add(new URL(entry.name).origin); } catch { /* data/blob URI */ }
  });
  const byType = resources.reduce<Record<string, number>>((acc, entry) => {
    const key = entry.initiatorType || 'other';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const paints = performance.getEntriesByType('paint') as PerformanceEntry[];
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const firstPaint = paints.find((p) => p.name === 'first-paint');
  const fcp = paints.find((p) => p.name === 'first-contentful-paint');

  let styleRules = 0;
  for (const sheet of Array.from(document.styleSheets)) {
    try { styleRules += sheet.cssRules.length; } catch { /* cross-origin sheet */ }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let textNodes = 0;
  while (walker.nextNode()) textNodes++;
  let maxDepth = 0;
  const walkDepth = (element: Element, depth: number) => {
    maxDepth = Math.max(maxDepth, depth);
    for (const child of Array.from(element.children)) walkDepth(child, depth + 1);
  };
  walkDepth(document.body, 0);
  const canvasPixels = Array.from(document.querySelectorAll('canvas')).reduce((sum, canvas) => sum + canvas.width * canvas.height, 0);
  const css = getComputedStyle(document.documentElement);
  const scrollPercent = document.documentElement.scrollHeight > window.innerHeight
    ? Math.round((window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100) : 0;

  const sections: Section[] = [
    { title: 'DEVICE / HARDWARE', rows: Object.entries(device) },
    {
      title: 'FRAME TELEMETRY',
      rows: [
        ['SAMPLED FRAMES', String(stats.frames)],
        ['SAMPLE WINDOW', `${(stats.duration / 1000).toFixed(2)} s`],
        ['AVERAGE FPS', stats.avg.toFixed(1)],
        ['MINIMUM FPS', stats.min.toFixed(1)],
        ['MAXIMUM FPS', stats.max.toFixed(1)],
        ['FPS SPREAD (Δ)', stats.spread.toFixed(1)],
        ['FPS RANGE RATIO', stats.min ? (stats.max / stats.min).toFixed(2) : 'n/a'],
        ['MEDIAN FPS (P50)', stats.p50.toFixed(1)],
        ['P95 FPS', stats.p95.toFixed(1)],
        ['P99 FPS', stats.p99.toFixed(1)],
        ['STD DEVIATION', stats.stddev.toFixed(2)],
        ['SMOOTHNESS INDEX', (stats.avg / (stats.stddev + 1)).toFixed(2)],
        ['FRAME JITTER', `${stats.jitter.toFixed(2)} ms`],
        ['AVG FRAME TIME', stats.frames ? `${(stats.duration / stats.frames).toFixed(2)} ms` : 'n/a'],
        ['BEST FRAME', `${stats.bestMs.toFixed(2)} ms`],
        ['WORST FRAME', `${stats.worstMs.toFixed(2)} ms`],
        ['P50 FRAME TIME', `${stats.p50Ms.toFixed(2)} ms`],
        ['P95 FRAME TIME', `${stats.p95Ms.toFixed(2)} ms`],
        ['P99 FRAME TIME', `${stats.p99Ms.toFixed(2)} ms`],
        ['SUB-16.7MS FRAMES', String(stats.sub16)],
        ['16.7–33.3MS FRAMES', String(stats.mid16to33)],
        ['33.3–50MS FRAMES', String(stats.mid33to50)],
        ['OVER-50MS FRAMES', String(stats.over50)],
        ['DROPPED FRAMES (>33ms)', String(stats.dropped)],
        ['LONG FRAMES (>50ms)', String(stats.longFrames)],
        ['DROP RATE', stats.frames ? `${((stats.dropped / stats.frames) * 100).toFixed(1)}%` : 'n/a'],
        ['BUDGET OVERRUN RATE', stats.frames ? `${((stats.mid16to33 + stats.mid33to50 + stats.over50) / stats.frames * 100).toFixed(1)}%` : 'n/a'],
        ['FRAME CONSISTENCY', stats.frames ? `${((1 - stats.dropped / stats.frames) * 100).toFixed(1)}%` : 'n/a'],
        ['STABILITY SCORE', `${Math.max(0, 100 - stats.stddev * 6).toFixed(0)} / 100`],
      ],
    },
    {
      title: 'MEMORY / HEAP',
      rows: [
        ['JS HEAP USED', mem ? fmtBytes(usedHeap) : 'n/a'],
        ['JS HEAP TOTAL', mem ? fmtBytes(mem.totalJSHeapSize) : 'n/a'],
        ['JS HEAP LIMIT', mem ? fmtBytes(mem.jsHeapSizeLimit) : 'n/a'],
        ['JS HEAP FREE', mem ? fmtBytes(mem.jsHeapSizeLimit - usedHeap) : 'n/a'],
        ['HEAP UTILIZATION', mem ? `${((usedHeap / mem.jsHeapSizeLimit) * 100).toFixed(1)}%` : 'n/a'],
        ['HEAP GROWTH', mem ? fmtBytes(Math.max(0, usedHeap - interaction.heapBaseline)) : 'n/a'],
        ['HEAP BASELINE', interaction.heapBaseline ? fmtBytes(interaction.heapBaseline) : 'n/a'],
        ['MEMORY API', mem ? 'AVAILABLE' : 'UNAVAILABLE'],
        ['PERFORMANCE ENTRIES', String(performance.getEntries().length)],
        ['RESOURCE ENTRIES', String(resources.length)],
      ],
    },
    {
      title: 'NETWORK / RESOURCES',
      rows: [
        ['RESOURCE COUNT', String(resources.length)],
        ['TRANSFERRED', fmtBytes(transfer)],
        ['DECODED SIZE', fmtBytes(decoded)],
        ['AVG RESOURCE TIME', `${avgResource.toFixed(1)} ms`],
        ['MEDIAN RESOURCE TIME', `${medianResource.toFixed(1)} ms`],
        ['SLOWEST RESOURCE', slowest ? `${slowest.duration.toFixed(1)} ms · ${slowest.name.split('/').pop()?.slice(0, 40)}` : 'n/a'],
        ['FASTEST RESOURCE', fastest ? `${fastest.duration.toFixed(1)} ms · ${fastest.name.split('/').pop()?.slice(0, 40)}` : 'n/a'],
        ['LARGEST RESOURCE', largest ? `${fmtBytes(largest.transferSize || 0)} · ${largest.name.split('/').pop()?.slice(0, 40)}` : 'n/a'],
        ['AVG TRANSFER SIZE', resources.length ? fmtBytes(Math.round(transfer / resources.length)) : 'n/a'],
        ['CACHED / 0-BYTE', String(cached)],
        ['HTTPS RESOURCES', String(httpsCount)],
        ['HTTP RESOURCES', String(httpCount)],
        ['UNIQUE ORIGINS', String(origins.size)],
        ['INITIATOR MIX', Object.entries(byType).map(([k, v]) => `${k}:${v}`).join(' ') || 'n/a'],
      ],
    },
    {
      title: 'TIMINGS / LOAD',
      rows: [
        ['TIME TO FIRST PAINT', firstPaint ? `${firstPaint.startTime.toFixed(1)} ms` : 'n/a'],
        ['FIRST CONTENTFUL PAINT', fcp ? `${fcp.startTime.toFixed(1)} ms` : 'n/a'],
        ['DNS LOOKUP', nav ? `${(nav.domainLookupEnd - nav.domainLookupStart).toFixed(1)} ms` : 'n/a'],
        ['TCP CONNECT', nav ? `${(nav.connectEnd - nav.connectStart).toFixed(1)} ms` : 'n/a'],
        ['TLS / SECURE CONNECT', nav ? `${(nav.secureConnectionStart ? nav.connectEnd - nav.secureConnectionStart : 0).toFixed(1)} ms` : 'n/a'],
        ['SERVER RESPONSE', nav ? `${(nav.responseStart - nav.requestStart).toFixed(1)} ms` : 'n/a'],
        ['RESPONSE DOWNLOAD', nav ? `${(nav.responseEnd - nav.responseStart).toFixed(1)} ms` : 'n/a'],
        ['DOM BUILD TIME', nav ? `${(nav.domInteractive - nav.responseEnd).toFixed(1)} ms` : 'n/a'],
        ['DOM INTERACTIVE', nav ? `${nav.domInteractive.toFixed(1)} ms` : 'n/a'],
        ['DOM CONTENT LOADED', nav ? `${nav.domContentLoadedEventEnd.toFixed(1)} ms` : 'n/a'],
        ['LOAD COMPLETE', nav ? `${nav.loadEventEnd.toFixed(1)} ms` : 'n/a'],
        ['LOAD EVENT DURATION', nav ? `${(nav.loadEventEnd - nav.loadEventStart).toFixed(1)} ms` : 'n/a'],
        ['REDIRECT COUNT', nav ? String(nav.redirectCount) : 'n/a'],
        ['REDIRECT TIME', nav ? `${(nav.redirectEnd - nav.redirectStart).toFixed(1)} ms` : 'n/a'],
        ['NAVIGATION TYPE', nav?.type ?? 'n/a'],
        ['HTTP STATUS', nav ? String((nav as unknown as { responseStatus?: number }).responseStatus ?? 'n/a') : 'n/a'],
        ['PROTOCOL', nav?.nextHopProtocol ?? 'n/a'],
        ['DOCUMENT TRANSFER', nav ? fmtBytes(nav.transferSize) : 'n/a'],
        ['DOCUMENT DECODED', nav ? fmtBytes(nav.decodedBodySize) : 'n/a'],
        ['REFERRER', (nav as unknown as { referrer?: string } | undefined)?.referrer || 'NONE'],
        ['SESSION UPTIME', `${(performance.now() / 1000).toFixed(1)} s`],
      ],
    },
    {
      title: 'SITE INTERNALS',
      rows: [
        ['DOM NODES', String(document.getElementsByTagName('*').length)],
        ['TEXT NODES', String(textNodes)],
        ['MAX DOM DEPTH', String(maxDepth)],
        ['ELEMENTS WITH CLASS', String(document.querySelectorAll('[class]').length)],
        ['ELEMENTS WITH ID', String(document.querySelectorAll('[id]').length)],
        ['IMAGES', String(document.querySelectorAll('img').length)],
        ['LINKS', String(document.querySelectorAll('a').length)],
        ['SCRIPTS', String(document.querySelectorAll('script').length)],
        ['IFRAMES', String(document.querySelectorAll('iframe').length)],
        ['SVG ELEMENTS', String(document.querySelectorAll('svg, svg *').length)],
        ['CANVAS LAYERS', String(document.querySelectorAll('canvas').length)],
        ['CANVAS PIXELS', `${canvasPixels.toLocaleString('en-US')} px²`],
        ['INLINE STYLED NODES', String(document.querySelectorAll('[style]').length)],
        ['ACTIVE WEB ANIMATIONS', String(document.getAnimations().length)],
        ['GSAP TIMELINE CHILDREN', String(gsap.globalTimeline.getChildren(true, true, true).length)],
        ['STYLE SHEETS', String(document.styleSheets.length)],
        ['CSS RULE COUNT', String(styleRules)],
        ['DOCUMENT HEIGHT', `${document.documentElement.scrollHeight} px`],
        ['DOCUMENT WIDTH', `${document.documentElement.scrollWidth} px`],
        ['BODY SCROLL SIZE', `${document.body.scrollWidth} × ${document.body.scrollHeight}`],
        ['SCROLL POSITION', `${window.scrollY} px`],
        ['SCROLL PROGRESS', `${scrollPercent}%`],
        ['FOCUSED ELEMENT', (document.activeElement?.tagName ?? 'NONE').toLowerCase()],
        ['LONG TASKS', String(anomalies.longTasks)],
        ['LONG TASK TIME', `${anomalies.longTaskMs.toFixed(1)} ms`],
        ['LAYOUT SHIFTS', String(anomalies.layoutShifts)],
      ],
    },
    {
      title: 'INPUT / INTERACTION',
      rows: [
        ['POINTER DOWN EVENTS', String(interaction.pointerEvents)],
        ['KEY DOWN EVENTS', String(interaction.keyEvents)],
        ['SCROLL EVENTS', String(interaction.scrollEvents)],
        ['LAST INPUT', interaction.lastInteractionAt ? `${(performance.now() - interaction.lastInteractionAt).toFixed(0)} ms ago` : 'NONE'],
        ['ACTIVE ELEMENT', (document.activeElement?.tagName ?? 'NONE').toLowerCase()],
        ['HOVER CAPABLE', device['HOVER CAPABLE']],
        ['FINE POINTER', device['FINE POINTER']],
        ['SCROLL PROGRESS', `${scrollPercent}%`],
      ],
    },
    {
      title: 'RENDER PIPELINE',
      rows: [
        ['UNMASKED GPU', device['UNMASKED RENDERER']],
        ['GPU VENDOR', device['UNMASKED VENDOR']],
        ['WEBGL VERSION', device.WEBGL],
        ['WEBGL2', device.WEBGL2],
        ['MAX TEXTURE', device['MAX TEXTURE SIZE']],
        ['WEBGL EXTENSIONS', device['WEBGL EXTENSIONS']],
        ['DEVICE PIXEL RATIO', device['DEVICE PIXEL RATIO']],
        ['COLOR DEPTH', device['COLOR DEPTH']],
        ['CANVAS LAYERS', String(document.querySelectorAll('canvas').length)],
        ['ACTIVE ANIMATIONS', String(document.getAnimations().length)],
      ],
    },
    {
      title: 'CAPABILITIES / STORAGE',
      rows: [
        ['LOCAL STORAGE', device['LOCAL STORAGE']],
        ['SESSION STORAGE', device['SESSION STORAGE']],
        ['INDEXEDDB', device.INDEXEDDB],
        ['CACHE API', device['CACHE API']],
        ['SERVICE WORKER', device['SERVICE WORKER']],
        ['WEB WORKER', device['WEB WORKER']],
        ['WEBASSEMBLY', device.WEBASSEMBLY],
        ['WEBGPU', device.WEBGPU],
        ['SHARED MEMORY', device['SHARED MEMORY']],
        ['CLIPBOARD', device.CLIPBOARD],
        ['GEOLOCATION', device.GEOLOCATION],
        ['MEDIA DEVICES', device['MEDIA DEVICES']],
        ['OFFSCREEN CANVAS', device['OFFSCREEN CANVAS']],
      ],
    },
    {
      title: 'USER PREFERENCES',
      rows: [
        ['REDUCED MOTION', device['REDUCED MOTION']],
        ['COLOR SCHEME', device['COLOR SCHEME']],
        ['FORCED COLORS', device['FORCED COLORS']],
        ['HIGH CONTRAST', device['HIGH CONTRAST']],
        ['COLOR GAMUT P3', device['COLOR GAMUT P3']],
        ['HIGH DYNAMIC RANGE', device['HIGH DYNAMIC RANGE']],
        ['LANGUAGE', device.LANGUAGE],
        ['TIMEZONE', device.TIMEZONE],
      ],
    },
    {
      title: 'STRESS PROFILE',
      rows: [
        ['FX COMPONENTS', '21'],
        ['MICRO ANIMATION LOOPS', '100+'],
        ['AMBIENT SPECKS', '48'],
        ['OVERDRIVE STATE', document.documentElement.classList.contains('chaos') ? 'ENGAGED' : 'STANDBY'],
        ['AUDIO ENGINE', document.body.dataset.audio === 'on' ? 'ONLINE' : 'OFFLINE'],
        ['CHAOS SPEED', css.getPropertyValue('--chaos-speed').trim() || '1'],
        ['PARTICLE DENSITY', css.getPropertyValue('--density').trim() || '1'],
        ['SPECTRAL HUE', css.getPropertyValue('--hue-deg').trim() || '0deg'],
        ['GLITCH RATE', css.getPropertyValue('--glitch-rate').trim() || '1'],
        ['SCROLL VELOCITY VAR', css.getPropertyValue('--velocity').trim() || '1'],
        ['RENDER BUDGET', 'UNBOUNDED'],
      ],
    },
  ];

  const grade = stats.avg >= 55 ? 'A+' : stats.avg >= 45 ? 'A' : stats.avg >= 35 ? 'B' : stats.avg >= 25 ? 'C' : 'D';
  const verdict = grade === 'A+' || grade === 'A'
    ? 'Machine is holding the line. Overdrive headroom confirmed.'
    : grade === 'B'
      ? 'Stable under load. Some frames negotiated rather than delivered.'
      : 'The engine is winning. Reduce chaos or upgrade the meat.';

  return {
    timestamp: new Date().toISOString(),
    grade,
    verdict,
    stats,
    histogram: stats.histogram,
    sections,
  };
}

export function PerformanceScanner() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const started = useRef(0);
  const finishing = useRef(false);

  const start = useCallback(() => {
    finishing.current = false;
    resetPerfSamples();
    started.current = performance.now();
    setReport(null);
    setLogs([]);
    setProgress(0);
    setPhase('scanning');
    window.clearInterval(timer.current);
    let tick = 0;
    timer.current = window.setInterval(() => {
      tick++;
      setProgress(Math.min(99, ((performance.now() - started.current) / 4200) * 100));
      const stats = getFpsStats();
      setLogs((prev) => [
        `› ${String(tick).padStart(3, '0')} ${pick(SCAN_LINES)} · ${stats.avg.toFixed(1)} FPS · ${rand(8, 99).toFixed(0)}% LOAD`,
        ...prev,
      ].slice(0, 13));
    }, 130);
  }, []);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    window.clearInterval(timer.current);
    setProgress(100);
    const result = await buildReport();
    setReport(result);
    setPhase('results');
  }, []);

  useEffect(() => {
    return () => window.clearInterval(timer.current);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (['INPUT', 'TEXTAREA'].includes(target?.tagName)) return;
      if (event.key === 'F9' || event.key === '`') {
        event.preventDefault();
        if (phase === 'scanning') void finish();
        else start();
      }
      if (event.key === 'Escape' && phase === 'results') setPhase('idle');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finish, start]);

  const copy = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      const button = document.querySelector('.scanner__copy');
      if (button) button.textContent = 'COPIED ✓';
    } catch {
      const button = document.querySelector('.scanner__copy');
      if (button) button.textContent = 'CLIPBOARD BLOCKED';
    }
  };

  return (
    <>
      {phase === 'idle' && (
        <button className="scanner-hint" onClick={start} data-cursor="SCAN">
          <span className="scanner-hint__icon">◎</span>
          <span>F9 / SYSTEM SCAN</span>
        </button>
      )}

      {phase === 'scanning' && (
        <div className="scanner scanner--scanning" role="status">
          <div className="scanner__grid" />
          <div className="scanner__beam" />
          <div className="scanner__rings"><span /><span /><span /></div>
          <div className="scanner__scan-box">
            <div className="scanner__title">SYSTEM SCAN IN PROGRESS</div>
            <div className="scanner__subtitle">HOLD. SECOND PRESS FINALIZES THE REPORT.</div>
            <div className="scanner__progress"><span style={{ width: `${progress}%` }} /></div>
            <div className="scanner__percent">{progress.toFixed(0).padStart(3, '0')}%</div>
            <div className="scanner__logs">
              {logs.map((line, i) => <span key={`${line}-${i}`} style={{ opacity: 1 - i * 0.07 }}>{line}</span>)}
            </div>
            <div className="scanner__hint">PRESS <b>F9</b> AGAIN TO OUTPUT RESULTS</div>
          </div>
        </div>
      )}

      {phase === 'results' && report && (
        <div className="scanner scanner--results" role="dialog" aria-label="System scan results">
          <div className="scanner__results">
            <div className="scanner__results-head">
              <div>
                <span className="section-index">SYSTEM SCAN / COMPLETE</span>
                <h2>DEVICE <span className="text-acid">FINGERPRINT</span></h2>
                <p>{report.timestamp} · {report.stats.frames} frames sampled · {report.verdict}</p>
              </div>
              <div className="scanner__grade"><span>GRADE</span><b>{report.grade}</b></div>
            </div>

            <div className="scanner__summary">
              <div><b>{report.stats.avg.toFixed(1)}</b><span>AVG FPS</span></div>
              <div><b>{report.stats.min.toFixed(1)} – {report.stats.max.toFixed(1)}</b><span>FPS RANGE</span></div>
              <div><b>{report.stats.spread.toFixed(1)}</b><span>FPS SPREAD Δ</span></div>
              <div><b>{report.stats.dropped}</b><span>DROPPED FRAMES</span></div>
              <div><b>{report.stats.jitter.toFixed(2)}ms</b><span>JITTER</span></div>
              <div><b>{report.sections[0].rows.length}</b><span>DEVICE FIELDS</span></div>
            </div>

            <div className="scanner__histogram">
              <span className="scanner__histogram-label">FRAME RATE DISTRIBUTION</span>
              <div className="scanner__histogram-bars">
                {report.histogram.map((count, i) => (
                  <div key={i} className="scanner__histogram-col">
                    <span style={{ height: `${report.stats.frames ? Math.max(3, (count / report.stats.frames) * 100) : 3}%` }} />
                    <small>{['<20', '20–30', '30–40', '40–50', '50–60', '60+'][i]}</small>
                  </div>
                ))}
              </div>
            </div>

            <div className="scanner__sections">
              {report.sections.map((section) => (
                <div className="scanner__section" key={section.title}>
                  <h3>{section.title}</h3>
                  {section.rows.map(([label, value], i) => (
                    <div className="scanner__row" key={`${label}-${i}`}>
                      <span>{label}</span><b title={value}>{value}</b>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="scanner__actions">
              <button className="scanner__copy" onClick={() => void copy()}>COPY JSON REPORT</button>
              <button onClick={start}>RE-SCAN</button>
              <button onClick={() => setPhase('idle')}>CLOSE [ESC]</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
