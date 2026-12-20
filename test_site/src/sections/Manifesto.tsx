import { Marquee } from '../components/fx/Marquee';
import { Reveal } from '../components/fx/Reveal';

export function Manifesto() {
  return (
    <section className="manifesto" id="engine">
      <div className="manifesto__tape">
        <Marquee speed={24}>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i}>NO LOADING SCREENS <b>✳</b> INFINITE DETAIL <b>✳</b> ZERO WAIT <b>✳</b> </span>
          ))}
        </Marquee>
      </div>

      <div className="container manifesto__inner">
        <Reveal className="manifesto__head" variant="left">
          <span className="section-index">01 / MANIFESTO</span>
          <span className="manifesto__head-line" />
          <span className="manifesto__head-note">THE PROBLEM IS MEMORY.<br />THE SOLUTION IS TIME.</span>
        </Reveal>

        <Reveal className="manifesto__statement" variant="blur" stagger>
          {[
            'Traditional engines',
            'load the world into memory,',
            'then hope the player never',
            'looks too far. Silene inverts',
            'the equation: we stream',
            'precision exactly where',
            'your eyes land —',
            <em key="em">in real time.</em>,
          ].map((line, i) => (
            <span className="manifesto__line" data-reveal-item key={i}>{line}</span>
          ))}
        </Reveal>

        <div className="manifesto__foot">
          <Reveal variant="up" className="manifesto__note">
            <span className="manifesto__note-mark">✳</span>
            <p>
              Every pixel is a decision. Every frame is a negotiation between fidelity and latency.
              We built a solver that never stops negotiating — so your world never stops existing.
            </p>
          </Reveal>
          <div className="manifesto__stamp" aria-hidden="true">
            <span>BUILD · BREAK · REBUILD</span>
            <span>SILENE SYSTEMS 2026</span>
          </div>
        </div>
      </div>
    </section>
  );
}
