import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clipboard,
  Code2,
  FileText,
  Lightbulb,
  LockKeyhole,
  MonitorCog,
  Play,
  Shield,
  Sparkles,
  Terminal,
  XCircle,
} from "lucide-react";
import { Link } from "@tanstack/react-router";

import { certifications, getCertificationById, getLabById, type CyberLab, type Question } from "@/lib/catalog";
import { ContentPanel, EmptyState, PageHeading, Tag } from "@/lib/academy-components";
import { useProgress } from "@/lib/progress-context";
import {
  awardLabQuestion,
  awardTerminal,
  completeLab,
  isCertificationLabUnlocked,
  isCoreLabUnlocked,
  purchaseSupport,
} from "@/lib/progression";

type WorkspaceMode = "cours" | "terminal" | "qcm" | "gui" | "sandbox" | "rapport";
type TerminalLine = { text: string; tone: "command" | "success" | "warning" | "muted" };

function shuffleIndexes(length: number) {
  const indexes = Array.from({ length }, (_, index) => index);
  for (let index = indexes.length - 1; index > 0; index -= 1) {
    const swapWith = Math.floor(Math.random() * (index + 1));
    const current = indexes[index];
    const other = indexes[swapWith];
    if (current !== undefined && other !== undefined) {
      indexes[index] = other;
      indexes[swapWith] = current;
    }
  }
  return indexes;
}

function commandIsValid(lab: CyberLab, raw: string) {
  const normalized = raw.trim().toLocaleLowerCase("fr").replace(/\s+/g, " ");
  if (!normalized) return false;
  const accepted = lab.acceptedCommands.some((command) => {
    const known = command.trim().toLocaleLowerCase("fr").replace(/\s+/g, " ");
    return normalized === known || normalized.includes(known);
  });
  if (accepted) return true;
  return lab.commandKeywords.length > 0 && lab.commandKeywords.every((keyword) => normalized.includes(keyword.toLocaleLowerCase("fr")));
}

function canOpenLab(lab: CyberLab, progress: ReturnType<typeof useProgress>["progress"]) {
  if (lab.pathId === "ista_core") return isCoreLabUnlocked(progress, lab.id);
  const path = getCertificationById(lab.pathId);
  return Boolean(path && isCertificationLabUnlocked(progress, path, lab.id));
}

function questionFeedback(question: Question, correct: boolean) {
  return correct
    ? `Bonne réponse. ${question.explanation}`
    : `Réponse incorrecte. Bonne réponse : ${question.options[question.correctIndex] ?? ""}. ${question.explanation}`;
}

export function LabPage({ labId }: { labId: string }) {
  const lab = getLabById(labId);
  if (!lab) return <EmptyState title="Laboratoire introuvable" body="Cette mission n’existe pas dans le catalogue ISTA." />;
  return <LabWorkspace key={lab.id} lab={lab} />;
}

