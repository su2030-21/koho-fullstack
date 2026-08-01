import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api.js";

export default function Home() {
  const [online, setOnline] = useState(null);

  useEffect(() => {
    api.health().then(() => setOnline(true)).catch(() => setOnline(false));
  }, []);

  return (
    <main>
      <section className="hero section">
        <div className="hero-copy">
          <div className="eyebrow">LIVE MULTIPLAYER QUIZZES</div>
          <h1>Turn every question into a shared moment.</h1>
          <p>Create a quiz, invite players with a six-digit code, score answers in real time, and save every result to MongoDB.</p>
          <div className="hero-actions">
            <Link className="button" to="/quizzes">Host a game</Link>
            <Link className="button secondary" to="/join">Join with code</Link>
          </div>
          <div className={`status-pill ${online === false ? "offline" : ""}`}>
            <span />{online === null ? "Checking backend…" : online ? "Backend and database ready" : "Backend is offline"}
          </div>
        </div>
        <div className="hero-visual" aria-label="Quiz leaderboard preview">
          <div className="floating-code"><small>GAME PIN</small><strong>482 931</strong></div>
          <div className="preview-card">
            <div className="preview-top"><span>Question 4 of 8</span><b>12s</b></div>
            <h3>Which planet is known as the Red Planet?</h3>
            <div className="preview-options"><span>Mars</span><span>Venus</span><span>Jupiter</span><span>Mercury</span></div>
          </div>
          <div className="mini-score"><b>+860</b><span>Fast and correct!</span></div>
        </div>
      </section>

      <section className="section feature-section">
        <div className="section-heading"><div className="eyebrow">COMPLETE WORKFLOW</div><h2>Everything needed for a working quiz room</h2></div>
        <div className="feature-grid">
          <article><span>01</span><h3>Build and save</h3><p>Create custom questions or use the starter quizzes stored in MongoDB.</p></article>
          <article><span>02</span><h3>Play together</h3><p>Socket.IO keeps the host, players, timers, answer counts, and scores synchronized.</p></article>
          <article><span>03</span><h3>Review results</h3><p>Completed sessions and leaderboards are persisted for later review.</p></article>
        </div>
      </section>
    </main>
  );
}
