import { useEffect, useState } from 'react';
import { Reveal } from '../components/fx/Reveal';
import { Oscilloscope } from '../components/fx/Oscilloscope';
import { CountUp } from '../components/fx/CountUp';
import { pick } from '../lib/utils';

const LOG_LINES = [
  'CHUNK 0x8F21 RESOLVED · LOD 3 · 0.31ms',
  'PREFETCH QUEUE DRAINED · 128 ITEMS',
  'DELTA APPLIED · 94.2% REDUCTION',
  'FRAME COMMITTED · 4.16ms BUDGET',
  'GAZE VECTOR UPDATED · CONFIDENCE 0.98',
  'GPU DIRECT WRITE · 2.4GB TRANSFERRED',
  'LOD CROSSFADE · ZERO POP DETECTED',
  'STREAM BUFFER REFILLED · 64 CHUNKS',
];

export function Telemetry() {
  const [logs, setLogs] = useState<string[]>(LOG_LINES.slice(0, 6));

  useEffect(() => {
    const id = window.setInterval(() => {
      setLogs((prev) => [`[${new Date().toISOString().slice(11, 23)}] ${pick(LOG_LINES)}`, ...prev].slice(0, 6));
    }, 900);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="telemetry section" id="telemetry">
      <div className="container">
        <Reveal className="section-head" variant="right">
          <div>
            <span className="section-index">04 / LIVE TELEMETRY</span>
            <h2 className="section-title">EVERY FRAME <span className="text-violet">IS ACCOUNTED FOR.</span></h2>
          </div>
          <p className="section-desc">A window into the machine. Real-time signal from a simulation that never sleeps.</p>
        </Reveal>

        <Reveal className="telemetry__dashboard" variant="scale">
          <div className="telemetry__bar">
            <span><span className="pulse-dot" /> LIVE FEED / SESSION 0x7A3F</span>
            <span>UPTIME 00:42:17:08</span>
            <span>SAMPLED AT 240 HZ</span>
          </div>

          <div className="telemetry__grid">
            <div className="telemetry__scope">
              <div className="telemetry__scope-label">GEOMETRY THROUGHPUT / GB·s⁻¹</div>
              <Oscilloscope />
              <div className="telemetry__scope-axis"><span>0</span><span>16</span><span>32</span><span>48</span><span>64</span></div>
            </div>

            <div className="telemetry__gauges">
              {[
                { label: 'FRAME TIME', value: 4.16, suffix: ' ms', decimals: 2, fill: 62 },
                { label: 'GPU LOAD', value: 87, suffix: '%', fill: 87 },
                { label: 'CACHE HIT', value: 99.4, suffix: '%', decimals: 1, fill: 99 },
                { label: 'DRAW CALLS', value: 12480, suffix: '', fill: 74 },
              ].map((g) => (
                <div className="telemetry__gauge" key={g.label}>
                  <span className="telemetry__gauge-label">{g.label}</span>
                  <span className="telemetry__gauge-value"><CountUp value={g.value} suffix={g.suffix} decimals={g.decimals ?? 0} /></span>
                  <span className="telemetry__gauge-track"><span style={{ width: `${g.fill}%` }} /></span>
                </div>
              ))}
            </div>
          </div>

          <div className="telemetry__log">
            <div className="telemetry__log-head">SYSTEM LOG <span>▼ AUTO-SCROLL</span></div>
            {logs.map((line, i) => (
              <div className="telemetry__log-line" key={`${line}-${i}`} style={{ opacity: 1 - i * 0.13 }}>
                <span className="telemetry__log-marker">›</span> {line}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