function LabWorkspace({ lab }: { lab: CyberLab }) {
  const { progress, ready, updateProgress } = useProgress();
  const [mode, setMode] = useState<WorkspaceMode>("cours");
  const [command, setCommand] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    { text: `ISTA SIM LAB · ${lab.code}`, tone: "muted" },
    { text: `Réseau isolé prêt · ${lab.environment.subnet}`, tone: "muted" },
    { text: 'Saisissez "help" pour afficher les commandes de démonstration.', tone: "muted" },
  ]);
  const [labAnswerOrder, setLabAnswerOrder] = useState<number[]>(lab.qcm.options.map((_, index) => index));
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [labFeedback, setLabFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [scenario, setScenario] = useState("web");
  const [scenarioActionDone, setScenarioActionDone] = useState(false);
  const [triageDone, setTriageDone] = useState(false);
  const [reportCopied, setReportCopied] = useState(false);

  useEffect(() => {
    setLabAnswerOrder(shuffleIndexes(lab.qcm.options.length));
  }, [lab.id, lab.qcm.options.length]);

  const completed = completeLab(progress, lab.id);
  const unlocked = canOpenLab(lab, progress);
  const terminalDone = progress.terminalDone.includes(lab.id);
  const labQuestionDone = progress.labQuestionDone.includes(lab.id);
  const hintPurchased = progress.hintsPurchased.includes(lab.id);
  const solutionPurchased = progress.solutionsPurchased.includes(lab.id);
  const commandExamples = useMemo(() => lab.acceptedCommands.slice(0, 3), [lab.acceptedCommands]);
  const currentCertification = lab.pathId === "ista_core" ? undefined : getCertificationById(lab.pathId);
  const reportText = [
    `# Rapport de laboratoire ${lab.code}`,
    `Mission : ${lab.title}`,
    `Module : ${lab.moduleApc}`,
    `MITRE : ${lab.mitreTechnique}`,
    `Périmètre simulé : ${lab.environment.subnet}`,
    "",
    `Objectif : ${lab.objective}`,
    `Scénario : ${lab.scenario}`,
    "",
    `Terminal validé : ${terminalDone ? "Oui" : "Non"}`,
    `Question du lab validée : ${labQuestionDone ? "Oui" : "Non"}`,
    `Aide utilisée : ${hintPurchased || solutionPurchased ? "Oui" : "Non"}`,
    "",
    "Commandes saisies (simulation) :",
    ...(commandHistory.length ? commandHistory.map((entry) => `- ${entry}`) : ["- Aucune"]),
  ].join("\n");

  if (!ready) return <div className="page-loading">Chargement du laboratoire…</div>;
  if (!unlocked && !completed) {
    return (
      <div className="page-stack">
        <PageHeading eyebrow="ACCÈS AU LABORATOIRE" title="Mission verrouillée" description="Terminez l’étape précédente pour poursuivre le parcours." />
        <EmptyState locked title="Cette mission n’est pas encore accessible" body="Le parcours se débloque étape par étape après validation du terminal et du QCM associé." />
        {currentCertification ? <Link to="/certifications/$pathId" params={{ pathId: currentCertification.id }} className="back-link"><ArrowLeft size={15} /> Revenir au parcours</Link> : <Link to="/labs" search={{ q: "", difficulty: "all" }} className="back-link"><ArrowLeft size={15} /> Revenir au catalogue</Link>}
      </div>
    );
  }

  const appendTerminal = (lines: TerminalLine[]) => setTerminalLines((current) => [...current, ...lines]);

  const runCommand = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = command.trim();
    if (!raw) {
      appendTerminal([{ text: "Veuillez saisir une commande (+0 XP).", tone: "warning" }]);
      return;
    }
    setCommandHistory((current) => [...current, raw]);
    setCommand("");
    const normalized = raw.toLocaleLowerCase("fr");
    if (normalized === "clear") {
      setTerminalLines([]);
      return;
    }
    if (normalized === "help") {
      appendTerminal([{ text: "Commandes de démonstration : help · whoami · pwd · ls · ip a · ping 192.168.56.10 · history · clear", tone: "muted" }]);
      return;
    }
    if (normalized === "whoami") {
      appendTerminal([{ text: "kali — ISTA Lab Sandbox", tone: "muted" }]);
      return;
    }
    if (normalized === "pwd") {
      appendTerminal([{ text: `/home/kali/labs/${lab.code.toLocaleLowerCase("fr")}`, tone: "muted" }]);
      return;
    }
    if (normalized === "ls" || normalized === "ls -la") {
      appendTerminal([{ text: "notes_audit.txt   rapport_apc.md   targets.txt", tone: "muted" }]);
      return;
    }
    if (normalized === "ip a" || normalized === "ifconfig") {
      appendTerminal([{ text: "eth1: inet 192.168.56.20/24 · interface du laboratoire isolé", tone: "muted" }]);
      return;
    }
    if (normalized.startsWith("ping ") && normalized.includes("192.168.56.10")) {
      appendTerminal([{ text: "64 bytes from 192.168.56.10 · simulation · 0% loss", tone: "muted" }]);
      return;
    }
    if (normalized === "history") {
      appendTerminal([{ text: commandHistory.length ? commandHistory.map((line, index) => `${index + 1}  ${line}`).join("\n") : "(vide)", tone: "muted" }]);
      return;
    }

    if (commandIsValid(lab, raw)) {
      const alreadyDone = progress.terminalDone.includes(lab.id);
      updateProgress((current) => awardTerminal(current, lab));
      appendTerminal([
        { text: lab.simulatedTerminalOutput.trim() || "Vérification simulée terminée.", tone: "success" },
        { text: alreadyDone ? "Terminal déjà validé · +0 XP." : `Objectif terminal validé · +${lab.terminalXp} XP.`, tone: "success" },
      ]);
      setNotice(alreadyDone ? "Ce terminal a déjà été validé." : `Terminal validé · +${lab.terminalXp} XP`);
    } else {
      appendTerminal([{ text: "Commande non reconnue pour cet exercice (+0 XP). La simulation ne lance aucune commande réelle.", tone: "warning" }]);
    }
  };

  const submitLabAnswer = () => {
    if (selectedAnswer === null) {
      setLabFeedback({ correct: false, message: "Choisissez une réponse avant de valider." });
      return;
    }
    const correct = selectedAnswer === lab.qcm.correctIndex;
    if (correct) updateProgress((current) => awardLabQuestion(current, lab));
    setLabFeedback({ correct, message: questionFeedback(lab.qcm, correct) });
    if (correct) setNotice(`Bonne réponse · +${progress.labQuestionDone.includes(lab.id) ? 0 : lab.qcmXp} XP`);
  };

  const buySupport = (kind: "hint" | "solution") => {
    const result = purchaseSupport(progress, kind, lab);
    if (result.purchased) updateProgress(() => result.state);
    setNotice(result.message);
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setReportCopied(true);
      setNotice("Rapport copié dans le presse-papiers.");
    } catch {
      setNotice("La copie n’est pas disponible dans ce navigateur.");
    }
  };

  const tabItems: { id: WorkspaceMode; label: string; icon: typeof BookOpenIcon }[] = [
    { id: "cours", label: "Cours", icon: BookOpenIcon },
    { id: "terminal", label: "Terminal", icon: Terminal },
    { id: "qcm", label: "QCM du lab", icon: Sparkles },
    { id: "gui", label: "GUI / SOC", icon: MonitorCog },
    { id: "sandbox", label: "Bac à sable", icon: Shield },
    { id: "rapport", label: "Rapport", icon: FileText },
  ];

  return (
    <div className="page-stack lab-detail-page">
      {currentCertification ? <Link to="/certifications/$pathId" params={{ pathId: currentCertification.id }} className="back-link"><ArrowLeft size={15} /> {currentCertification.title}</Link> : <Link to="/labs" search={{ q: "", difficulty: "all" }} className="back-link"><ArrowLeft size={15} /> Catalogue des laboratoires</Link>}
      <PageHeading eyebrow={`${lab.pathId === "ista_core" ? "PARCOURS ISTA" : currentCertification?.title.toLocaleUpperCase("fr")} · ${lab.moduleApc}`} title={lab.title} description={lab.objective} action={<Tag tone={completed ? "green" : "cyan"}>{completed ? "Mission validée" : `${lab.baseXp} XP maximum`}</Tag>} />

      <section className="lab-summary-card">
        <div className="lab-summary-main"><span className="summary-label">SCÉNARIO DE MISSION</span><p>{lab.scenario}</p><div className="lab-summary-tags"><Tag tone="neutral">MITRE · {lab.mitreTechnique}</Tag><Tag tone="neutral">{lab.environment.subnet}</Tag><Tag tone="neutral">~{lab.estimatedMinutes} min</Tag></div></div>
        <div className="lab-stage-list"><div className={terminalDone ? "stage-done" : ""}><span>{terminalDone ? <Check size={14} /> : "01"}</span><div><strong>Terminal</strong><small>{terminalDone ? "Validé" : `${lab.terminalXp} XP`}</small></div></div><div className={labQuestionDone ? "stage-done" : ""}><span>{labQuestionDone ? <Check size={14} /> : "02"}</span><div><strong>QCM du lab</strong><small>{labQuestionDone ? "Validé" : `${lab.qcmXp} XP`}</small></div></div></div>
      </section>

      <div className="lab-support-row"><span><Sparkles size={15} /> Solde disponible : <strong>{progress.balance.toLocaleString("fr-FR")} XP</strong></span><div><button className="support-button" disabled={hintPurchased} onClick={() => buySupport("hint")}><Lightbulb size={15} />{hintPurchased ? "Indice débloqué" : `Indice · −${lab.hintCostXp} XP`}</button><button className="support-button" disabled={solutionPurchased} onClick={() => buySupport("solution")}><LockKeyhole size={15} />{solutionPurchased ? "Solution débloquée" : `Solution · −${lab.solutionCostXp} XP`}</button></div></div>
      {notice ? <div className="inline-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Fermer la notification"><XCircle size={15} /></button></div> : null}
      {hintPurchased ? <div className="revealed-support"><Lightbulb size={16} /><span><strong>Indice :</strong> {lab.hint}</span></div> : null}
      {solutionPurchased ? <div className="revealed-support solution-revealed"><FileText size={16} /><span><strong>Solution :</strong><br />{lab.solutionSteps}</span></div> : null}

      <div className="workspace-tabs" role="tablist" aria-label="Outils du laboratoire">
        {tabItems.map(({ id, label, icon: Icon }) => <button key={id} role="tab" aria-selected={mode === id} className={mode === id ? "workspace-tab is-active" : "workspace-tab"} onClick={() => setMode(id)}><Icon size={16} />{label}</button>)}
      </div>

      {mode === "cours" ? <CoursePanel lab={lab} /> : null}

      {mode === "terminal" ? (
        <ContentPanel title="Terminal simulé" subtitle="Vos saisies restent dans cette page : aucune commande n’est envoyée au serveur." className="terminal-panel">
          <div className="terminal-window"><div className="terminal-bar"><span /><span /><span /><strong>kali@ista · {lab.code.toLowerCase()}</strong><em>SIMULATION</em></div><div className="terminal-output" role="log" aria-label="Sortie du terminal">
            {terminalLines.map((line, index) => <pre className={`terminal-line terminal-${line.tone}`} key={`${index}-${line.text}`}>{line.tone === "command" ? <><b>kali@ista:~$</b> {line.text}</> : line.text}</pre>)}
          </div><form className="terminal-form" onSubmit={runCommand}><span>kali@ista:~$</span><input aria-label="Commande de terminal" value={command} onChange={(event) => setCommand(event.currentTarget.value)} placeholder="Saisir une commande simulée…" autoComplete="off" /><button type="submit" aria-label="Exécuter la commande"><Play size={15} />Exécuter</button></form></div>
          <div className="terminal-quick-actions"><span>COMMANDES DE L’EXERCICE</span>{commandExamples.map((example) => <button type="button" key={example} onClick={() => setCommand(example)}>{example}</button>)}</div>
        </ContentPanel>
      ) : null}

      {mode === "qcm" ? (
        <ContentPanel title="Vérification des acquis" subtitle="Une bonne réponse valide le QCM du laboratoire et rapporte les XP associés.">
          <div className="single-question"><span className="question-kicker">QUESTION UNIQUE · {lab.code}</span><h2>{lab.qcm.question}</h2><div className="answer-options">{labAnswerOrder.map((optionIndex) => {
            const option = lab.qcm.options[optionIndex];
            if (option === undefined) return null;
            const isCorrectOption = labFeedback?.correct && optionIndex === lab.qcm.correctIndex;
            const isWrongSelected = labFeedback && !labFeedback.correct && optionIndex === selectedAnswer;
            return <button key={`${optionIndex}-${option}`} className={`answer-option${selectedAnswer === optionIndex ? " is-selected" : ""}${isCorrectOption ? " is-correct" : ""}${isWrongSelected ? " is-wrong" : ""}`} aria-pressed={selectedAnswer === optionIndex} onClick={() => { setSelectedAnswer(optionIndex); setLabFeedback(null); }}>{<span className="answer-letter">{String.fromCharCode(65 + optionIndex)}</span>}<span>{option}</span>{isCorrectOption ? <CheckCircle2 size={17} /> : isWrongSelected ? <XCircle size={17} /> : null}</button>;
          })}</div>
          {labFeedback ? <div className={`answer-feedback${labFeedback.correct ? " feedback-correct" : " feedback-wrong"}`} role="status"><strong>{labFeedback.correct ? "Bonne réponse" : "À revoir"}</strong><p>{labFeedback.message}</p></div> : null}
          <div className="question-actions"><span>{labFeedback?.correct ? "QCM du lab validé" : "Répondez puis validez votre choix."}</span><button className="button-primary" onClick={submitLabAnswer} disabled={Boolean(labFeedback?.correct)}><span>{labQuestionDone ? "Déjà validé" : "Valider la réponse"}</span><ArrowRight size={16} /></button></div>
        </div></ContentPanel>
      ) : null}

      {mode === "gui" ? <GuiPanel lab={lab} triageDone={triageDone} onTriage={() => setTriageDone(true)} /> : null}

      {mode === "sandbox" ? <SandboxPanel scenario={scenario} setScenario={(value) => { setScenario(value); setScenarioActionDone(false); }} actionDone={scenarioActionDone} onAction={() => setScenarioActionDone(true)} /> : null}

      {mode === "rapport" ? <ContentPanel title="Rapport d’audit" subtitle="Synthèse locale du scénario et des validations de ce laboratoire."><div className="report-toolbar"><span><FileText size={15} /> RAPPORT · {lab.code}</span><button className="support-button" onClick={copyReport}><Clipboard size={15} />{reportCopied ? "Copié" : "Copier le rapport"}</button></div><textarea className="report-textarea" readOnly value={reportText} aria-label="Texte du rapport d’audit" /><div className="report-disclaimer">Vérifiez et contextualisez toute preuve avant de l’utiliser dans un rapport réel.</div></ContentPanel> : null}

      <div className="lab-bottom-nav">{completed ? <span className="completion-stamp"><CheckCircle2 size={17} /> LABORATOIRE VALIDÉ · {lab.baseXp} XP MAX</span> : <span className="lab-bottom-tip"><Sparkles size={15} /> Terminez le terminal et le QCM pour valider cette mission.</span>}{currentCertification ? <Link to="/certifications/$pathId" params={{ pathId: currentCertification.id }} className="text-link">Retour à la carte <ArrowRight size={15} /></Link> : <Link to="/labs" search={{ q: "", difficulty: "all" }} className="text-link">Catalogue <ArrowRight size={15} /></Link>}</div>
    </div>
  );
}

