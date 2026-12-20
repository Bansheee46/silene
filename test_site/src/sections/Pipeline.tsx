import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { Reveal } from '../components/fx/Reveal';

const STAGES = [
  { id: '01', title: 'INGEST', sub: 'Source geometry', stat: '128 TB', color: 'cyan' },
  { id: '02', title: 'TILE', sub: 'Spatial partition', stat: '2.4M chunks', color: 'violet' },
  { id: '03', title: 'SOLVE', sub: 'LOD selection', stat: '0.4 ms', color: 'acid' },
  { id: '04', title: 'STREAM', sub: 'Delta transport', stat: '4.2 GB/s', color: 'cyan' },
  { id: '05', title: 'RENDER', sub: 'GPU assembly', stat: '240 FPS', color: 'violet' },
];

export function Pipeline() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.pipeline__node', {
        y: 60, opacity: 0, scale: 0.8, duration: 0.8, stagger: 0.12, ease: 'back.out(1.8)',
        scrollTrigger: { trigger: '.pipeline__flow', start: 'top 82%', once: true },
      });
      gsap.fromTo('.pipeline__packet',
        { left: '0%', opacity: 0 },
        {
          left: '100%',
          opacity: 1,
          duration: 5,
          repeat: -1,
          ease: 'none',
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="pipeline section" id="pipeline" ref={root}>
      <div className="container">
        <Reveal className="section-head section-head--center" variant="blur">
          <div>
            <span className="section-index">03 / DATA PATH</span>
            <h2 className="section-title">FROM TERABYTE TO <span className="text-cyan">TRIANGLE.</span></h2>
          </div>
          <p className="section-desc">Five stages. One continuous motion. The packet never stops moving.</p>
        </Reveal>

        <div className="pipeline__flow">
          <div className="pipeline__rail">
            <span className="pipeline__rail-line" />
            <span className="pipeline__packet" />
          </div>
          <div className="pipeline__nodes">
            {STAGES.map((stage) => (
              <div className={`pipeline__node pipeline__node--${stage.color}`} key={stage.id}>
                <div className="pipeline__node-orbit">
                  <span className="pipeline__node-ring" />
                  <span className="pipeline__node-ring pipeline__node-ring--2" />
                  <span className="pipeline__node-core">{stage.id}</span>
                </div>
                <div className="pipeline__node-body">
                  <span className="pipeline__node-tag">{stage.sub}</span>
                  <h3>{stage.title}</h3>
                  <span className="pipeline__node-stat">{stage.stat}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Reveal className="pipeline__foot" variant="up">
          <div className="pipeline__foot-item"><span className="pulse-dot" /> LIVE PIPELINE SIMULATION</div>
          <div className="pipeline__foot-item">AVG END-TO-END LATENCY <b>3.8 MS</b></div>
          <div className="pipeline__foot-item">PACKET LOSS <b>0.0001%</b></div>
          <div className="pipeline__foot-item">NODES ONLINE <b>128 / 128</b></div>
        </Reveal>
      </div>
    </section>
  );
}
