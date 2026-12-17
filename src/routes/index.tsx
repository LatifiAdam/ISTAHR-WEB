import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/lib/academy-pages";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ISTA Cyber Academy — Vue d’ensemble" },
      { name: "description", content: "Suivez votre progression, reprenez vos laboratoires et préparez vos certifications en cybersécurité." },
      { property: "og:title", content: "ISTA Cyber Academy — Vue d’ensemble" },
      { property: "og:description", content: "Suivez votre progression, reprenez vos laboratoires et préparez vos certifications en cybersécurité." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <DashboardPage />;
}
