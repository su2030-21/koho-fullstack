import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Countdown from "../components/Countdown.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Leaderboard from "../components/Leaderboard.jsx";
import { emitWithReply, socket } from "../services/socket.js";

function getHostSession() {
  try {
    return JSON.parse(sessionStorage.getItem("koho-host-session"));
  } catch {
    return null;
  }
}

export default function HostGame() {
  const navigate = useNavigate();
  const session = useMemo(getHostSession, []);
  const [phase, setPhase] = useState("connecting");
  const [game, setGame] = useState(null);
  const [players, setPlayers] = useState([]);
  const [question, setQuestion] = useState(null);
  const [startedAt, setStartedAt] = useState(0);
  const [seconds, setSeconds] = useState(20);
  const [answerCount, setAnswerCount] = useState({ answered: 0, total: 0 });
  const [result, setResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session?.code || !session?.hostToken) {
      setPhase("missing");
      return undefined;
    }

    const onLobby = (payload) => {
      setGame(payload);
      setPlayers(payload.players || []);
      if (payload.status === "lobby") setPhase("lobby");
    };
    const onGameStarted = () => setPhase("question");
    const onQuestionStarted = ({ question: activeQuestion, seconds: duration, startedAt: start, totalPlayers = 0 }) => {
      setQuestion(activeQuestion);
      setSeconds(duration);
      setStartedAt(start);
      setAnswerCount({ answered: 0, total: totalPlayers });
      setResult(null);
      setPhase("question");
    };
    const onAnswerCount = (counts) => setAnswerCount(counts);
    const onQuestionEnded = (payload) => {
      setResult(payload);
      setLeaderboard(payload.leaderboard || []);
      setPhase("results");
    };
    const onFinished = (payload) => {
      setLeaderboard(payload.leaderboard || []);
      setPhase("finished");
    };

    socket.on("lobby-updated", onLobby);
    socket.on("game-started", onGameStarted);
    socket.on("question-started", onQuestionStarted);
    socket.on("answer-count", onAnswerCount);
    socket.on("question-ended", onQuestionEnded);
    socket.on("game-finished", onFinished);

    emitWithReply("host-reconnect", session).then((response) => {
      if (!response.ok) {
        setError(response.error);
        setPhase("missing");
        return;
      }
      setGame(response.game);
      setPlayers(response.game.players || []);
      setLeaderboard(response.leaderboard || []);
      setPhase(response.phase || "lobby");
      if (response.currentQuestion) {
        setQuestion(response.currentQuestion.question);
        setStartedAt(response.currentQuestion.startedAt);
        setSeconds(response.currentQuestion.seconds);
      }
      if (response.currentResult) {
        setResult(response.currentResult);
        setLeaderboard(response.currentResult.leaderboard || []);
      }
    });

    return () => {
      socket.off("lobby-updated", onLobby);
      socket.off("game-started", onGameStarted);
      socket.off("question-started", onQuestionStarted);
      socket.off("answer-count", onAnswerCount);
      socket.off("question-ended", onQuestionEnded);
      socket.off("game-finished", onFinished);
    };
  }, [session?.code, session?.hostToken]);

  const start = async () => {
    setBusy(true);
    setError("");
    const response = await emitWithReply("start-game", session);
    setBusy(false);
    if (!response.ok) setError(response.error);
  };

  const next = async () => {
    setBusy(true);
    setError("");
    const response = await emitWithReply("next-question", session);
    setBusy(false);
    if (!response.ok) setError(response.error);
  };

  if (phase === "connecting") return <main className="game-screen center-screen"><div className="game-message"><div className="spinner light" /><h1>Connecting host…</h1></div></main>;
  if (phase === "missing") return <main className="game-screen center-screen"><div className="game-message"><h1>Host room unavailable</h1><ErrorMessage message={error || "Open a quiz from the library to create a new room."} /><button className="button light-button" onClick={() => navigate("/quizzes")}>Open quiz library</button></div></main>;

  return (
    <main className="game-screen host-screen">
      <header className="game-header">
        <div className="game-brand"><span>K</span>Koho</div>
        <div className="room-code"><small>JOIN AT /join · CODE</small><strong>{session.code}</strong></div>
        <button className="quit-button" onClick={() => navigate("/")}>Exit</button>
      </header>

      {phase === "lobby" && (
        <section className="lobby-layout">
          <div className="lobby-main">
            <div className="eyebrow light">LIVE LOBBY</div>
            <h1>{game?.quiz?.title}</h1>
            <p>{game?.quiz?.questionCount} questions · {game?.quiz?.timer} seconds each</p>
            <div className="giant-code">{session.code}</div>
            <button className="button start-button" disabled={busy || !players.length} onClick={start}>{busy ? "Starting…" : players.length ? "Start game" : "Waiting for players"}</button>
            <ErrorMessage message={error} />
          </div>
          <aside className="player-panel">
            <div className="panel-title"><h2>Players</h2><span>{players.length}</span></div>
            <div className="player-cloud">
              {players.map((player) => <div className={`player-chip ${player.connected ? "" : "disconnected"}`} key={player.playerToken}><span>{player.name.slice(0, 1).toUpperCase()}</span>{player.name}</div>)}
              {!players.length && <p>Players will appear here after joining.</p>}
            </div>
          </aside>
        </section>
      )}

      {phase === "question" && question && (
        <section className="question-stage host-question">
          <div className="question-progress"><span>Question {question.index + 1} / {question.total}</span><span>{answerCount.answered} / {answerCount.total} answered</span></div>
          <Countdown startedAt={startedAt} seconds={seconds} />
          <h1>{question.text}</h1>
          <div className="live-option-grid">
            {question.options.map((option, index) => <div className={`live-option option-${index}`} key={option}><span>{["▲", "◆", "●", "■", "★", "⬟"][index]}</span>{option}</div>)}
          </div>
        </section>
      )}

      {phase === "results" && result && (
        <section className="results-stage">
          <div className="answer-reveal"><div className="eyebrow light">CORRECT ANSWER</div><h1>{result.correctOption}</h1></div>
          <div className="results-grid">
            <div><h2>Live leaderboard</h2><Leaderboard players={leaderboard} /></div>
            <div className="continue-card"><span>{result.isLastQuestion ? "🏁" : "→"}</span><h2>{result.isLastQuestion ? "Final answer locked" : "Ready for the next one?"}</h2><button className="button start-button" disabled={busy} onClick={next}>{busy ? "Continuing…" : result.isLastQuestion ? "Show final leaderboard" : "Next question"}</button><ErrorMessage message={error} /></div>
          </div>
        </section>
      )}

      {phase === "finished" && (
        <section className="final-stage">
          <div className="eyebrow light">GAME COMPLETE</div><h1>Final leaderboard</h1><p>The result has been saved to MongoDB.</p>
          <div className="final-leaderboard"><Leaderboard players={leaderboard} /></div>
          <div className="final-actions"><button className="button light-button" onClick={() => navigate("/history")}>View game history</button><button className="button outline-light" onClick={() => navigate("/quizzes")}>Host another quiz</button></div>
        </section>
      )}
    </main>
  );
}
