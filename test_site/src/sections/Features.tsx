import { Reveal } from '../components/fx/Reveal';
import { TiltCard } from '../components/fx/TiltCard';
import { ScrambleText } from '../components/fx/ScrambleText';

const ICONS: Record<string, JSX.Element> = {
  stream: <><path d="M3 12h18M3 12l5-5M3 12l5 5M21 12l-5-5M21 12l-5 5" /><circle cx="12" cy="12" r="3" /></>,
  lod: <><path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="m3 13 9 5 9-5" /><path d="m3 17 9 5 9-5" /></>,
  predict: <><path d="M3 17c3-9 6 3 9-6s6 3 9-6" /><circle cx="12" cy="11" r="9" /></>,
  gpu: <><rect x="5" y="5" width="14" height="14" rx="2" /><path d="M9 9h6v6H9zM8 2v3M16 2v3M8 19v3M16 19v3M2 8h3M2 16h3M19 8h3M19 16h3" /></>,
  delta: <><path d="M4 16 10 8l4 5 6-9" /><path d="M17 4h3v3" /></>,
  scale: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
};

const FEATURES = [
  { icon: 'stream', title: 'Continuous Streaming', tag: 'I/O', text: 'Geometry arrives before you ask for it. Predictive prefetch keeps every frustum fed at wire speed.' },
  { icon: 'lod', title: 'Adaptive LOD Solver', tag: 'CORE', text: 'Six levels of detail resolved per draw call. Sub-millisecond decisions with zero visible popping.' },
  { icon: 'predict', title: 'Gaze Prediction', tag: 'AI', text: 'Attention models anticipate where you look next and allocate triangles before the camera arrives.' },
  { icon: 'gpu', title: 'GPU Direct Path', tag: 'RENDER', text: 'Compressed payloads land straight in device memory. No CPU staging, no stalls, no excuses.' },
  { icon: 'delta', title: 'Delta Compression', tag: 'DATA', text: 'Only what changed crosses the wire. 94% bandwidth reduction on static geometry sets.' },
  { icon: 'scale', title: 'Boundless Worlds', tag: 'SCALE', text: 'Petabyte-scale scenes with a constant memory footprint. The map ends when you decide it ends.' },
];

export function Features() {
  return (
    <section className="features section" id="features">
      <div className="container">
        <Reveal className="section-head" variant="up">
          <div>
            <span className="section-index">02 / CAPABILITIES</span>
            <h2 className="section-title">BUILT FOR THE <span className="text-acid">IMPOSSIBLE.</span></h2>
          </div>
          <p className="section-desc">
            Six systems. One obsession: remove every boundary between intention and image.
            Hover a module to inspect its signal.
          </p>
        </Reveal>

        <Reveal className="features__grid" variant="up" stagger>
          {FEATURES.map((feature, i) => (
            <TiltCard className="feature" key={feature.title}>
              <div className="feature__scan" />
              <div className="feature__top">
                <span className="feature__num">0{i + 1}</span>
                <span className="feature__tag">{feature.tag}</span>
              </div>
              <div className="feature__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                  {ICONS[feature.icon]}
                </svg>
                <span className="feature__icon-ring" />
              </div>
              <h3 className="feature__title"><ScrambleText text={feature.title} /></h3>
              <p className="feature__text">{feature.text}</p>
              <div className="feature__bottom">
                <span className="feature__link">INSPECT MODULE <b>↗</b></span>
                <span className="pulse-dot" />
              </div>
              <span className="feature__corner feature__corner--tl" /><span className="feature__corner feature__corner--br" />
            </TiltCard>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
