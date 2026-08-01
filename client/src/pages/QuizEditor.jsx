import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loader from "../components/Loader.jsx";
import { api } from "../services/api.js";
import { emitWithReply } from "../services/socket.js";

const blankQuestion = () => ({ text: "", options: ["", "", "", ""], correctAnswer: 0 });

export default function QuizEditor() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(quizId);
  const [form, setForm] = useState({ title: "", description: "", category: "General", timer: 20, questions: [blankQuestion()] });
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!quizId) return;
    api.getQuiz(quizId)
      .then(({ quiz }) => {
        if (quiz.isTemplate) throw new Error("Starter quizzes cannot be edited. Duplicate the questions into a new quiz instead.");
        setForm({
          title: quiz.title,
          description: quiz.description || "",
          category: quiz.category || "General",
          timer: quiz.timer,
          questions: quiz.questions.map((question) => ({ text: question.text, options: [...question.options], correctAnswer: question.correctAnswer })),
        });
      })
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, [quizId]);

  const updateQuestion = (questionIndex, patch) => {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, index) => index === questionIndex ? { ...question, ...patch } : question),
    }));
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    const options = [...form.questions[questionIndex].options];
    options[optionIndex] = value;
    updateQuestion(questionIndex, { options });
  };

  const addOption = (questionIndex) => {
    const question = form.questions[questionIndex];
    if (question.options.length >= 6) return;
    updateQuestion(questionIndex, { options: [...question.options, ""] });
  };

  const removeOption = (questionIndex, optionIndex) => {
    const question = form.questions[questionIndex];
    if (question.options.length <= 2) return;
    const options = question.options.filter((_, index) => index !== optionIndex);
    let correctAnswer = question.correctAnswer;
    if (correctAnswer === optionIndex) correctAnswer = 0;
    else if (correctAnswer > optionIndex) correctAnswer -= 1;
    updateQuestion(questionIndex, { options, correctAnswer });
  };

  const validate = () => {
    if (!form.title.trim()) return "Enter a quiz title.";
    if (!form.questions.length) return "Add at least one question.";
    for (let index = 0; index < form.questions.length; index += 1) {
      const question = form.questions[index];
      if (!question.text.trim()) return `Question ${index + 1} needs text.`;
      if (question.options.some((option) => !option.trim())) return `Complete every option in question ${index + 1}.`;
      if (new Set(question.options.map((option) => option.trim().toLowerCase())).size !== question.options.length) return `Question ${index + 1} has duplicate options.`;
    }
    return "";
  };

  const save = async (launch = false) => {
    const validationError = validate();
    if (validationError) return setError(validationError);
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        timer: Number(form.timer),
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category.trim() || "General",
        questions: form.questions.map((question) => ({
          text: question.text.trim(),
          options: question.options.map((option) => option.trim()),
          correctAnswer: Number(question.correctAnswer),
        })),
      };
      const result = editing ? await api.updateQuiz(quizId, payload) : await api.createQuiz(payload);
      if (!launch) return navigate("/quizzes");

      const gameResult = await emitWithReply("create-game", { quizId: result.quiz._id });
      if (!gameResult.ok) throw new Error(gameResult.error || "Quiz saved, but the live game could not start.");
      sessionStorage.setItem("koho-host-session", JSON.stringify({ code: gameResult.code, hostToken: gameResult.hostToken }));
      navigate("/host");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <main className="section page-section"><Loader label="Loading quiz…" /></main>;

  return (
    <main className="section page-section editor-page">
      <div className="page-heading">
        <div><div className="eyebrow">{editing ? "EDIT QUIZ" : "QUIZ BUILDER"}</div><h1>{editing ? "Improve your quiz" : "Create a new challenge"}</h1><p>Mark the correct option for each question. Changes are stored in MongoDB.</p></div>
      </div>
      <ErrorMessage message={error} />
      <section className="editor-card quiz-details">
        <label>Quiz title<input maxLength="120" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Example: Java Fundamentals" /></label>
        <label>Description<textarea maxLength="300" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What will players learn or test?" /></label>
        <div className="form-row">
          <label>Category<input maxLength="60" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label>
          <label>Seconds per question<input type="number" min="5" max="120" value={form.timer} onChange={(event) => setForm({ ...form, timer: event.target.value })} /></label>
        </div>
      </section>

      <div className="question-list">
        {form.questions.map((question, questionIndex) => (
          <section className="editor-card question-editor" key={questionIndex}>
            <div className="question-title-row"><span>Question {questionIndex + 1}</span>{form.questions.length > 1 && <button className="icon-button danger" onClick={() => setForm({ ...form, questions: form.questions.filter((_, index) => index !== questionIndex) })}>Remove</button>}</div>
            <textarea className="question-input" value={question.text} onChange={(event) => updateQuestion(questionIndex, { text: event.target.value })} placeholder="Write the question" />
            <div className="option-editor-grid">
              {question.options.map((option, optionIndex) => (
                <div className={`option-editor ${question.correctAnswer === optionIndex ? "correct" : ""}`} key={optionIndex}>
                  <input type="radio" name={`correct-${questionIndex}`} checked={question.correctAnswer === optionIndex} onChange={() => updateQuestion(questionIndex, { correctAnswer: optionIndex })} aria-label={`Mark option ${optionIndex + 1} correct`} />
                  <input value={option} onChange={(event) => updateOption(questionIndex, optionIndex, event.target.value)} placeholder={`Option ${optionIndex + 1}`} />
                  {question.options.length > 2 && <button className="remove-option" onClick={() => removeOption(questionIndex, optionIndex)} aria-label={`Remove option ${optionIndex + 1}`}>×</button>}
                </div>
              ))}
            </div>
            {question.options.length < 6 && <button className="text-button" onClick={() => addOption(questionIndex)}>+ Add option</button>}
          </section>
        ))}
      </div>

      <button className="add-question" onClick={() => setForm({ ...form, questions: [...form.questions, blankQuestion()] })}>+ Add another question</button>
      <div className="sticky-actions">
        <button className="button ghost" disabled={saving} onClick={() => navigate("/quizzes")}>Cancel</button>
        <button className="button secondary" disabled={saving} onClick={() => save(false)}>{saving ? "Saving…" : "Save quiz"}</button>
        <button className="button" disabled={saving} onClick={() => save(true)}>{saving ? "Starting…" : "Save and host"}</button>
      </div>
    </main>
  );
}
