import { randomUUID } from "node:crypto";
import { Quiz } from "../models/Quiz.js";
import { GameSession } from "../models/GameSession.js";
import { leaderboardFromPlayers, sanitizeQuestion, sanitizeQuizForPlayer } from "./quizUtils.js";

const games = new Map();

const safeReply = (reply, payload) => {
  if (typeof reply === "function") reply(payload);
};

const makeCode = () => String(Math.floor(100000 + Math.random() * 900000));

const publicPlayers = (game) =>
  [...game.players.values()].map((player) => ({
    playerToken: player.playerToken,
    name: player.name,
    score: player.score,
    correctAnswers: player.correctAnswers,
    connected: Boolean(player.socketId),
  }));

const lobbyPayload = (game) => ({
  code: game.code,
  quiz: sanitizeQuizForPlayer(game.quiz),
  players: publicPlayers(game),
  status: game.status,
});

async function persistPlayers(game, statusUpdates = {}) {
  try {
    await GameSession.findByIdAndUpdate(game.sessionId, {
      players: leaderboardFromPlayers(game.players),
      currentQuestionIndex: game.currentQuestionIndex,
      status: game.status,
      ...statusUpdates,
    });
  } catch (error) {
    console.error("[database] Could not persist game state:", error.message);
  }
}

function isHost(game, socket, hostToken) {
  return Boolean(game && game.hostToken === hostToken && game.hostSocketId === socket.id);
}

function clearGameTimer(game) {
  if (game.timerHandle) {
    clearTimeout(game.timerHandle);
    game.timerHandle = null;
  }
}

function emitLobby(io, game) {
  io.to(game.code).emit("lobby-updated", lobbyPayload(game));
}

function currentQuestionPayload(game) {
  if (game.phase !== "question" || game.currentQuestionIndex < 0) return null;
  const question = game.quiz.questions[game.currentQuestionIndex];
  return {
    question: sanitizeQuestion(question, game.currentQuestionIndex, game.quiz.questions.length),
    seconds: game.quiz.timer,
    startedAt: game.questionStartedAt,
  };
}

function currentResultPayload(game) {
  if (game.phase !== "results" || game.currentQuestionIndex < 0) return null;
  const question = game.quiz.questions[game.currentQuestionIndex];
  return {
    questionIndex: game.currentQuestionIndex,
    correctAnswer: question.correctAnswer,
    correctOption: question.options[question.correctAnswer],
    leaderboard: leaderboardFromPlayers(game.players),
    isLastQuestion: game.currentQuestionIndex >= game.quiz.questions.length - 1,
  };
}

async function finishGame(io, game) {
  if (game.phase === "finished") return;
  clearGameTimer(game);
  game.status = "completed";
  game.phase = "finished";
  const leaderboard = leaderboardFromPlayers(game.players);
  io.to(game.code).emit("game-finished", {
    code: game.code,
    quizTitle: game.quiz.title,
    leaderboard,
  });
  await persistPlayers(game, { status: "completed", endedAt: new Date() });
}

async function endQuestion(io, game) {
  if (game.phase !== "question") return;
  clearGameTimer(game);
  game.phase = "results";
  const question = game.quiz.questions[game.currentQuestionIndex];
  const leaderboard = leaderboardFromPlayers(game.players);
  io.to(game.code).emit("question-ended", {
    questionIndex: game.currentQuestionIndex,
    correctAnswer: question.correctAnswer,
    correctOption: question.options[question.correctAnswer],
    leaderboard,
    isLastQuestion: game.currentQuestionIndex >= game.quiz.questions.length - 1,
  });
  await persistPlayers(game);
}

function startQuestion(io, game, questionIndex) {
  clearGameTimer(game);
  game.currentQuestionIndex = questionIndex;
  game.phase = "question";
  game.questionStartedAt = Date.now();
  game.answers = new Set();

  const question = game.quiz.questions[questionIndex];
  for (const player of game.players.values()) player.answered = false;

  io.to(game.code).emit("question-started", {
    question: sanitizeQuestion(question, questionIndex, game.quiz.questions.length),
    seconds: game.quiz.timer,
    startedAt: game.questionStartedAt,
    totalPlayers: [...game.players.values()].filter((player) => player.socketId).length,
  });

  game.timerHandle = setTimeout(() => {
    void endQuestion(io, game);
  }, game.quiz.timer * 1000);
}

