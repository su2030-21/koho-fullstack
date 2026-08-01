export function sanitizeQuizForPlayer(quiz) {
  return {
    id: String(quiz._id || quiz.id),
    title: quiz.title,
    description: quiz.description,
    category: quiz.category,
    timer: quiz.timer,
    questionCount: quiz.questions.length,
  };
}

export function sanitizeQuestion(question, index, total) {
  return {
    index,
    total,
    text: question.text,
    options: question.options,
  };
}

export function leaderboardFromPlayers(players) {
  return [...players.values()]
    .map(({ playerToken, name, score, correctAnswers }) => ({
      playerToken,
      name,
      score,
      correctAnswers,
    }))
    .sort((a, b) => b.score - a.score || b.correctAnswers - a.correctAnswers || a.name.localeCompare(b.name));
}
