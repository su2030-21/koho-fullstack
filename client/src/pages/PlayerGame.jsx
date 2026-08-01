import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Countdown from "../components/Countdown.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Leaderboard from "../components/Leaderboard.jsx";
import { emitWithReply, socket } from "../services/socket.js";

function getPlayerSession() {
  try {
    return JSON.parse(sessionStorage.getItem("koho-player-session"));
  } catch {
    return null;
  }
}

export default function PlayerGame() {
  const navigate = useNavigate();
  const session = useMemo(getPlayerSession, []);
  const [phase, setPhase] = useState("connecting");
  const [question, setQuestion] = useState(null);
  const [startedAt, setStartedAt] = useState(0);
  const [seconds, setSeconds] = useState(20);
  const [selected, setSelected] = useState(null);
  const [answerResult, setAnswerResult] = useState(null);
  const [questionResult, setQuestionResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session?.code || !session?.playerToken) {
      setPhase("missing");
      return undefined;
    }

    const onGameStarted = () => setPhase("waiting-question");
    const onQuestionStarted = ({ question: activeQuestion, seconds: duration, startedAt: start }) => {
      setQuestion(activeQuestion);
      setSeconds(duration);
      setStartedAt(start);
      setSelected(null);
      setAnswerResult(null);
      setQuestionResult(null);
      setPhase("question");
    };
    const onQuestionEnded = (payload) => {
      setQuestionResult(payload);
      setLeaderboard(payload.leaderboard || []);
      setPhase("results");
    };
    const onFinished = (payload) => {
      setLeaderboard(payload.leaderboard || []);
      setPhase("finished");
    };

    socket.on("game-started", onGameStarted);
    socket.on("question-started", onQuestionStarted);
    socket.on("question-ended", onQuestionEnded);
    socket.on("game-finished", onFinished);

    emitWithReply("player-reconnect", session).then((response) => {
      if (!response.ok) {
        setError(response.error);
        setPhase("missing");
        return;
      }
      setLeaderboard(response.leaderboard || []);
      if (response.phase === "question" && response.currentQuestion) {
        setQuestion(response.currentQuestion.question);
        setStartedAt(response.currentQuestion.startedAt);
        setSeconds(response.currentQuestion.seconds);
        setPhase("question");
      } else if (response.phase === "results" && response.currentResult) {
        setQuestionResult(response.currentResult);
        setLeaderboard(response.currentResult.leaderboard || []);
        setPhase("results");
      } else if (response.phase === "finished") {
        setPhase("finished");
      } else {
        setPhase("lobby");
      }
    });

    return () => {
      socket.off("game-started", onGameStarted);
      socket.off("question-started", onQuestionStarted);
      socket.off("question-ended", onQuestionEnded);
      socket.off("game-finished", onFinished);
    };
  }, [session?.code, session?.playerToken]);

  const answer = async (answerIndex) => {
    if (selected !== null || phase !== "question") return;
    setSelected(answerIndex);
    setError("");
    const response = await emitWithReply("submit-answer", { ...session, answerIndex });
    if (!response.ok) {
      setSelected(null);
      return setError(response.error);
    }
    setAnswerResult({ correct: response.correct, points: response.points, score: response.score });
  };

  if (phase === "connecting") return <main className="player-screen center-screen"><div className="game-message"><div className="spinner light" /><h1>Joining room…</h1></div></main>;
  if (phase === "missing") return <main className="player-screen center-screen"><div className="game-message"><h1>Player session unavailable</h1><ErrorMessage message={error || "Join with a new game code."} /><button className="button light-button" onClick={() => navigate("/join")}>Join a game</button></div></main>;

  return (
    <main className="player-screen">
      <header className="player-header"><div className="game-brand"><span>K</span>Koho</div><div><strong>{session.name}</strong><small>Room {session.code}</small></div></header>

      {(phase === "lobby" || phase === "waiting-question") && <section className="player-wait"><div className="pulse-orbit"><span>K</span></div><h1>You’re in!</h1><p>{phase === "lobby" ? "Waiting for the host to start the game." : "The next question is about to appear."}</p></section>}

      {phase === "question" && question && (
        <section className="player-question">
          <div className="mobile-progress"><span>{question.index + 1} / {question.total}</span><Countdown startedAt={startedAt} seconds={seconds} /></div>
          <h1>{question.text}</h1>
          <div className="player-options">
            {question.options.map((option, index) => <button className={`player-option option-${index} ${selected === index ? "selected" : ""}`} disabled={selected !== null} key={option} onClick={() => answer(index)}><span>{["▲", "◆", "●", "■", "★", "⬟"][index]}</span>{option}</button>)}
          </div>
          <ErrorMessage message={error} />
          {answerResult && <div className={`answer-toast ${answerResult.correct ? "correct" : "wrong"}`}><strong>{answerResult.correct ? `Correct! +${answerResult.points}` : "Answer submitted"}</strong><span>Your score: {answerResult.score}</span></div>}
        </section>
      )}

      {phase === "results" && questionResult && (
        <section className="player-result">
          <div className="result-icon">{answerResult?.correct ? "✓" : "•"}</div>
          <div className="eyebrow light">CORRECT ANSWER</div><h1>{questionResult.correctOption}</h1>
          {answerResult && <p>{answerResult.correct ? `You earned ${answerResult.points} points.` : "No points this round—keep going."}</p>}
          <h2>Leaderboard</h2><Leaderboard players={leaderboard.slice(0, 5)} compact />
          <div className="waiting-next">Waiting for the host…</div>
        </section>
      )}

      {phase === "finished" && (
        <section className="player-result final-player"><div className="result-icon">🏁</div><div className="eyebrow light">GAME COMPLETE</div><h1>Final scores</h1><Leaderboard players={leaderboard} /><button className="button light-button" onClick={() => navigate("/join")}>Join another game</button></section>
      )}
    </main>
  );
}
