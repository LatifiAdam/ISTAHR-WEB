import { createFileRoute } from "@tanstack/react-router";

import { QuizSessionPage } from "@/lib/quiz-session";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/quizzes/$quizId")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — Session QCM", "Évaluez vos acquis et consultez les corrections détaillées de la session.") }),
  component: QuizRoute,
});

function QuizRoute() {
  const { quizId } = Route.useParams();
  return <QuizSessionPage quizId={quizId} />;
}