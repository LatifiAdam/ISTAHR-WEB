import type { ReactNode } from "react";
import { BookOpenText, LockKeyhole } from "lucide-react";

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="page-eyebrow"><span className="eyebrow-line" />{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action ? <div className="page-heading-action">{action}</div> : null}
    </div>
  );
}

export function ProgressMeter({ value, label }: { value: number; label: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div className="progress-meter" aria-label={`${label} : ${percent} %`}>
      <div className="progress-meter-track"><span style={{ width: `${percent}%` }} /></div>
      <div className="progress-meter-label"><span>{label}</span><strong>{percent}%</strong></div>
    </div>
  );
}

export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

export function ContentPanel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`content-panel ${className}`}>
      <div className="panel-heading">
        <div><h2>{title}</h2>{subtitle ? <p>{subtitle}</p> : null}</div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, body, locked = false }: { title: string; body: string; locked?: boolean }) {
  const Icon = locked ? LockKeyhole : BookOpenText;
  return (
    <div className="empty-state">
      <span className="empty-state-icon"><Icon size={20} /></span>
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  );
}

export function LoadingState() {
  return <div className="loading-state"><span className="loading-pulse" />Chargement de votre progression…</div>;
}