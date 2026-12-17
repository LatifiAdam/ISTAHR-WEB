import { createFileRoute, Outlet } from "@tanstack/react-router";

import { labSearchSchema } from "@/lib/search-schemas";

export const Route = createFileRoute("/labs")({
  validateSearch: labSearchSchema,
  component: LabsLayout,
});

function LabsLayout() {
  return <Outlet />;
}