const BookOpenIcon = Code2;

function CoursePanel({ lab }: { lab: CyberLab }) {
  return (
    <div className="course-layout">
      <ContentPanel title="Cours du laboratoire" subtitle="Comprendre la méthode avant de pratiquer." className="course-overview">
        <p className="course-lead">{lab.courseOverview}</p>
        <div className="course-objective"><span>OBJECTIF PÉDAGOGIQUE</span><strong>{lab.objective}</strong></div>
        <div className="course-environment"><span>ENVIRONNEMENT DE PRATIQUE</span><div><span><strong>Hôte</strong>{lab.environment.hostOs}</span><span><strong>Cible</strong>{lab.environment.targetOs}</span><span><strong>Réseau</strong>{lab.environment.subnet}</span></div></div>
      </ContentPanel>
      <ContentPanel title="Notions à maîtriser" subtitle="Les repères qui guident l’analyse.">
        <div className="concept-grid">{lab.courseConcepts.map((concept, index) => <article className="concept-card" key={`${concept.title}-${index}`}><span className="concept-index">{String(index + 1).padStart(2, "0")}</span><h3>{concept.title}</h3><p>{concept.explanation}</p><small><strong>À quoi ça sert</strong>{concept.useCase}</small></article>)}</div>
      </ContentPanel>
      <ContentPanel title="Commandes à apprendre" subtitle="Exécution simulée uniquement dans le périmètre pédagogique.">
        <div className="command-study-list">{lab.courseCommands.map((item, index) => <article className="command-study-card" key={`${item.command}-${index}`}><div className="command-code"><Code2 size={15} /><code>{item.command}</code></div><p>{item.purpose}</p><small><strong>Quand l’utiliser</strong>{item.whenToUse}</small></article>)}</div>
      </ContentPanel>
    </div>
  );
}

