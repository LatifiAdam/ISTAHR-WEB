import {
  ArrowDownRight,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileCheck2,
  LockKeyhole,
  Search,
  Shield,
  Sparkles,
  Terminal,
  Trophy,
  X,
} from "lucide-react";
import { Link } from "@tanstack/react-router";

import {
  certifications,
  coreLabs,
  exams,
  getCertificationById,
  getCertificationQuizForLab,
  getCoreLabByCode,
  orderedCoreLabs,
  thematicQuizzes,
  type CertificationPath,
  type CyberLab,
  type Difficulty,
  type QuizSet,
} from "@/lib/catalog";
import { ContentPanel, EmptyState, PageHeading, ProgressMeter, Tag } from "@/lib/academy-components";
import { useProgress } from "@/lib/progress-context";
import {
  areFinalExamsUnlocked,
  completeLab,
  isCertificationLabUnlocked,
  isCoreLabUnlocked,
  isQuizComplete,
  isQuizUnlocked,
} from "@/lib/progression";

const difficultyNames: Record<Difficulty, string> = {
  debutant: "Débutant",
  intermediaire: "Intermédiaire",
  avance: "Avancé",
};

function difficultyTone(difficulty: Difficulty) {
  if (difficulty === "debutant") return "green";
  if (difficulty === "avance") return "coral";
  return "cyan";
}

function labIsUnlocked(pathId: string, labId: string, state: ReturnType<typeof useProgress>["progress"]) {
  if (pathId === "ista_core") return isCoreLabUnlocked(state, labId);
  const path = getCertificationById(pathId);
  return Boolean(path && isCertificationLabUnlocked(state, path, labId));
}

function isLastCoreLabComplete(state: ReturnType<typeof useProgress>["progress"]) {
  return orderedCoreLabs.length > 0 && orderedCoreLabs.every((lab) => completeLab(state, lab.id));
}

function localPercent(progress: ReturnType<typeof useProgress>["progress"]) {
  const completeLabs = orderedCoreLabs.filter((lab) => completeLab(progress, lab.id)).length;
  const completeQuizzes = thematicQuizzes.filter((quiz) => isQuizComplete(progress, quiz.id)).length;
  const perfectExams = exams.filter((exam) => (progress.examBestScore[exam.id] ?? -1) === exam.questions.length).length;
  const count = coreLabs.length + thematicQuizzes.length + exams.length;
  const raw = count === 0 ? 0 : (completeLabs + completeQuizzes + perfectExams) / count;
  return raw >= 1 && progress.usedAssistance ? 0.99 : raw;
}

function labCard(lab: CyberLab, progress: ReturnType<typeof useProgress>["progress"], index: number) {
  const unlocked = labIsUnlocked(lab.pathId, lab.id, progress);
  const done = completeLab(progress, lab.id);
  const card = (
    <>
      <div className="catalog-card-top">
        <span className="catalog-number">{lab.code}</span>
        <Tag tone={difficultyTone(lab.difficulty)}>{difficultyNames[lab.difficulty]}</Tag>
        <span className="card-status">
          {done ? <CheckCircle2 size={17} /> : unlocked ? <ArrowRight size={17} /> : <LockKeyhole size={16} />}
        </span>
      </div>
      <h3>{lab.title}</h3>
      <p className="catalog-card-module">{lab.moduleApc}</p>
      <div className="catalog-card-bottom">
        <span><Sparkles size={14} /> {lab.baseXp} XP</span>
        <span><Clock3 size={14} /> ~{lab.estimatedMinutes} min</span>
        {done ? <Tag tone="green">Validé</Tag> : unlocked ? <Tag tone="neutral">Disponible</Tag> : <Tag tone="neutral">Verrouillé</Tag>}
      </div>
      {!unlocked && !done ? <span className="lock-note">Terminez l’étape précédente pour continuer.</span> : null}
      {index === 0 ? <span className="first-mission-note">Première mission du parcours</span> : null}
    </>
  );

  return unlocked || done ? (
    <Link key={lab.id} to="/labs/$labId" params={{ labId: lab.id }} className={`catalog-card lab-card${done ? " is-complete" : ""}`}>
      {card}
    </Link>
  ) : (
    <article key={lab.id} className="catalog-card lab-card is-locked" aria-label={`${lab.code} verrouillé`}>
      {card}
    </article>
  );
}

