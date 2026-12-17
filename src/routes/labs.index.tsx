import { createFileRoute } from "@tanstack/react-router";

import { LabsPage } from "@/lib/academy-pages";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/labs/")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — Laboratoires", "Catalogue des 41 laboratoires pratiques de cybersécurité ISTA.") }),
  component: LabsRoute,
});

function LabsRoute() {
  const { q, difficulty } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <LabsPage
      q={q}
      difficulty={difficulty}
      onSearch={(value) => navigate({ search: (previous) => ({ ...previous, q: value }) })}
      onDifficulty={(value) => navigate({ search: (previous) => ({ ...previous, difficulty: value }) })}
    />
  );
}