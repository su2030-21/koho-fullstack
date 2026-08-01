export default function Leaderboard({ players = [], compact = false }) {
  if (!players.length) return <p className="muted">No scores yet.</p>;
  return (
    <div className={`leaderboard ${compact ? "compact" : ""}`}>
      {players.map((player, index) => (
        <div className="leader-row" key={player.playerToken || `${player.name}-${index}`}>
          <span className="rank">{index + 1}</span>
          <span className="player-name">{player.name}</span>
          <span className="correct-count">{player.correctAnswers || 0} correct</span>
          <strong>{player.score || 0}</strong>
        </div>
      ))}
    </div>
  );
}