export function DashboardPage() {
  const { progress, ready } = useProgress();
  const nextLab = orderedCoreLabs.find((lab) => !completeLab(progress, lab.id) && isCoreLabUnlocked(progress, lab.id));
  const leadLab = nextLab ?? orderedCoreLabs[0];
  const doneLabs = orderedCoreLabs.filter((lab) => completeLab(progress, lab.id)).length;
  const doneQuizzes = thematicQuizzes.filter((quiz) => isQuizComplete(progress, quiz.id)).length;
  const perfectExams = exams.filter((exam) => (progress.examBestScore[exam.id] ?? -1) === exam.questions.length).length;
  const availableQuizzes = thematicQuizzes.filter((quiz) => isQuizUnlocked(progress, quiz, coreLabs)).length;
  const percent = localPercent(progress);
  const firstLabs = orderedCoreLabs.slice(0, 4);

  if (!ready) return <div className="page-loading">Chargement du tableau de bord…</div>;

  return (
    <div className="page-stack dashboard-page">
      <PageHeading
        eyebrow="VOTRE ESPACE APPRENANT"
        title="Bonjour, analyste."
        description="Un environnement pédagogique isolé pour apprendre, pratiquer et sécuriser, à votre rythme."
        action={<span className="secure-badge"><Shield size={14} /> PÉRIMÈTRE DE LAB SÉCURISÉ</span>}
      />

      <section className="dashboard-hero">
        <div className="hero-orbit hero-orbit-one" />
        <div className="hero-orbit hero-orbit-two" />
        <div className="hero-content">
          <div className="hero-kicker"><span className="pulse-dot" /> PARCOURS ISTA · CYBERSÉCURITÉ</div>
          <h2>{leadLab ? "Chaque compétence se construit." : "Parcours principal terminé."}</h2>
          <p>{leadLab ? "Reprenez votre prochaine mission et transformez la théorie en réflexes concrets." : "Vos laboratoires principaux sont validés. Continuez avec les certifications et les examens blancs."}</p>
          {leadLab ? (
            <Link to="/labs/$labId" params={{ labId: leadLab.id }} className="button-primary hero-cta">
              <span>Continuer le parcours <small>{leadLab.code} · {leadLab.title}</small></span><ArrowRight size={18} />
            </Link>
          ) : (
            <Link to="/certifications" className="button-primary hero-cta"><span>Explorer les certifications</span><ArrowRight size={18} /></Link>
          )}
        </div>
        <div className="hero-aside">
          <span className="hero-aside-label">PROGRESSION GLOBALE</span>
          <div className="hero-ring" style={{ "--progress": `${Math.round(percent * 100)}%` } as React.CSSProperties}>
            <div><strong>{Math.round(percent * 100)}<small>%</small></strong><span>ACCOMPLI</span></div>
          </div>
          <span className="hero-aside-foot">Votre parcours, votre rythme.</span>
        </div>
      </section>

      <section className="metrics-grid" aria-label="Statistiques de progression">
        <div className="metric-card metric-xp"><span className="metric-icon"><Sparkles size={17} /></span><span className="metric-label">XP DISPONIBLES</span><strong>{progress.balance.toLocaleString("fr-FR")}</strong><small>sur {progress.lifetimeXp.toLocaleString("fr-FR")} cumulés</small></div>
        <div className="metric-card"><span className="metric-icon"><Terminal size={17} /></span><span className="metric-label">LABORATOIRES</span><strong>{doneLabs}<small> / {coreLabs.length}</small></strong><small>missions validées</small></div>
        <div className="metric-card"><span className="metric-icon"><CircleHelp size={17} /></span><span className="metric-label">QCM THÉMATIQUES</span><strong>{doneQuizzes}<small> / {thematicQuizzes.length}</small></strong><small>{availableQuizzes} séries disponibles</small></div>
        <div className="metric-card"><span className="metric-icon"><Trophy size={17} /></span><span className="metric-label">EXAMENS PARFAITS</span><strong>{perfectExams}<small> / {exams.length}</small></strong><small>meilleur score complet</small></div>
      </section>

      <div className="dashboard-columns">
        <ContentPanel title="Votre parcours guidé" subtitle="La prochaine étape se débloque après validation du lab et du QCM associé." action={<Link className="panel-link" to="/labs" search={{ q: "", difficulty: "all" }}>Tous les labs <ArrowRight size={14} /></Link>}>
          <div className="guided-track">
            {firstLabs.map((lab, index) => {
              const done = completeLab(progress, lab.id);
              const unlocked = isCoreLabUnlocked(progress, lab.id);
              return (
                <div className={`guided-step${done ? " step-done" : unlocked ? " step-current" : " step-locked"}`} key={lab.id}>
                  <div className="guided-step-marker">{done ? <Check size={15} /> : unlocked ? String(index + 1).padStart(2, "0") : <LockKeyhole size={13} />}</div>
                  {index < firstLabs.length - 1 ? <span className="guided-step-line" /> : null}
                  <div className="guided-step-copy"><span>{lab.code}</span><strong>{lab.title}</strong><small>{lab.moduleApc.split("—").at(-1)?.trim()}</small></div>
                  {unlocked || done ? <Link to="/labs/$labId" params={{ labId: lab.id }} className="step-open" aria-label={`Ouvrir ${lab.code}`}><ChevronRight size={17} /></Link> : <span className="step-open step-open-disabled"><LockKeyhole size={14} /></span>}
                </div>
              );
            })}
          </div>
          <ProgressMeter value={doneLabs / Math.max(1, coreLabs.length)} label="Parcours ISTA" />
        </ContentPanel>

        <div className="dashboard-side-stack">
          <ContentPanel title="État du parcours" subtitle="Votre progression reste locale à ce navigateur.">
            <div className="status-list">
              <div><span className="status-list-icon"><Terminal size={16} /></span><span><strong>Parcours ISTA</strong><small>{doneLabs} missions validées</small></span><Tag tone={doneLabs === coreLabs.length ? "green" : "cyan"}>{doneLabs === coreLabs.length ? "Terminé" : "En cours"}</Tag></div>
              <div><span className="status-list-icon"><Award size={16} /></span><span><strong>Certifications</strong><small>CompTIA · Cisco · eJPT</small></span><Link to="/certifications" className="status-go" aria-label="Voir les certifications"><ArrowRight size={16} /></Link></div>
              <div><span className="status-list-icon"><FileCheck2 size={16} /></span><span><strong>Examens blancs</strong><small>{areFinalExamsUnlocked(progress) ? "Accès débloqué" : "Accès après le parcours complet"}</small></span>{areFinalExamsUnlocked(progress) ? <Tag tone="green">Ouvert</Tag> : <LockKeyhole size={15} className="muted-icon" />}</div>
            </div>
          </ContentPanel>
          <div className="safety-note"><Shield size={17} /><div><strong>Apprenez en toute sécurité</strong><p>Les commandes et attaques sont simulées. Aucun trafic n’est envoyé vers un réseau réel.</p></div></div>
        </div>
      </div>

      <ContentPanel title="Choisissez votre prochaine spécialité" subtitle="Des parcours indépendants pour préparer les certifications professionnelles.">
        <div className="cert-mini-grid">
          {certifications.map((path) => {
            const completed = path.labs.filter((lab) => completeLab(progress, lab.id)).length;
            return (
              <Link to="/certifications/$pathId" params={{ pathId: path.id }} className={`cert-mini-card accent-${path.accent}`} key={path.id}>
                <span className="cert-mini-icon"><Award size={18} /></span><span className="cert-mini-meta">{path.certificationExam}</span><strong>{path.title}</strong><small>{path.labs.length} laboratoires · {path.qcmSets.length} QCM</small><ProgressMeter value={completed / Math.max(1, path.labs.length)} label={`${completed} labs validés`} /><ArrowDownRight className="cert-mini-arrow" size={17} />
              </Link>
            );
          })}
        </div>
      </ContentPanel>
    </div>
  );
}

