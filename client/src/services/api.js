const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";

async function request(path, options = {}) {
  const response = await fetch(`${SERVER_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({ ok: false, error: "The server returned invalid data." }));
  if (!response.ok || data.ok === false) throw new Error(data.error || `Request failed with status ${response.status}.`);
  return data;
}

export const api = {
  health: () => request("/api/health"),
  listQuizzes: () => request("/api/quizzes"),
  getQuiz: (id) => request(`/api/quizzes/${id}`),
  createQuiz: (quiz) => request("/api/quizzes", { method: "POST", body: JSON.stringify(quiz) }),
  updateQuiz: (id, quiz) => request(`/api/quizzes/${id}`, { method: "PUT", body: JSON.stringify(quiz) }),
  deleteQuiz: (id) => request(`/api/quizzes/${id}`, { method: "DELETE" }),
  history: () => request("/api/history"),
};

export { SERVER_URL };
