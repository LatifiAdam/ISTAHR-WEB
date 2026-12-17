import { createFileRoute } from "@tanstack/react-router";

import { CertificationPathPage } from "@/lib/academy-pages";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/certifications/$pathId")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — Parcours de certification", "Carte de compétences avec laboratoires, évaluations et progression de certification.") }),
  component: CertificationRoute,
});

function CertificationRoute() {
  const { pathId } = Route.useParams();
  return <CertificationPathPage pathId={pathId} />;
}