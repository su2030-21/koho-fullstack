import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage.jsx";
import { emitWithReply } from "../services/socket.js";

export default function JoinGame() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const join = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    const result = await emitWithReply("join-game", { code: code.trim(), name: name.trim() });
    setLoading(false);
    if (!result.ok) return setError(result.error || "Could not join the game.");
    sessionStorage.setItem("koho-player-session", JSON.stringify({ code: code.trim(), name: name.trim(), playerToken: result.playerToken }));
    navigate("/play");
  };

  return (
    <main className="section join-section">
      <section className="join-panel">
        <div className="join-art"><span>◆</span><span>●</span><span>▲</span><strong>Ready?</strong></div>
        <form className="join-form" onSubmit={join}>
          <div className="eyebrow">ENTER A LIVE ROOM</div>
          <h1>Join the game</h1>
          <p>Ask the host for the six-digit game code.</p>
          <label>Game code<input className="code-input" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="000000" required /></label>
          <label>Your name<input maxLength="24" value={name} onChange={(event) => setName(event.target.value)} placeholder="Player name" required /></label>
          <ErrorMessage message={error} />
          <button className="button wide" disabled={loading || code.length !== 6}>{loading ? "Joining…" : "Enter game"}</button>
        </form>
      </section>
    </main>
  );
}
