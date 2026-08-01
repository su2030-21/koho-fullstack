import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import QuizLibrary from "./pages/QuizLibrary.jsx";
import QuizEditor from "./pages/QuizEditor.jsx";
import JoinGame from "./pages/JoinGame.jsx";
import HostGame from "./pages/HostGame.jsx";
import PlayerGame from "./pages/PlayerGame.jsx";
import History from "./pages/History.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/quizzes" element={<QuizLibrary />} />
        <Route path="/quizzes/new" element={<QuizEditor />} />
        <Route path="/quizzes/:quizId/edit" element={<QuizEditor />} />
        <Route path="/join" element={<JoinGame />} />
        <Route path="/history" element={<History />} />
      </Route>
      <Route path="/host" element={<HostGame />} />
      <Route path="/play" element={<PlayerGame />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
