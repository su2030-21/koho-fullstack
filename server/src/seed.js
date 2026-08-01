import "dotenv/config";
import { connectDatabase, disconnectDatabase } from "./services/database.js";
import { Quiz } from "./models/Quiz.js";
import { sampleQuizzes } from "./seedData.js";

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/koho";

try {
  await connectDatabase(uri);
  for (const quiz of sampleQuizzes) {
    await Quiz.findOneAndUpdate(
      { title: quiz.title, isTemplate: true },
      quiz,
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  console.log(`[seed] Added or updated ${sampleQuizzes.length} sample quizzes.`);
} catch (error) {
  console.error("[seed] Failed:", error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
