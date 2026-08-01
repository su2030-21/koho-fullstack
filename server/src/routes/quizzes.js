import { Router } from "express";
import { Quiz } from "../models/Quiz.js";

export const quizzesRouter = Router();

quizzesRouter.get("/", async (_request, response, next) => {
  try {
    const quizzes = await Quiz.find().sort({ isTemplate: -1, updatedAt: -1 }).lean();
    response.json({ ok: true, quizzes });
  } catch (error) {
    next(error);
  }
});

quizzesRouter.get("/:id", async (request, response, next) => {
  try {
    const quiz = await Quiz.findById(request.params.id).lean();
    if (!quiz) return response.status(404).json({ ok: false, error: "Quiz not found." });
    response.json({ ok: true, quiz });
  } catch (error) {
    next(error);
  }
});

quizzesRouter.post("/", async (request, response, next) => {
  try {
    const quiz = await Quiz.create({
      title: request.body.title,
      description: request.body.description || "",
      category: request.body.category || "General",
      timer: Number(request.body.timer || 20),
      questions: request.body.questions,
      isTemplate: false,
    });
    response.status(201).json({ ok: true, quiz });
  } catch (error) {
    next(error);
  }
});

quizzesRouter.put("/:id", async (request, response, next) => {
  try {
    const quiz = await Quiz.findById(request.params.id);
    if (!quiz) return response.status(404).json({ ok: false, error: "Quiz not found." });
    if (quiz.isTemplate) return response.status(403).json({ ok: false, error: "Template quizzes cannot be edited." });

    quiz.title = request.body.title;
    quiz.description = request.body.description || "";
    quiz.category = request.body.category || "General";
    quiz.timer = Number(request.body.timer || 20);
    quiz.questions = request.body.questions;
    await quiz.save();
    response.json({ ok: true, quiz });
  } catch (error) {
    next(error);
  }
});

quizzesRouter.delete("/:id", async (request, response, next) => {
  try {
    const quiz = await Quiz.findById(request.params.id);
    if (!quiz) return response.status(404).json({ ok: false, error: "Quiz not found." });
    if (quiz.isTemplate) return response.status(403).json({ ok: false, error: "Template quizzes cannot be deleted." });
    await quiz.deleteOne();
    response.json({ ok: true });
  } catch (error) {
    next(error);
  }
});