export function LabsPage({
  q,
  difficulty,
  onSearch,
  onDifficulty,
}: {
  q: string;
  difficulty: string;
  onSearch: (value: string) => void;
  onDifficulty: (value: string) => void;
}) {
  const { progress, ready } = useProgress();
  const safeDifficulty = ["all", "debutant", "intermediaire", "avance"].includes(difficulty) ? difficulty : "all";
  const filtered = orderedCoreLabs.filter((lab) => {
    const needle = q.trim().toLocaleLowerCase("fr");
    const matchesText = !needle || [lab.title, lab.code, lab.moduleApc, lab.objective].some((value) => value.toLocaleLowerCase("fr").includes(needle));
    return matchesText && (safeDifficulty === "all" || lab.difficulty === safeDifficulty);
  });
  const completed = orderedCoreLabs.filter((lab) => completeLab(progress, lab.id)).length;

  if (!ready) return <div className="page-loading">Chargement des laboratoires…</div>;

  return (
    <div className="page-stack">
      <PageHeading eyebrow="APPRENTISSAGE PRATIQUE" title="Bibliothèque de missions" description="41 laboratoires guidés, du repérage réseau à la réponse aux incidents. Progression par étapes et exercices en environnement simulé." action={<span className="page-count"><Terminal size={15} /> {completed} / {coreLabs.length} validés</span>} />
      <section className="catalog-summary"><div><span className="summary-label">PARCOURS ISTA</span><strong>{completed}<small> / {coreLabs.length} missions</small></strong></div><div className="summary-bar"><span style={{ width: `${(completed / Math.max(1, coreLabs.length)) * 100}%` }} /></div><div className="summary-right"><span>Débutant</span><ArrowRight size={14} /><span>Intermédiaire</span><ArrowRight size={14} /><span>Avancé</span></div></section>
      <div className="catalog-toolbar">
        <label className="search-box"><Search size={17} /><input value={q} onChange={(event) => onSearch(event.currentTarget.value)} placeholder="Rechercher par mission, code ou module…" aria-label="Rechercher un laboratoire" /><kbd>/</kbd></label>
        <div className="filter-chips" role="group" aria-label="Filtrer par niveau">
          {[
            { value: "all", label: "Tous" },
            { value: "debutant", label: "Débutant" },
            { value: "intermediaire", label: "Intermédiaire" },
            { value: "avance", label: "Avancé" },
          ].map(({ value, label }) => <button key={value} className={`filter-chip${safeDifficulty === value ? " is-selected" : ""}`} onClick={() => onDifficulty(value)}>{label}</button>)}
        </div>
      </div>
      <div className="catalog-results"><span>{filtered.length} mission{filtered.length > 1 ? "s" : ""}</span><span>ISTA · 192.168.56.0/24 isolé</span></div>
      {filtered.length ? <div className="lab-grid">{filtered.map((lab) => labCard(lab, progress, orderedCoreLabs.indexOf(lab)))}</div> : <EmptyState title="Aucune mission trouvée" body="Essayez un autre mot-clé ou réinitialisez le filtre de niveau." />}
      <div className="catalog-footnote"><Shield size={15} /><span>Les laboratoires sont des simulations pédagogiques. N’exécutez jamais les commandes d’exercice hors du périmètre autorisé.</span></div>
    </div>
  );
}

