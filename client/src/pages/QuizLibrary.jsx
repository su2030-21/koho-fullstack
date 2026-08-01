import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loader from "../components/Loader.jsx";
import { api } from "../services/api.js";
import { emitWithReply } from "../services/socket.js";

export default function QuizLibrary() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api.listQuizzes();
      setQuizzes(result.quizzes);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const hostQuiz = async (quiz) => {
    setBusyId(quiz._id);
    setError("");
    const result = await emitWithReply("create-game", { quizId: quiz._id });
    setBusyId("");
    if (!result.ok) return setError(result.error || "Could not create the game.");
    sessionStorage.setItem("koho-host-session", JSON.stringify({ code: result.code, hostToken: result.hostToken }));
    navigate("/host");
  };

  const removeQuiz = async (quiz) => {
    if (!window.confirm(`Delete “${quiz.title}”?`)) return;
    setBusyId(quiz._id);
    setError("");
    try {
      await api.deleteQuiz(quiz._id);
      setQuizzes((items) => items.filter((item) => item._id !== quiz._id));
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <main className="section page-section">
      <div className="page-heading">
        <div><div className="eyebrow">QUIZ LIBRARY</div><h1>Choose what to play</h1><p>Host a starter quiz or create your own reusable question set.</p></div>
        <Link className="button" to="/quizzes/new">+ New quiz</Link>
      </div>
      <ErrorMessage message={error} />
      {loading ? <Loader label="Loading quizzes from MongoDB…" /> : (
        <div className="quiz-grid">
          {quizzes.map((quiz) => (
            <article className="quiz-card" key={quiz._id}>
              <div className="quiz-card-top">
                <span className="category-chip">{quiz.category}</span>
                {quiz.isTemplate && <span className="template-chip">Starter</span>}
              </div>
              <h2>{quiz.title}</h2>
              <p>{quiz.description || "A custom Koho quiz."}</p>
              <div className="quiz-meta"><span>{quiz.questions.length} questions</span><span>{quiz.timer}s each</span></div>
              <div className="card-actions">
                <button disabled={busyId === quiz._id} onClick={() => hostQuiz(quiz)}>{busyId === quiz._id ? "Opening…" : "Host live"}</button>
                {!quiz.isTemplate && <Link className="text-button" to={`/quizzes/${quiz._id}/edit`}>Edit</Link>}
                {!quiz.isTemplate && <button className="text-button danger" disabled={busyId === quiz._id} onClick={() => removeQuiz(quiz)}>Delete</button>}
              </div>
            </article>
          ))}
          {!quizzes.length && <div className="empty-state"><h2>No quizzes yet</h2><p>Create your first quiz to begin.</p></div>}
        </div>
      )}
    </main>
  );
}
