import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/quizzes")({
  component: QuizzesLayout,
});

function QuizzesLayout() {
  return <Outlet />;
}
