import { createFileRoute } from "@tanstack/react-router";

import { ExamsPage } from "@/lib/academy-pages";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/exams/")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — Examens blancs", "Quatre examens de synthèse en cybersécurité, avec meilleur score et récompenses XP.") }),
  component: ExamsPage,
});