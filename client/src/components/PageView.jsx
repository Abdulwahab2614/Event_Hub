import { FONTS, fmtDate, SECTION_META } from '../lib/validate.js';

const embed = (url) => {
  const m = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/.exec(url || '');
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
};

// Renders the landing page. Used for the public page AND the in-dashboard preview.
export default function PageView({ event, tickets = [], state, register }) {
  const p = event.page || {}; const th = p.theme || {};
  const style = { '--primary': th.primary || '#0f766e', '--bg': th.background || '#fff', '--text': th.text || '#1b1f2a', fontFamily: FONTS[th.font] || FONTS.sans };
  const sections = (p.sections || []).filter((s) => s.enabled);
  const where = event.mode === 'online' ? 'Online' : event.venue;
  const video = embed(event.videoUrl);
  return (
    <div className={`lp tpl-${p.template || 'classic'}`} style={style}>
      <header className="lp-hero" style={event.banner && p.template === 'modern' ? { backgroundImage: `linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),url(${event.banner})` } : undefined}>
        <div className="lp-wrap">
          <div className="lp-org">{(event.logo || event.org?.logo) && <img src={event.logo || event.org?.logo} alt="" />}<span>{event.org?.name || event.organizerName}</span></div>
          <h1>{p.heading || event.name}</h1>
          {p.tagline && <p className="lp-tag">{p.tagline}</p>}
          <ul className="lp-facts">
            {event.date && <li>{fmtDate(event.date)}, {event.startTime} to {event.endTime}</li>}
            {where && <li>{where}</li>}
            {event.category && <li>{event.category}</li>}
          </ul>
          <div className="lp-cta">
            <a href="#register" className="lp-btn">{state?.open === false ? 'See details' : 'Register now'}</a>
            {state && <span className={`lp-seats ${state.open ? '' : 'closed'}`}>{state.open ? `${state.seatsRemaining} seats left` : state.reason}</span>}
          </div>
        </div>
      </header>
      {event.banner && p.template !== 'modern' && <div className="lp-wrap"><img className="lp-banner" src={event.banner} alt="" /></div>}
      <div className="lp-wrap lp-body">
        {p.highlights?.length > 0 && <ul className="lp-highlights">{p.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>}
        {event.description && !sections.some((s) => s.type === 'about' && s.content) && <section><p className="lp-text">{event.description}</p></section>}
        {sections.map((s) => (
          <section key={s.id}>
            <h2>{s.title}</h2>
            {s.content && <p className="lp-text">{s.content}</p>}
            {s.type === 'venue' && <p className="lp-text"><b>{where}</b>{event.mode === 'online' && event.onlineLink ? <> — <a href={event.onlineLink} target="_blank" rel="noreferrer">Join link</a></> : null}</p>}
            {s.type === 'contact' && <p className="lp-text">{[event.organizerName, event.contactEmail, event.contactPhone].filter(Boolean).join(' · ')}</p>}
            {s.type === 'about' && video && <iframe className="lp-video" src={video} title="Promo video" allowFullScreen />}
            {s.items?.length > 0 && (
              <div className={`lp-items it-${s.type}`}>
                {s.items.map((it, i) => (
                  <div className="lp-item" key={i}>
                    {s.type === 'schedule' && <div className="lp-time">{it.subtitle}</div>}
                    <div><strong>{it.title}</strong>{s.type !== 'schedule' && it.subtitle && <div className="lp-sub">{it.subtitle}</div>}{it.text && <p>{it.text}</p>}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
        <section id="register" className="lp-register">
          <h2>Register</h2>
          {state && !state.open && <div className="lp-closed">{state.reason}</div>}
          {tickets.length > 0 && !register && <p className="lp-text">{tickets.map((t) => `${t.name}: ${t.remaining ?? t.quantity} left`).join(' · ')}</p>}
          {register}
        </section>
      </div>
      <footer className="lp-foot">Hosted on EventHub</footer>
    </div>
  );
}
