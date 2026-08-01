import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (options) => Array.isArray(options) && options.length >= 2 && options.length <= 6,
        message: "Each question must have between 2 and 6 options.",
      },
    },
    correctAnswer: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const quizSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
    category: { type: String, default: "General", trim: true, maxlength: 60 },
    timer: { type: Number, default: 20, min: 5, max: 120 },
    questions: {
      type: [questionSchema],
      required: true,
      validate: {
        validator: (questions) => Array.isArray(questions) && questions.length > 0,
        message: "A quiz needs at least one question.",
      },
    },
    isTemplate: { type: Boolean, default: false },
  },
  { timestamps: true },
);

quizSchema.pre("validate", function validateCorrectAnswer(next) {
  for (const question of this.questions || []) {
    if (question.correctAnswer >= question.options.length) {
      return next(new Error("A correct-answer index is outside the options list."));
    }
  }
  next();
});

export const Quiz = mongoose.model("Quiz", quizSchema);