export function QuizzesPage() {
  const { progress, ready } = useProgress();
  const availableCount = thematicQuizzes.filter((quiz) => isQuizUnlocked(progress, quiz, coreLabs)).length;
  if (!ready) return <div className="page-loading">Chargement des QCM…</div>;

  return (
    <div className="page-stack">
      <PageHeading eyebrow="ÉVALUATION DES CONNAISSANCES" title="QCM thématiques" description="14 séries de 20 questions pour renforcer vos acquis. Les réponses affichent une correction immédiate et rapportent des XP une seule fois." action={<span className="page-count"><CircleHelp size={15} /> {availableCount} / {thematicQuizzes.length} disponibles</span>} />
      <div className="assessment-banner"><div className="assessment-icon"><CheckCircle2 size={20} /></div><div><strong>Seuil de validation : 70 %</strong><p>Il faut au moins 14 bonnes réponses sur 20. Une validation reste acquise lors des tentatives suivantes.</p></div><span className="assessment-xp">+15 XP <small>/ bonne réponse</small></span></div>
      <div className="quiz-grid">
        {thematicQuizzes.map((quiz, index) => {
          const unlocked = isQuizUnlocked(progress, quiz, coreLabs);
          const done = isQuizComplete(progress, quiz.id);
          const linkedLab = getCoreLabByCode(quiz.relatedLabCode);
          const best = progress.quizBestPercent[quiz.id] ?? 0;
          const card = <><div className="quiz-card-top"><span className="quiz-number">{String(index + 1).padStart(2, "0")}</span><span className="quiz-state">{done ? <CheckCircle2 size={17} /> : unlocked ? <ArrowRight size={17} /> : <LockKeyhole size={16} />}</span></div><h3>{quiz.title}</h3><p>{quiz.moduleApc}</p><div className="quiz-card-meta"><span>{quiz.questions.length} questions</span><span>LIÉ À {quiz.relatedLabCode}</span></div><div className="quiz-card-progress"><span>Meilleur score</span><strong>{best}%</strong></div>{!unlocked ? <small className="lock-note">Terminez {linkedLab?.title ?? quiz.relatedLabCode} pour débloquer cette série.</small> : null}{done ? <Tag tone="green">Validé</Tag> : null}</>;
          return unlocked ? <Link to="/quizzes/$quizId" params={{ quizId: quiz.id }} className="quiz-card" key={quiz.id}>{card}</Link> : <article className="quiz-card is-locked" key={quiz.id}>{card}</article>;
        })}
      </div>
      <div className="callout-row"><div className="callout-icon"><Award size={19} /></div><div><strong>Les QCM de certification sont associés à leur parcours.</strong><p>Chaque parcours dispose de questions originales liées à chaque laboratoire.</p></div><Link to="/certifications" className="text-link">Voir les parcours <ArrowRight size={15} /></Link></div>
    </div>
  );
}

