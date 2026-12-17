import { createFileRoute } from "@tanstack/react-router";

import { ExamSessionPage } from "@/lib/quiz-session";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/exams/$examId")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — Examen blanc", "Examen de synthèse de cybersécurité et correction complète.") }),
  component: ExamRoute,
});

function ExamRoute() {
  const { examId } = Route.useParams();
  return <ExamSessionPage examId={examId} />;
}