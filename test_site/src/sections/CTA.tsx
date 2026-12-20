import { useState } from 'react';
import { Reveal } from '../components/fx/Reveal';
import { ScrambleText } from '../components/fx/ScrambleText';
import { MagneticButton } from '../components/fx/MagneticButton';

export function CTA() {
  const [sent, setSent] = useState(false);

  return (
    <section className="cta section" id="access">
      <div className="cta__aurora" aria-hidden="true" />
      <div className="cta__rings" aria-hidden="true"><span /><span /><span /></div>
      <div className="container cta__inner">
        <Reveal variant="blur" className="cta__content">
          <span className="section-index">07 / ACCESS</span>
          <h2 className="cta__title">
            <span>READY TO</span>
            <span className="cta__title-huge gradient-text">GO BEYOND?</span>
          </h2>
          <p>Join the studios building worlds that never wait. Early access is open for a limited number of teams.</p>

          <form className="cta__form" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
            <input type="email" required placeholder="ENTER YOUR EMAIL" aria-label="Email address" />
            <MagneticButton strength={0.25}>
              <button type="submit" className="btn btn--primary" data-cursor="SEND">
                <span className="btn__glow" />
                <span>{sent ? 'TRANSMITTED ✓' : 'REQUEST ACCESS'}</span>
                <span className="btn__arrow">↗</span>
              </button>
            </MagneticButton>
          </form>
          <div className="cta__fine"><ScrambleText text="NO SPAM. NO WAITLIST THEATRE. JUST A CONVERSATION." /></div>
        </Reveal>
      </div>
    </section>
  );
}