export function CertificationsPage() {
  const { progress, ready } = useProgress();
  if (!ready) return <div className="page-loading">Chargement des parcours…</div>;

  return (
    <div className="page-stack">
      <PageHeading eyebrow="PRÉPARATION PROFESSIONNELLE" title="Parcours de certification" description="Trois cartes de compétences indépendantes du parcours ISTA principal. Chaque mission associe un cours, une simulation pratique et un QCM." />
      <div className="certification-grid">
        {certifications.map((path) => {
          const completeLabs = path.labs.filter((lab) => completeLab(progress, lab.id)).length;
          const completeQuizzes = path.qcmSets.filter((quiz) => isQuizComplete(progress, quiz.id)).length;
          const completedItems = completeLabs + completeQuizzes;
          const totalItems = path.labs.length + path.qcmSets.length;
          const unlocked = path.labs.filter((lab) => isCertificationLabUnlocked(progress, path, lab.id)).length;
          return (
            <Link to="/certifications/$pathId" params={{ pathId: path.id }} className={`certification-card accent-${path.accent}`} key={path.id}>
              <div className="certification-card-top"><span className="certification-emblem"><Award size={21} /></span><span className="certification-code">{path.certificationExam}</span><ArrowRight size={18} className="certification-arrow" /></div>
              <span className="certification-subtitle">{path.subtitle}</span><h2>{path.title}</h2><p>{path.description}</p>
              <div className="certification-stats"><span><Terminal size={14} />{path.labs.length} laboratoires</span><span><CircleHelp size={14} />{path.qcmSets.length} QCM</span><span><LockKeyhole size={14} />{unlocked} accessibles</span></div>
              <ProgressMeter value={completedItems / Math.max(1, totalItems)} label={`${completeLabs} labs · ${completeQuizzes} QCM validés`} />
            </Link>
          );
        })}
      </div>
      <div className="certification-note"><Shield size={16} /><p>Les questions de préparation sont originales et liées aux objectifs pédagogiques des certifications. Elles ne reproduisent pas les examens officiels.</p></div>
    </div>
  );
}

