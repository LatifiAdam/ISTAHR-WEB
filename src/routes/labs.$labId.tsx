import { createFileRoute } from "@tanstack/react-router";

import { LabPage } from "@/lib/lab-page";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/labs/$labId")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — Laboratoire", "Cours et laboratoire de cybersécurité en environnement pédagogique simulé.") }),
  component: LabDetailRoute,
});

function LabDetailRoute() {
  const { labId } = Route.useParams();
  return <LabPage labId={labId} />;
}