export function registerGameSocket(io) {
  io.on("connection", (socket) => {
    socket.on("create-game", async ({ quizId } = {}, reply) => {
      try {
        const quiz = await Quiz.findById(quizId).lean();
        if (!quiz) return safeReply(reply, { ok: false, error: "Quiz not found." });

        let code = makeCode();
        for (let attempt = 0; games.has(code) && attempt < 20; attempt += 1) code = makeCode();
        if (games.has(code)) return safeReply(reply, { ok: false, error: "Could not generate a unique game code." });

        const hostToken = randomUUID();
        const session = await GameSession.create({
          code,
          hostToken,
          quiz: quiz._id,
          quizTitle: quiz.title,
          status: "lobby",
          players: [],
        });

        const game = {
          code,
          hostToken,
          hostSocketId: socket.id,
          quiz,
          sessionId: session._id,
          status: "lobby",
          phase: "lobby",
          players: new Map(),
          currentQuestionIndex: -1,
          answers: new Set(),
          timerHandle: null,
          questionStartedAt: null,
        };
        games.set(code, game);
        socket.join(code);
        socket.data.hostCode = code;
        safeReply(reply, { ok: true, code, hostToken, game: lobbyPayload(game) });
      } catch (error) {
        console.error("[socket:create-game]", error);
        safeReply(reply, { ok: false, error: "Could not create the live game." });
      }
    });

    socket.on("host-reconnect", ({ code, hostToken } = {}, reply) => {
      const game = games.get(String(code || ""));
      if (!game || game.hostToken !== hostToken) {
        return safeReply(reply, { ok: false, error: "Host session was not found. Create a new live game." });
      }
      game.hostSocketId = socket.id;
      socket.data.hostCode = game.code;
      socket.join(game.code);
      safeReply(reply, {
        ok: true,
        game: lobbyPayload(game),
        phase: game.phase,
        currentQuestionIndex: game.currentQuestionIndex,
        leaderboard: leaderboardFromPlayers(game.players),
        currentQuestion: currentQuestionPayload(game),
        currentResult: currentResultPayload(game),
      });
    });

    socket.on("join-game", ({ code, name, playerToken } = {}, reply) => {
      const normalizedCode = String(code || "").trim();
      const game = games.get(normalizedCode);
      if (!game) return safeReply(reply, { ok: false, error: "Game code was not found or the server restarted." });
      if (game.status !== "lobby") return safeReply(reply, { ok: false, error: "This game has already started." });

      const safeName = String(name || "").trim().slice(0, 24);
      if (!safeName) return safeReply(reply, { ok: false, error: "Please enter your name." });

      let token = String(playerToken || "");
      let player = token ? game.players.get(token) : null;
      if (!player) {
        token = randomUUID();
        player = {
          playerToken: token,
          name: safeName,
          socketId: socket.id,
          score: 0,
          correctAnswers: 0,
          answered: false,
        };
        game.players.set(token, player);
      } else {
        player.name = safeName;
        player.socketId = socket.id;
      }

      socket.join(game.code);
      socket.data.gameCode = game.code;
      socket.data.playerToken = token;
      emitLobby(io, game);
      void persistPlayers(game);
      safeReply(reply, {
        ok: true,
        playerToken: token,
        game: lobbyPayload(game),
      });
    });

    socket.on("player-reconnect", ({ code, playerToken } = {}, reply) => {
      const game = games.get(String(code || ""));
      const player = game?.players.get(String(playerToken || ""));
      if (!game || !player) return safeReply(reply, { ok: false, error: "Player session not found." });

      player.socketId = socket.id;
      socket.join(game.code);
      socket.data.gameCode = game.code;
      socket.data.playerToken = player.playerToken;
      emitLobby(io, game);
      safeReply(reply, {
        ok: true,
        phase: game.phase,
        game: lobbyPayload(game),
        leaderboard: leaderboardFromPlayers(game.players),
        currentQuestion: currentQuestionPayload(game),
        currentResult: currentResultPayload(game),
      });
    });

    socket.on("start-game", ({ code, hostToken } = {}, reply) => {
      const game = games.get(String(code || ""));
      if (!isHost(game, socket, hostToken)) return safeReply(reply, { ok: false, error: "Only the host can start this game." });
      if (!game.players.size) return safeReply(reply, { ok: false, error: "At least one player must join before starting." });
      if (game.status !== "lobby") return safeReply(reply, { ok: false, error: "The game has already started." });

      game.status = "running";
      game.phase = "question";
      io.to(game.code).emit("game-started", { code: game.code, quiz: sanitizeQuizForPlayer(game.quiz) });
      startQuestion(io, game, 0);
      void persistPlayers(game, { status: "running", startedAt: new Date() });
      safeReply(reply, { ok: true });
    });

    socket.on("submit-answer", ({ code, playerToken, answerIndex } = {}, reply) => {
      const game = games.get(String(code || ""));
      const player = game?.players.get(String(playerToken || ""));
      if (!game || !player) return safeReply(reply, { ok: false, error: "Player or game not found." });
      if (game.phase !== "question") return safeReply(reply, { ok: false, error: "Answers are closed for this question." });
      if (player.answered || game.answers.has(player.playerToken)) return safeReply(reply, { ok: false, error: "You already answered this question." });

      const question = game.quiz.questions[game.currentQuestionIndex];
      const selected = Number(answerIndex);
      if (!Number.isInteger(selected) || selected < 0 || selected >= question.options.length) {
        return safeReply(reply, { ok: false, error: "Invalid answer option." });
      }

      player.answered = true;
      game.answers.add(player.playerToken);
      const correct = selected === question.correctAnswer;
      const elapsed = Math.max(0, Date.now() - game.questionStartedAt);
      const maxDuration = game.quiz.timer * 1000;
      const speedBonus = Math.max(0, Math.round(500 * (1 - elapsed / maxDuration)));
      const points = correct ? 500 + speedBonus : 0;
      if (correct) {
        player.score += points;
        player.correctAnswers += 1;
      }

      safeReply(reply, { ok: true, correct, points, score: player.score });
      socket.emit("answer-result", { correct, points, score: player.score });
      io.to(game.code).emit("answer-count", {
        answered: game.answers.size,
        total: [...game.players.values()].filter((item) => item.socketId).length,
      });

      const connectedPlayers = [...game.players.values()].filter((item) => item.socketId);
      if (connectedPlayers.length && connectedPlayers.every((item) => item.answered)) {
        setTimeout(() => void endQuestion(io, game), 450);
      }
    });

    socket.on("next-question", ({ code, hostToken } = {}, reply) => {
      const game = games.get(String(code || ""));
      if (!isHost(game, socket, hostToken)) return safeReply(reply, { ok: false, error: "Only the host can continue the game." });
      if (game.phase !== "results") return safeReply(reply, { ok: false, error: "Wait until the current question ends." });

      const nextIndex = game.currentQuestionIndex + 1;
      if (nextIndex >= game.quiz.questions.length) {
        void finishGame(io, game);
      } else {
        startQuestion(io, game, nextIndex);
      }
      safeReply(reply, { ok: true });
    });

    socket.on("finish-game", ({ code, hostToken } = {}, reply) => {
      const game = games.get(String(code || ""));
      if (!isHost(game, socket, hostToken)) return safeReply(reply, { ok: false, error: "Only the host can finish the game." });
      void finishGame(io, game);
      safeReply(reply, { ok: true });
    });

    socket.on("disconnect", () => {
      const code = socket.data.gameCode;
      const token = socket.data.playerToken;
      const game = games.get(code);
      const player = game?.players.get(token);
      if (player && player.socketId === socket.id) {
        player.socketId = null;
        emitLobby(io, game);
      }
    });
  });
}
