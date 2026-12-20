import { Marquee } from '../fx/Marquee';
import { ScrambleText } from '../fx/ScrambleText';

const COLUMNS = [
  { title: 'ENGINE', links: ['Overview', 'Architecture', 'Streaming', 'LOD solver', 'Changelog'] },
  { title: 'RESOURCES', links: ['Documentation', 'API reference', 'Benchmarks', 'Case studies', 'Status'] },
  { title: 'COMPANY', links: ['About', 'Careers', 'Blog', 'Press kit', 'Contact'] },
];

export function Footer() {
  return (
    <footer className="footer" id="footer">
      <div className="footer__ribbon">
        <Marquee speed={22}>
          {Array.from({ length: 8 }, (_, i) => (
            <span className="footer__ribbon-item" key={i}>
              BUILD THE IMPOSSIBLE <b>✳</b> STREAM EVERYTHING <b>✳</b>
            </span>
          ))}
        </Marquee>
      </div>

      <div className="footer__main">
        <div className="footer__lead">
          <div className="footer__logo">SILENE<span>.</span></div>
          <p>The streaming LOD engine for worlds that refuse to fit in memory.</p>
          <div className="footer__socials">
            {['GH', 'X', 'IN', 'YT', 'DC'].map((s) => (
              <a href="#top" key={s} aria-label={s} data-cursor="OPEN">{s}</a>
            ))}
          </div>
        </div>
        <div className="footer__cols">
          {COLUMNS.map((col) => (
            <div className="footer__col" key={col.title}>
              <h4>{col.title}</h4>
              {col.links.map((link) => (
                <a href="#top" key={link}><ScrambleText text={link} /></a>
              ))}
            </div>
          ))}
          <div className="footer__col footer__col--news">
            <h4>SIGNAL</h4>
            <p>One transmission per month. Zero noise.</p>
            <form className="footer__form" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="your@email.com" aria-label="Email" />
              <button type="submit" aria-label="Subscribe">→</button>
            </form>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© 2026 SILENE SYSTEMS. ALL RIGHTS RESERVED.</span>
        <span className="footer__bottom-status"><span className="pulse-dot" /> OPERATIONAL — 99.99% UPTIME</span>
        <span>PRIVACY / TERMS / COOKIES</span>
      </div>
    </footer>
  );
}
