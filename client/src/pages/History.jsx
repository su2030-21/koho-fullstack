import { useEffect, useState } from "react";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loader from "../components/Loader.jsx";
import { api } from "../services/api.js";

export default function History() {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.history().then((result) => setGames(result.games)).catch((loadError) => setError(loadError.message)).finally(() => setLoading(false));
  }, []);

  return (
    <main className="section page-section">
      <div className="page-heading"><div><div className="eyebrow">GAME HISTORY</div><h1>Past live sessions</h1><p>Completed leaderboards are loaded from your local MongoDB database.</p></div></div>
      <ErrorMessage message={error} />
      {loading ? <Loader label="Loading game history…" /> : (
        <div className="history-list">
          {games.map((game) => (
            <article className="history-card" key={game._id}>
              <div className="history-main"><span className="category-chip">Code {game.code}</span><h2>{game.quizTitle}</h2><p>{game.endedAt ? new Date(game.endedAt).toLocaleString() : "Completed game"}</p></div>
              <div className="history-winner"><small>Winner</small><strong>{game.players?.[0]?.name || "No players"}</strong><span>{game.players?.[0]?.score || 0} points</span></div>
              <div className="history-stats"><span>{game.players?.length || 0} players</span><span>{Math.max(0, (game.currentQuestionIndex || 0) + 1)} questions</span></div>
            </article>
          ))}
          {!games.length && <div className="empty-state"><h2>No completed games</h2><p>Host and finish a quiz to create your first history record.</p></div>}
        </div>
      )}
    </main>
  );
}
