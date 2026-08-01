import { Router } from "express";
import { GameSession } from "../models/GameSession.js";

export const historyRouter = Router();

historyRouter.get("/", async (_request, response, next) => {
  try {
    const games = await GameSession.find({ status: "completed" })
      .sort({ endedAt: -1 })
      .limit(50)
      .lean();
    response.json({ ok: true, games });
  } catch (error) {
    next(error);
  }
});
