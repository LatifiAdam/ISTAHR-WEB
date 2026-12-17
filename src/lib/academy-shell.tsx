import {
  Activity,
  ArrowUpRight,
  BookOpenCheck,
  BrainCircuit,
  ChartNoAxesCombined,
  GraduationCap,
  Layers3,
  ShieldCheck,
  TerminalSquare,
  Trophy,
} from "lucide-react";
import { Link, useLocation } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";

import { useProgress } from "@/lib/progress-context";

type NavPath = "/" | "/labs" | "/quizzes" | "/certifications" | "/exams";
type IconType = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

const navItems: { path: NavPath; label: string; caption: string; icon: IconType }[] = [
  { path: "/", label: "Vue d’ensemble", caption: "Tableau de bord", icon: ChartNoAxesCombined },
  { path: "/labs", label: "Laboratoires", caption: "41 missions", icon: TerminalSquare },
  { path: "/quizzes", label: "QCM thématiques", caption: "14 séries", icon: BrainCircuit },
  { path: "/certifications", label: "Certifications", caption: "3 parcours", icon: GraduationCap },
  { path: "/exams", label: "Examens blancs", caption: "40 questions chacun", icon: BookOpenCheck },
];

function NavLink({
  path,
  label,
  caption,
  icon: Icon,
}: {
  path: NavPath;
  label: string;
  caption: string;
  icon: IconType;
}) {
  const location = useLocation();
  const active = path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);
  const className = `nav-link${active ? " nav-link-active" : ""}`;
  const content = (
    <>
      <span className="nav-icon"><Icon size={18} strokeWidth={1.8} /></span>
      <span className="nav-copy"><strong>{label}</strong><small>{caption}</small></span>
      {active ? <span className="nav-active-dot" aria-hidden="true" /> : null}
    </>
  );

  if (path === "/labs") {
    return <Link to="/labs" search={{ q: "", difficulty: "all" }} className={className}>{content}</Link>;
  }
  if (path === "/quizzes") return <Link to="/quizzes" className={className}>{content}</Link>;
  if (path === "/certifications") return <Link to="/certifications" className={className}>{content}</Link>;
  if (path === "/exams") return <Link to="/exams" className={className}>{content}</Link>;
  return <Link to="/" className={className}>{content}</Link>;
}

function titleForPath(path: string) {
  if (path.startsWith("/labs/")) return "Laboratoire";
  if (path.startsWith("/quizzes/")) return "Session d’évaluation";
  if (path.startsWith("/certifications/")) return "Parcours de certification";
  if (path.startsWith("/exams/")) return "Examen blanc";
  if (path.startsWith("/labs")) return "Catalogue des laboratoires";
  if (path.startsWith("/quizzes")) return "QCM thématiques";
  if (path.startsWith("/certifications")) return "Préparation aux certifications";
  if (path.startsWith("/exams")) return "Examens blancs";
  return "Vue d’ensemble";
}

export function AcademyShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { progress, ready } = useProgress();
  const title = titleForPath(location.pathname);

  return (
    <div className="academy-shell">
      <aside className="academy-sidebar">
        <Link to="/" className="brand-lockup" aria-label="ISTA Cyber Academy, accueil">
          <span className="brand-mark"><ShieldCheck size={23} strokeWidth={1.8} /></span>
          <span className="brand-name"><strong>ISTA</strong><small>CYBER ACADEMY</small></span>
        </Link>

        <div className="campus-label">
          <span className="campus-kicker">CAMPUS</span>
          <strong>Hay Riad</strong>
          <span>Cybersécurité · APC</span>
        </div>

        <div className="nav-heading">ESPACE APPRENANT</div>
        <nav className="academy-nav" aria-label="Navigation principale">
          {navItems.map((item) => <NavLink key={item.path} {...item} />)}
        </nav>

        <div className="sidebar-bottom">
          <div className="side-status"><span className="status-dot" /> Progression locale</div>
          <p>Vos acquis restent enregistrés dans ce navigateur.</p>
          <div className="sidebar-version"><span>ISTA LABS</span><span>WEB · 4.5</span></div>
        </div>
      </aside>

      <div className="academy-main">
        <header className="academy-topbar">
          <div className="topbar-context">
            <span className="topbar-overline"><Activity size={13} /> CENTRE DE FORMATION</span>
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="online-pill"><span className="status-dot" /> MODE LOCAL</span>
            <div className="xp-wallet" aria-label={`Solde ${progress.balance} XP`}>
              <span className="xp-symbol">✦</span>
              <span>{ready ? progress.balance : 0} <small>XP</small></span>
            </div>
          </div>
        </header>
        <main className="academy-content">{children}</main>
        <footer className="academy-footer">
          <span>ISTA HAY RIAD <i /> LABORATOIRE PÉDAGOGIQUE ISOLÉ</span>
          <span>APPRENDRE · PRATIQUER · SÉCURISER</span>
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Navigation mobile">
        {navItems.map((item) => {
          return (
            <span key={item.path} className="mobile-nav-item">
              <NavLink {...item} />
            </span>
          );
        })}
      </nav>
    </div>
  );
}

export function InlineAction({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`inline-action ${className}`} {...props}>{children}<ArrowUpRight size={15} /></button>;
}

export function SectionEyebrow({ children }: { children: ReactNode }) {
  return <span className="section-eyebrow"><Layers3 size={13} /> {children}</span>;
}

export function CountLabel({ value, label }: { value: string | number; label: string }) {
  return <span className="count-label"><Trophy size={13} /> <strong>{value}</strong> {label}</span>;
}