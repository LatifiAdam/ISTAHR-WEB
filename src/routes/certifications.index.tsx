import { createFileRoute } from "@tanstack/react-router";

import { CertificationsPage } from "@/lib/academy-pages";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/certifications/")({
  head: () => ({ meta: pageMeta("ISTA Cyber Academy — Certifications", "Parcours CompTIA Security+, Cisco Cybersecurity et INE eJPT.") }),
  component: CertificationsPage,
});