import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/certifications")({
  component: CertificationsLayout,
});

function CertificationsLayout() {
  return <Outlet />;
}
