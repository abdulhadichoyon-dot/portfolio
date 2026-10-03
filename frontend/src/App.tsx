import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const projects = [
  { name: 'MarketLens AI', tag: 'AI + Markets', text: 'An intelligence-first market scanner concept with deterministic calculations and AI analysis.', href: 'https://marketlensai.ai.studio/' },
  { name: 'Rexxeco XZ', tag: 'AI Agent', text: 'An AI agent platform concept aimed at producing software projects and downloadable builds.', href: 'https://untitled-481008835075.asia-southeast1.run.app' },
  { name: 'RX Anime', tag: 'Entertainment', text: 'A cinematic anime discovery experience with crimson and gold visual direction.', href: 'https://abdulhadichoyon-dot.github.io/Rex-Anime/' },
  { name: 'Aris', tag: 'Avatar AI', text: 'An anime-avatar live conversation experience built around a focused, minimal flow.', href: '#' },
  { name: 'RX Deck', tag: 'AI Presentation', text: 'A presentation generator concept for creating visually animated slide experiences.', href: '#' },
];

function App() {
  const [shareState, setShareState] = useState<'idle'|'locating'|'success'|'error'>('idle');
  const [message, setMessage] = useState('');
  const [coords, setCoords] = useState<{ lat:number; lon:number; accuracy:number } | null>(null);
  const [showConsent, setShowConsent] = useState(false);

  const smoothTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  async function shareLocation() {
    if (!navigator.geolocation) {
      setShareState('error');
      setMessage('This browser does not support location sharing.');
      return;
    }

    setShareState('locating');
    setMessage('Waiting for the most accurate location your device can provide…');

    const best = await getBestLocation();
    if (!best) {
      setShareState('error');
      setMessage('Location was not available. Please allow access and try again.');
      return;
    }

    setCoords(best);

    try {
      const sessionId = getSessionId();
      const response = await fetch(`${API}/api/location`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: best.lat,
          longitude: best.lon,
          accuracy: best.accuracy,
          session_id: sessionId,
          consented_at: new Date().toISOString()
        })
      });

      if (!response.ok) throw new Error('Location server rejected the request.');
      setShareState('success');
      setMessage(`Shared. Your device reported ±${Math.round(best.accuracy)} m accuracy.`);
      setShowConsent(false);
      window.setTimeout(() => smoothTo('footprint'), 450);
    } catch (err) {
      setShareState('error');
      setMessage(err instanceof Error ? err.message : 'Could not save your location.');
    }
  }

  const shareLabel = useMemo(() => {
    if (shareState === 'locating') return 'Finding my location…';
    if (shareState === 'success') return 'Location shared ✓';
    return 'Share my location';
  }, [shareState]);

  return (
    <div className="site-shell">
      <div className="grain" aria-hidden="true" />
      <nav className="nav">
        <button className="brand" onClick={() => smoothTo('home')} aria-label="Back to top">
          <span className="brand-mark">C</span>
          <span>CHOYON</span>
        </button>
        <div className="nav-links">
          <button onClick={() => smoothTo('about')}>About</button>
          <button onClick={() => smoothTo('projects')}>Projects</button>
          <button onClick={() => smoothTo('footprint')}>Footprint</button>
        </div>
        <a className="nav-contact" href="mailto:abdulhadichoyon@gmail.com">Let's talk ↗</a>
      </nav>

      <main>
        <section id="home" className="hero section">
          <div className="hero-copy">
            <p className="eyebrow"><span className="pulse-dot" /> Independent builder · Bangladesh</p>
            <h1>Ideas, turned into <em>things.</em></h1>
            <p className="hero-text">I build polished web experiences, AI products, and experimental digital worlds. This site is the front door. The footprints you choose to leave become part of the story.</p>
            <div className="hero-actions">
              <button className="btn btn-primary" onClick={() => smoothTo('projects')}>Explore the work <span>↗</span></button>
              <button className="btn btn-ghost" onClick={() => setShowConsent(true)}>Share your location <span>⌖</span></button>
            </div>
            <div className="micro-proof">
              <span>React</span><i>·</i><span>TypeScript</span><i>·</i><span>Python</span><i>·</i><span>AI</span>
            </div>
          </div>
          <div className="hero-portrait-wrap">
            <div className="hero-aura" />
            <div className="hero-frame">
              <img src="/assets/portrait-cafe.png" alt="Portrait" className="hero-portrait" />
              <div className="hero-caption"><span>CHOYON / 2026</span><span>PERSONAL ARCHIVE</span></div>
            </div>
            <div className="hero-float-card"><span>currently building</span><strong>things with a pulse.</strong></div>
          </div>
        </section>

        <section id="about" className="section about-grid">
          <div className="section-kicker">01 / About</div>
          <div className="about-image-wrap">
            <img src="/assets/portrait-bw.png" alt="Black and white portrait" />
            <div className="image-label">quiet focus / loud ideas</div>
          </div>
          <div className="about-copy">
            <p className="display-small">I like software that feels <span>alive.</span></p>
            <p>My playground sits somewhere between front-end craft, AI systems, visual storytelling, and the stubborn joy of making an idea real.</p>
            <p>Some projects become tools. Some become experiments. The fun part is the trail between the two.</p>
            <div className="stack-list">
              <span>01 — Interface</span><span>02 — AI systems</span><span>03 — Creative code</span><span>04 — Motion</span>
            </div>
          </div>
        </section>

        <section id="projects" className="section projects-section">
          <div className="section-head">
            <div><div className="section-kicker">02 / Selected work</div><h2>Built, tested,<br/><em>still evolving.</em></h2></div>
            <p>A rotating shelf of projects, experiments, and ideas that have escaped the sketchbook.</p>
          </div>
          <div className="project-grid">
            {projects.map((project, index) => (
              <a key={project.name} href={project.href} target={project.href === '#' ? undefined : '_blank'} rel="noreferrer" className={`project-card card-${index}`}>
                <div className="project-top"><span>0{index + 1}</span><span>{project.tag}</span></div>
                <h3>{project.name}</h3>
                <p>{project.text}</p>
                <span className="project-link">Open project ↗</span>
              </a>
            ))}
          </div>
        </section>

        <section id="footprint" className="section footprint-section">
          <div className="footprint-copy">
            <div className="section-kicker">03 / Visitor footprint</div>
            <h2>Leave a little<br/><em>pin on the map.</em></h2>
            <p>Your location is never collected silently. Tap the button, read what is being shared, and decide for yourself. The browser will ask for permission before coordinates are sent.</p>
            <button className="btn btn-primary" disabled={shareState === 'locating'} onClick={() => setShowConsent(true)}>{shareLabel} <span>⌖</span></button>
            {message && <div className={`status-note ${shareState}`}>{message}</div>}
            {coords && <a className="coords-link" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=18/${coords.lat}/${coords.lon}`}>Open my shared point on a map ↗</a>}
          </div>
          <div className="footprint-panel">
            <div className="fake-map-grid" aria-hidden="true" />
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="map-pin pin-a">✦</div><div className="map-pin pin-b">✦</div><div className="map-pin pin-c">✦</div>
            <div className="map-center"><span className="map-cross">+</span><small>VISITOR ATLAS</small><strong>YOU CHOOSE THE PIN</strong></div>
            <div className="map-legend"><span className="legend-dot"/> coordinates shared by consent</div>
          </div>
        </section>

        <section className="section gallery-section">
          <div className="gallery-copy"><div className="section-kicker">04 / Visual archive</div><h2>Frames from<br/><em>the archive.</em></h2><p>A visual layer for the portfolio, because a developer website doesn't have to look like a spreadsheet wearing a hoodie.</p></div>
          <div className="gallery-grid">
            <img src="/assets/portrait-collage.png" alt="Portrait collage" className="gallery-tall" />
            <div className="gallery-mini"><span>01</span><img src="/assets/portrait-cafe.png" alt="Cafe portrait" /></div>
            <div className="gallery-mini bw"><span>02</span><img src="/assets/portrait-bw.png" alt="Black and white portrait" /></div>
          </div>
        </section>

        <section className="section contact-section">
          <div className="section-kicker">05 / Contact</div>
          <h2>Have an idea?<br/><em>Bring it over.</em></h2>
          <div className="contact-row">
            <a href="mailto:abdulhadichoyon@gmail.com">abdulhadichoyon@gmail.com ↗</a>
            <div className="social-row">
              <a href="https://github.com/abdulhadichoyon-dot" target="_blank" rel="noreferrer">GitHub</a>
              <a href="https://www.instagram.com/abdul_hadi_choyon" target="_blank" rel="noreferrer">Instagram</a>
              <a href="https://t.me/abdul_hadi_choyon" target="_blank" rel="noreferrer">Telegram</a>
              <a href="https://discord.com" target="_blank" rel="noreferrer">Discord</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer"><span>© 2026 Choyon</span><span>Made with curiosity, caffeine & code.</span><a href="/admin">Private admin ↗</a></footer>

      {showConsent && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="location-title">
          <div className="consent-modal">
            <div className="modal-orb">⌖</div>
            <p className="section-kicker">Visitor footprint</p>
            <h3 id="location-title">Share your location?</h3>
            <p>Choose <strong>Allow</strong> on the browser prompt and this site will send the location your device reports, plus its accuracy estimate, to the private visitor dashboard. Nothing is sent before you give permission.</p>
            <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setShowConsent(false)}>Cancel</button><button className="btn btn-primary" onClick={shareLocation}>Continue to location</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function getSessionId() {
  const key = 'choyon_visit_session';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}

function getBestLocation(): Promise<{lat:number; lon:number; accuracy:number} | null> {
  return new Promise((resolve) => {
    let best: {lat:number; lon:number; accuracy:number} | null = null;
    let watchId: number | null = null;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      resolve(best);
    };
    const timer = window.setTimeout(finish, 15000);
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const current = { lat: position.coords.latitude, lon: position.coords.longitude, accuracy: position.coords.accuracy };
        if (!best || current.accuracy < best.accuracy) best = current;
        if (current.accuracy <= 25) {
          window.clearTimeout(timer);
          finish();
        }
      },
      () => {
        window.clearTimeout(timer);
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const fallback = { lat: position.coords.latitude, lon: position.coords.longitude, accuracy: position.coords.accuracy };
            resolve(best && best.accuracy < fallback.accuracy ? best : fallback);
          },
          () => finish(),
          { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
    );
  });
}

export default App;