export function CertificationPathPage({ pathId }: { pathId: string }) {
  const { progress, ready } = useProgress();
  const path = getCertificationById(pathId);
  if (!ready) return <div className="page-loading">Chargement du parcours…</div>;
  if (!path) return <EmptyState title="Parcours introuvable" body="Ce parcours de certification n’existe pas dans le catalogue." />;

  const completeLabs = path.labs.filter((lab) => completeLab(progress, lab.id)).length;
  const completeQuizzes = path.qcmSets.filter((quiz) => isQuizComplete(progress, quiz.id)).length;
  const totalItems = path.labs.length + path.qcmSets.length;
  const completedItems = completeLabs + completeQuizzes;
  const currentIndex = path.labs.findIndex((lab) => !completeLab(progress, lab.id) && isCertificationLabUnlocked(progress, path, lab.id));

  return (
    <div className="page-stack">
      <Link to="/certifications" className="back-link"><ArrowRight size={15} /> Tous les parcours</Link>
      <PageHeading eyebrow={path.certificationExam} title={path.title} description={path.description} action={<Tag tone={path.accent}>{path.labs.length} LABS · {path.qcmSets.length} QCM</Tag>} />
      <section className={`path-overview accent-${path.accent}`}><div className="path-overview-copy"><span className="certification-subtitle">{path.subtitle}</span><h2>Une progression claire, étape après étape.</h2><p>Validez le laboratoire, puis réussissez le QCM associé à 70 % minimum pour ouvrir la mission suivante.</p><div className="path-progress-line"><span style={{ width: `${(completedItems / Math.max(1, totalItems)) * 100}%` }} /></div><div className="path-progress-meta"><strong>{completedItems} / {totalItems} éléments validés</strong><span>{Math.round((completedItems / Math.max(1, totalItems)) * 100)}%</span></div></div><div className="path-overview-mark"><Award size={38} /><span>{path.id === "comptia_security_plus" ? "SEC+" : path.id === "cisco_cybersecurity" ? "CISCO" : "eJPT"}</span></div></section>
      <div className="path-section-header"><div><span className="page-eyebrow"><span className="eyebrow-line" />ÉTAPES DU PARCOURS</span><h2>Carte de compétences</h2></div><span>{currentIndex < 0 ? "Parcours validé" : `${path.labs.length - currentIndex} missions restantes`}</span></div>
      <div className="path-step-list">
        {path.labs.map((lab, index) => {
          const quiz = path.qcmSets[index];
          const labDone = completeLab(progress, lab.id);
          const unlocked = isCertificationLabUnlocked(progress, path, lab.id);
          const quizDone = quiz ? isQuizComplete(progress, quiz.id) : false;
          const best = quiz ? (progress.quizBestPercent[quiz.id] ?? 0) : 0;
          const labLink = <Link to="/labs/$labId" params={{ labId: lab.id }} className="mini-link">{labDone ? "Revoir le lab" : "Ouvrir le lab"}<ArrowRight size={14} /></Link>;
          const quizLink = quiz && labDone ? <Link to="/quizzes/$quizId" params={{ quizId: quiz.id }} className="mini-link mini-link-quiz">{quizDone ? `QCM validé · ${best}%` : "Passer le QCM · 70 %"}<ArrowRight size={14} /></Link> : <span className="mini-link mini-link-disabled"><LockKeyhole size={13} />{quizDone ? `QCM validé · ${best}%` : "QCM verrouillé"}</span>;
          return (
            <article className={`path-step${labDone ? " path-step-done" : unlocked ? " path-step-current" : " path-step-locked"}`} key={lab.id}>
              <div className="path-step-index">{labDone ? <Check size={16} /> : unlocked ? String(index + 1).padStart(2, "0") : <LockKeyhole size={14} />}</div>
              {index < path.labs.length - 1 ? <span className="path-step-connector" /> : null}
              <div className="path-step-main"><div className="path-step-meta"><span>{lab.code}</span><Tag tone={difficultyTone(lab.difficulty)}>{difficultyNames[lab.difficulty]}</Tag><span>{lab.baseXp} XP</span></div><h3>{lab.title}</h3><p>{lab.moduleApc}</p><div className="path-step-actions">{unlocked || labDone ? labLink : <span className="mini-link mini-link-disabled"><LockKeyhole size={13} />Terminez l’étape précédente</span>}{quizLink}</div></div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function ExamsPage() {
  const { progress, ready } = useProgress();
  const unlocked = areFinalExamsUnlocked(progress);
  if (!ready) return <div className="page-loading">Chargement des examens…</div>;

  return (
    <div className="page-stack">
      <PageHeading eyebrow="ÉVALUATION FINALE" title="Examens blancs" description="Quatre examens de synthèse de 40 questions. Chaque nouvelle bonne réponse par rapport à votre meilleur score rapporte des XP." action={<span className="page-count"><Trophy size={15} /> Jusqu’à 600 XP / examen</span>} />
      <section className={`exam-gate${unlocked ? " gate-open" : ""}`}><div className="exam-gate-icon">{unlocked ? <CheckCircle2 size={22} /> : <LockKeyhole size={22} />}</div><div><strong>{unlocked ? "Votre accès est débloqué" : "Un objectif pour la suite"}</strong><p>{unlocked ? "Les laboratoires, les QCM thématiques et le seuil d’XP sont validés. Vous pouvez lancer un examen." : "Les examens finaux s’ouvrent après les 41 laboratoires, les 14 QCM thématiques et l’obtention d’au moins 4 200 XP cumulés."}</p></div><span>{progress.lifetimeXp.toLocaleString("fr-FR")} <small>/ 4 200 XP</small></span></section>
      <div className="exam-grid">
        {exams.map((exam, index) => {
          const best = progress.examBestScore[exam.id] ?? -1;
          const perfect = best === exam.questions.length;
          const card = <><div className="exam-card-top"><span className="exam-index">E{String(index + 1).padStart(2, "0")}</span><span className="card-status">{perfect ? <CheckCircle2 size={18} /> : unlocked ? <ArrowRight size={18} /> : <LockKeyhole size={16} />}</span></div><h3>{exam.title}</h3><p>{exam.moduleApc}</p><div className="exam-card-bottom"><span>{exam.questions.length} questions</span><span>{exam.questions.length * 15} XP max</span><span>{best < 0 ? "Pas encore tenté" : `Meilleur score ${best} / ${exam.questions.length}`}</span></div>{perfect ? <Tag tone="green">Score parfait</Tag> : null}</>;
          return unlocked ? <Link to="/exams/$examId" params={{ examId: exam.id }} className={`exam-card${perfect ? " is-complete" : ""}`} key={exam.id}>{card}</Link> : <article className="exam-card is-locked" key={exam.id}>{card}</article>;
        })}
      </div>
      {isLastCoreLabComplete(progress) && !unlocked ? <div className="exam-footnote"><X size={15} /> Les QCM thématiques et le seuil de 4 200 XP restent à valider.</div> : null}
      <ContentPanel title="Règles de récompense" subtitle="Le meilleur score est conservé. Une nouvelle tentative ne paie que les bonnes réponses supplémentaires.">
        <div className="reward-rules"><div><span>01</span><strong>15 XP par bonne réponse</strong><small>jusqu’à 600 XP par examen</small></div><div><span>02</span><strong>Pas de doublon</strong><small>les points déjà validés ne sont pas reversés</small></div><div><span>03</span><strong>Plafond global</strong><small>10 000 XP cumulés maximum</small></div></div>
      </ContentPanel>
    </div>
  );
}

export function quizStatusLabel(state: ReturnType<typeof useProgress>["progress"], quiz: QuizSet) {
  return isQuizComplete(state, quiz.id) ? "Validé" : "À terminer";
}
