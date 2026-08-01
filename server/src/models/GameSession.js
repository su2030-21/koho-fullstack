import mongoose from "mongoose";

const playerSchema = new mongoose.Schema(
  {
    playerToken: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    score: { type: Number, default: 0 },
    correctAnswers: { type: Number, default: 0 },
  },
  { _id: false },
);

const gameSessionSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, index: true },
    hostToken: { type: String, required: true },
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true },
    quizTitle: { type: String, required: true },
    status: {
      type: String,
      enum: ["lobby", "running", "completed", "abandoned"],
      default: "lobby",
    },
    currentQuestionIndex: { type: Number, default: -1 },
    players: { type: [playerSchema], default: [] },
    startedAt: Date,
    endedAt: Date,
  },
  { timestamps: true },
);

export const GameSession = mongoose.model("GameSession", gameSessionSchema);
