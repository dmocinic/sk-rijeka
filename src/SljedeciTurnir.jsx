import React, { useEffect, useState } from "react";
import "./turniri.css";

const date = value => new Intl.DateTimeFormat("hr-HR", {dateStyle:"long", timeZone:"Europe/Zagreb"}).format(new Date(value));
export default function SljedeciTurnir() {
  const [item, setItem] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/tournaments/next", {signal:controller.signal})
      .then(r => r.ok ? r.json() : null)
      .then(d => setItem(d?.item || null))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  if (!item) return null;
  const start = new Date(item.start_at), now = new Date();
  const ongoing = now >= start && now <= new Date(item.end_at);
  const days = Math.max(0, Math.ceil((start - now) / 86400000));
  return <section className="turnir-news-section" aria-label="Sljedeći turnir">
    <div className="app-shell">
      <div className="turnir-news-heading"><p className="app-kicker">U ORGANIZACIJI SK RIJEKA</p><h2>Sljedeći turnir</h2></div>
      <article className="turnir-news-card">
        {item.cover_image_path ? <a href={`#/turniri/${item.slug}`} className="turnir-news-image"><img src={item.cover_image_path} alt={`Plakat turnira ${item.title}`} loading="lazy"/></a> : <div className="turnir-news-image turnir-news-placeholder" aria-hidden="true"><span>🏹</span></div>}
        <div className="turnir-news-content">
          <span className="turnir-news-tag">{ongoing ? "TURNIR U TIJEKU" : "NAJAVA TURNIRA"}</span>
          <h3><a href={`#/turniri/${item.slug}`}>{item.title}</a></h3>
          <p className="turnir-news-meta">{date(item.start_at)} · {item.location_name}</p>
          {item.summary && <p className="turnir-news-summary">{item.summary}</p>}
          {!ongoing && <p className="turnir-news-count">Još {days} dana do početka</p>}
          <div className="turnir-news-actions"><a className="turnir-news-primary" href={`#/turniri/${item.slug}`}>Pročitaj više →</a>{item.invitation_path && <a className="turnir-news-secondary" href={item.invitation_path} target="_blank" rel="noreferrer">Poziv na turnir (PDF)</a>}</div>
        </div>
      </article>
    </div>
  </section>;
}