function GuiPanel({ lab, triageDone, onTriage }: { lab: CyberLab; triageDone: boolean; onTriage: () => void }) {
  const eventTitle = lab.moduleApc.includes("SOC") || lab.moduleApc.includes("Incidents") ? "Authentification anormale détectée" : "Nouvelle observation de sécurité";
  return (
    <ContentPanel title="Console GUI / SOC" subtitle="Vue de supervision pédagogique liée au scénario sélectionné.">
      <div className="soc-dashboard"><div className="soc-dashboard-top"><span><MonitorCog size={17} /> ISTA · CENTRE DE SUPERVISION</span><Tag tone={triageDone ? "green" : "coral"}>{triageDone ? "TRAITÉE" : "À ANALYSER"}</Tag></div><div className="soc-kpi-row"><div><small>ALERTES OUVERTES</small><strong>{triageDone ? "00" : "01"}</strong></div><div><small>HÔTE DU LAB</small><strong>192.168.56.10</strong></div><div><small>PRIORITÉ</small><strong className="priority-high">ÉLEVÉE</strong></div></div><article className="soc-alert-card"><span className="alert-time">AUJOURD’HUI · ÉVÉNEMENT SIMULÉ</span><h3>{eventTitle}</h3><p>{lab.scenario}</p><div className="alert-indicators"><span>Source : hôte de laboratoire</span><span>MITRE : {lab.mitreTechnique}</span><span>Statut : {triageDone ? "résolu" : "en cours"}</span></div><button className="button-primary" disabled={triageDone} onClick={onTriage}><span>{triageDone ? "Triage terminé" : "Marquer le triage comme effectué"}</span>{triageDone ? <Check size={16} /> : <ArrowRight size={16} />}</button></article><div className="soc-timeline"><span className="timeline-line" /><div><i className="timeline-dot dot-cyan" /><span><strong>Événement collecté</strong><small>La télémétrie du scénario est disponible.</small></span></div><div><i className={`timeline-dot${triageDone ? " dot-green" : " dot-amber"}`} /><span><strong>{triageDone ? "Analyse consignée" : "En attente de votre analyse"}</strong><small>Cette démonstration ne contacte aucun système externe.</small></span></div></div></div>
    </ContentPanel>
  );
}

