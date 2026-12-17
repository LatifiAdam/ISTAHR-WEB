import { createFileRoute } from "@tanstack/react-router";

import { QuizzesPage } from "@/lib/academy-pages";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/quizzes/")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — QCM thématiques", "QCM de cybersécurité avec corrections immédiates et progression enregistrée localement.") }),
  component: QuizzesPage,
});