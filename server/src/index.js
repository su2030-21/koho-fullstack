import "dotenv/config";
import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { connectDatabase } from "./services/database.js";
import { registerGameSocket } from "./services/gameSocket.js";
import { quizzesRouter } from "./routes/quizzes.js";
import { historyRouter } from "./routes/history.js";
import { Quiz } from "./models/Quiz.js";
import { sampleQuizzes } from "./seedData.js";

const PORT = Number(process.env.PORT || 3001);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/koho";

await connectDatabase(MONGODB_URI);

if ((await Quiz.countDocuments()) === 0) {
  await Quiz.insertMany(sampleQuizzes);
  console.log("[database] Inserted starter quizzes.");
}

const app = express();
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_request, response) => {
  response.json({ ok: true, service: "Koho API", database: "MongoDB" });
});
app.get("/api/health", (_request, response) => {
  response.json({ ok: true, service: "Koho API", timestamp: new Date().toISOString() });
});
app.use("/api/quizzes", quizzesRouter);
app.use("/api/history", historyRouter);

app.use((error, _request, response, _next) => {
  console.error(error);
  if (error.name === "ValidationError") {
    return response.status(400).json({ ok: false, error: Object.values(error.errors).map((item) => item.message).join(" ") });
  }
  if (error.name === "CastError") return response.status(400).json({ ok: false, error: "Invalid identifier." });
  response.status(500).json({ ok: false, error: "The server could not complete this request." });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_URL, methods: ["GET", "POST"], credentials: true },
});
registerGameSocket(io);

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`[server] Koho running at http://localhost:${PORT}`);
});