const scenarios = [
  { id: "web", title: "Incident Web", description: "Injection détectée sur une application de test.", step: "Valider la preuve puis appliquer la requête préparée.", output: "Simulation : paramètre isolé · contrôle d’entrée activé · journal conservé." },
  { id: "network", title: "Trafic réseau", description: "Flux inhabituel dans le segment du laboratoire.", step: "Identifier le flux, confirmer le périmètre et limiter la règle.", output: "Simulation : flux identifié · règle de filtrage proposée · trafic réel inchangé." },
  { id: "incident", title: "Réponse SOC", description: "Signal de compromission à qualifier et contenir.", step: "Corréler les événements et isoler la cible simulée.", output: "Simulation : hôte isolé dans le scénario · preuves conservées · aucun réseau touché." },
  { id: "cloud", title: "Configuration", description: "Paramètre exposé ou service trop permissif.", step: "Vérifier l’accès puis appliquer le moindre privilège.", output: "Simulation : exposition réduite · accès réévalué · journal d’audit préservé." },
];

function SandboxPanel({ scenario, setScenario, actionDone, onAction }: { scenario: string; setScenario: (value: string) => void; actionDone: boolean; onAction: () => void }) {
  const activeScenario = scenarios.find((item) => item.id === scenario) ?? scenarios[0];
  return (
    <ContentPanel title="Bac à sable pédagogique" subtitle="Choisissez un scénario puis simulez la réponse défensive. Aucune attaque réelle n’est lancée.">
      <div className="sandbox-grid"><div className="sandbox-scenarios">{scenarios.map((item, index) => <button className={`scenario-card${item.id === scenario ? " is-active" : ""}`} key={item.id} onClick={() => setScenario(item.id)}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item.title}</strong><small>{item.description}</small></button>)}</div><div className="sandbox-workspace"><div className="sandbox-workspace-top"><Shield size={17} /><span>SIMULATEUR ISOLÉ</span><span className="sandbox-state"><i /> PRÊT</span></div><h3>{activeScenario?.title}</h3><p>{activeScenario?.step}</p><div className="sandbox-console"><span>ISTA LAB · DRY RUN</span><pre>{actionDone ? activeScenario?.output : "En attente de votre action de simulation…"}</pre></div>{actionDone ? <div className="sandbox-confirm"><CheckCircle2 size={16} /> Résultat enregistré dans cette session.</div> : null}<button className="button-primary" onClick={onAction} disabled={actionDone}><span>{actionDone ? "Simulation terminée" : "Simuler la réponse défensive"}</span>{actionDone ? <Check size={16} /> : <Play size={15} />}</button></div></div>
    </ContentPanel>
  );
}
