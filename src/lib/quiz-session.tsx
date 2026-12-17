import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  RotateCcw,
  Shield,
  Trophy,
  XCircle,
} from "lucide-react";
import { Link } from "@tanstack/react-router";

import { allLabs, certifications, exams, getQuizById, type Question, type QuizSet } from "@/lib/catalog";
import { ContentPanel, EmptyState, PageHeading, ProgressMeter, Tag } from "@/lib/academy-components";
import { useProgress } from "@/lib/progress-context";
import {
  areFinalExamsUnlocked,
  isQuizUnlocked,
  recordExamResult,
  recordQuizAnswer,
  recordQuizResult,
  requiredCorrectAnswers,
} from "@/lib/progression";

function shuffleIndexes(length: number) {
  const indexes = Array.from({ length }, (_, index) => index);
  for (let index = length - 1; index > 0; index -= 1) {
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

function quizPathFor(quizId: string) {
  return certifications.find((path) => path.qcmSets.some((quiz) => quiz.id === quizId));
}

function QuizBackLink({ path }: { path: ReturnType<typeof quizPathFor> }) {
  if (path) return <Link to="/certifications/$pathId" params={{ pathId: path.id }} className="back-link"><ArrowLeft size={15} /> {path.title}</Link>;
  return <Link to="/quizzes" className="back-link"><ArrowLeft size={15} /> Tous les QCM</Link>;
}

function correctAnswer(question: Question) {
  return question.options[question.correctIndex] ?? "Réponse non disponible";
}

export function QuizSessionPage({ quizId }: { quizId: string }) {
  const { progress, ready, updateProgress } = useProgress();
  const quiz = getQuizById(quizId);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [optionOrder, setOptionOrder] = useState<number[]>([]);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  const currentQuestion = quiz?.questions[questionIndex];
  useEffect(() => {
    if (currentQuestion) setOptionOrder(shuffleIndexes(currentQuestion.options.length));
  }, [currentQuestion?.question]);

  if (!ready) return <div className="page-loading">Chargement de la session…</div>;
  if (!quiz) return <EmptyState title="QCM introuvable" body="Cette série n’existe pas dans le catalogue." />;
  const path = quizPathFor(quiz.id);
  const isUnlocked = isQuizUnlocked(progress, quiz, allLabs);
  if (!isUnlocked) {
    return <div className="page-stack"><PageHeading eyebrow="SESSION VERROUILLÉE" title="Terminez d’abord le laboratoire associé" description={`Le QCM ${quiz.title} est disponible après validation de ${quiz.relatedLabCode}.`} /><EmptyState locked title="Série non disponible" body="Validez le terminal et le QCM du laboratoire associé pour ouvrir cette série." />{path ? <Link to="/certifications/$pathId" params={{ pathId: path.id }} className="back-link"><ArrowLeft size={15} /> Revenir au parcours</Link> : <Link to="/quizzes" className="back-link"><ArrowLeft size={15} /> Revenir aux QCM</Link>}</div>;
  }

  const isFinished = finalScore !== null;
  const lastQuestion = questionIndex === quiz.questions.length - 1;

  const submitAnswer = () => {
    if (selected === null || submitted || !currentQuestion) return;
    const correct = selected === currentQuestion.correctIndex;
    setAnswers((current) => ({ ...current, [questionIndex]: selected }));
    setSubmitted(true);
    updateProgress((current) => recordQuizAnswer(current, quiz.id, questionIndex, correct));
  };

  const advance = () => {
    if (!submitted || !currentQuestion) return;
    if (!lastQuestion) {
      setQuestionIndex((current) => current + 1);
      setSelected(null);
      setSubmitted(false);
      return;
    }
    const score = quiz.questions.reduce((total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0), 0);
    updateProgress((current) => recordQuizResult(current, quiz, score));
    setFinalScore(score);
  };

  const restart = () => {
    setQuestionIndex(0);
    setSelected(null);
    setSubmitted(false);
    setAnswers({});
    setFinalScore(null);
  };

  if (isFinished) {
    const score = finalScore ?? 0;
    const passed = score >= requiredCorrectAnswers(quiz.questions.length);
    const percent = Math.round((score * 100) / Math.max(1, quiz.questions.length));
    return (
      <div className="page-stack quiz-session-page">
        <QuizBackLink path={path} />
        <PageHeading eyebrow="RÉSULTAT DE LA SESSION" title={passed ? "Série validée." : "Continuez à vous entraîner."} description={passed ? "Votre progression est enregistrée. La validation reste acquise lors des prochaines tentatives." : `Il faut ${requiredCorrectAnswers(quiz.questions.length)} bonnes réponses pour valider cette série. Votre meilleur score est conservé.`} action={<Tag tone={passed ? "green" : "coral"}>{passed ? "VALIDÉ" : "À REVOIR"}</Tag>} />
        <section className={`quiz-result-card${passed ? " result-passed" : ""}`}><div className="result-score-ring"><strong>{percent}<small>%</small></strong><span>{score} / {quiz.questions.length}</span></div><div className="result-summary"><span className="question-kicker">{quiz.title}</span><h2>{passed ? "Excellent travail." : "Reprenez les notions clés."}</h2><p>{passed ? "Vous avez atteint le seuil de validation de 70 %. Les bonnes réponses ne rapportent des XP qu’une seule fois." : `Encore ${Math.max(0, requiredCorrectAnswers(quiz.questions.length) - score)} bonne(s) réponse(s) pour atteindre le seuil de 70 %.`}</p><div className="result-actions"><button className="button-primary" onClick={restart}><span>Recommencer</span><RotateCcw size={15} /></button>{path ? <Link to="/certifications/$pathId" params={{ pathId: path.id }} className="text-link">Carte de compétences <ArrowRight size={15} /></Link> : <Link to="/quizzes" className="text-link">Tous les QCM <ArrowRight size={15} /></Link>}</div></div></section>
        <ContentPanel title="Correction complète" subtitle="Vos réponses, la bonne réponse et l’explication de chaque question.">
          <div className="review-list">{quiz.questions.map((question, index) => { const answer = answers[index] ?? null; const correct = answer === question.correctIndex; return <article className={`review-item${correct ? " review-correct" : " review-wrong"}`} key={`${index}-${question.question}`}><div className="review-number">{String(index + 1).padStart(2, "0")}</div><div><h3>{question.question}</h3><p><strong>Votre réponse :</strong> {answer === null ? "Sans réponse" : question.options[answer] ?? "Réponse inconnue"}</p><p><strong>Bonne réponse :</strong> {correctAnswer(question)}</p><small>{question.explanation}</small></div>{correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}</article>; })}</div>
        </ContentPanel>
      </div>
    );
  }

  if (!currentQuestion) return <EmptyState title="Aucune question disponible" body="Cette série ne contient pas encore de questions." />;
  const selectedIsCorrect = submitted && selected === currentQuestion.correctIndex;
  const selectedIsWrong = submitted && selected !== null && !selectedIsCorrect;

  return (
    <div className="page-stack quiz-session-page">
      <QuizBackLink path={path} />
      <div className="session-topline"><div><span className="page-eyebrow"><span className="eyebrow-line" />SESSION DE QCM</span><h1>{quiz.title}</h1></div><Tag tone="amber">+15 XP / bonne réponse</Tag></div>
      <ContentPanel title={`Question ${questionIndex + 1} / ${quiz.questions.length}`} subtitle={quiz.moduleApc} className="question-panel">
        <ProgressMeter value={(questionIndex + 1) / quiz.questions.length} label="Progression de la série" />
        <div className="session-question"><span className="question-kicker">{quiz.relatedLabCode} · QUESTION {String(questionIndex + 1).padStart(2, "0")}</span><h2>{currentQuestion.question}</h2></div>
        <div className="answer-options">{optionOrder.map((optionIndex) => { const option = currentQuestion.options[optionIndex]; if (option === undefined) return null; const isCorrect = submitted && optionIndex === currentQuestion.correctIndex; const isWrong = submitted && selected === optionIndex && !isCorrect; return <button key={`${optionIndex}-${option}`} className={`answer-option${selected === optionIndex ? " is-selected" : ""}${isCorrect ? " is-correct" : ""}${isWrong ? " is-wrong" : ""}`} aria-pressed={selected === optionIndex} disabled={submitted} onClick={() => setSelected(optionIndex)}><span className="answer-letter">{String.fromCharCode(65 + optionIndex)}</span><span>{option}</span>{isCorrect ? <CheckCircle2 size={17} /> : isWrong ? <XCircle size={17} /> : null}</button>; })}</div>
        {submitted ? <div className={`answer-feedback${selectedIsCorrect ? " feedback-correct" : " feedback-wrong"}`} role="status"><strong>{selectedIsCorrect ? "Bonne réponse" : "Réponse incorrecte"}</strong><p>{currentQuestion.explanation}</p><small>{selectedIsCorrect ? "+15 XP si cette réponse n’avait pas déjà été validée." : `La bonne réponse était : ${correctAnswer(currentQuestion)}`}</small></div> : null}
        <div className="session-control-row"><span>{submitted ? `${Object.values(answers).filter((value) => value !== null).length} réponse(s) enregistrée(s)` : "Sélectionnez une réponse puis validez votre choix."}</span>{submitted ? <button className="button-primary" onClick={advance}><span>{lastQuestion ? "Voir mon résultat" : "Question suivante"}</span><ArrowRight size={16} /></button> : <button className="button-primary" onClick={submitAnswer} disabled={selected === null}><span>Valider ma réponse</span><ArrowRight size={16} /></button>}</div>
      </ContentPanel>
      <div className="session-safety"><Shield size={15} /> Votre progression et vos meilleurs scores restent enregistrés dans ce navigateur.</div>
    </div>
  );
}

export function ExamSessionPage({ examId }: { examId: string }) {
  const { progress, ready, updateProgress } = useProgress();
  const exam = exams.find((item) => item.id === examId);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [optionOrder, setOptionOrder] = useState<number[]>([]);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const question = exam?.questions[questionIndex];

  useEffect(() => {
    if (question) setOptionOrder(shuffleIndexes(question.options.length));
  }, [question?.question]);

  if (!ready) return <div className="page-loading">Chargement de l’examen…</div>;
  if (!exam) return <EmptyState title="Examen introuvable" body="Cet examen ne figure pas dans le catalogue." />;
  if (!areFinalExamsUnlocked(progress)) return <div className="page-stack"><PageHeading eyebrow="EXAMEN VERROUILLÉ" title="Continuez le parcours ISTA" description="Les examens blancs s’ouvrent après la validation de tous les laboratoires et QCM thématiques, avec au moins 4 200 XP cumulés." /><EmptyState locked title="Accès non disponible" body={`${progress.lifetimeXp.toLocaleString("fr-FR")} / 4 200 XP cumulés. Terminez les étapes prérequises depuis le parcours ISTA.`} /><Link to="/exams" className="back-link"><ArrowLeft size={15} /> Revenir aux examens</Link></div>;

  const previousBest = progress.examBestScore[exam.id] ?? -1;
  const lastQuestion = questionIndex === exam.questions.length - 1;

  const advance = () => {
    if (!submitted || !question) return;
    if (!lastQuestion) {
      setQuestionIndex((current) => current + 1);
      setSelected(null);
      setSubmitted(false);
      return;
    }
    const score = exam.questions.reduce((total, item, index) => total + (answers[index] === item.correctIndex ? 1 : 0), 0);
    updateProgress((current) => recordExamResult(current, exam.id, score, exam.questions.length));
    setFinalScore(score);
  };

  const restart = () => {
    setQuestionIndex(0);
    setSelected(null);
    setSubmitted(false);
    setAnswers({});
    setFinalScore(null);
  };

  if (finalScore !== null) {
    const improved = Math.max(0, finalScore - Math.max(0, previousBest));
    return <div className="page-stack quiz-session-page"><Link to="/exams" className="back-link"><ArrowLeft size={15} /> Examens blancs</Link><PageHeading eyebrow="RÉSULTAT DE L’EXAMEN" title="Évaluation terminée." description="Votre score et votre meilleur résultat sont enregistrés pour cette session." action={<Tag tone={finalScore === exam.questions.length ? "green" : "amber"}>{finalScore} / {exam.questions.length}</Tag>} /><section className="quiz-result-card result-passed"><div className="result-score-ring"><strong>{finalScore}<small>/{exam.questions.length}</small></strong><span>RÉSULTAT</span></div><div className="result-summary"><span className="question-kicker">{exam.title}</span><h2>{finalScore === exam.questions.length ? "Score parfait." : "Continuez à progresser."}</h2><p>XP obtenus cette fois : +{improved * 15}. Les questions déjà réussies ne rapportent pas d’XP une seconde fois.</p><div className="result-actions"><button className="button-primary" onClick={restart}><span>Recommencer l’examen</span><RotateCcw size={15} /></button><Link to="/exams" className="text-link">Retour aux examens <ArrowRight size={15} /></Link></div></div></section><ContentPanel title="Correction de l’examen" subtitle="Reprenez chaque réponse et son explication."><div className="review-list">{exam.questions.map((item, index) => { const answer = answers[index] ?? null; const correct = answer === item.correctIndex; return <article className={`review-item${correct ? " review-correct" : " review-wrong"}`} key={`${index}-${item.question}`}><div className="review-number">{String(index + 1).padStart(2, "0")}</div><div><h3>{item.question}</h3><p><strong>Votre réponse :</strong> {answer === null ? "Sans réponse" : item.options[answer] ?? "Réponse inconnue"}</p><p><strong>Bonne réponse :</strong> {correctAnswer(item)}</p><small>{item.explanation}</small></div>{correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}</article>; })}</div></ContentPanel></div>;
  }

  if (!question) return <EmptyState title="Aucune question disponible" body="Cet examen ne contient pas encore de questions." />;
  const isCorrect = submitted && selected === question.correctIndex;
  return <div className="page-stack quiz-session-page"><Link to="/exams" className="back-link"><ArrowLeft size={15} /> Examens blancs</Link><div className="session-topline"><div><span className="page-eyebrow"><span className="eyebrow-line" />EXAMEN BLANC · {exam.questions.length} QUESTIONS</span><h1>{exam.title}</h1></div><Tag tone="amber"><Trophy size={13} /> {previousBest < 0 ? "Aucun essai" : `Meilleur ${previousBest}/${exam.questions.length}`}</Tag></div><ContentPanel title={`Question ${questionIndex + 1} / ${exam.questions.length}`} subtitle={exam.moduleApc} className="question-panel"><ProgressMeter value={(questionIndex + 1) / exam.questions.length} label="Progression de l’examen" /><div className="session-question"><span className="question-kicker">QUESTION {String(questionIndex + 1).padStart(2, "0")}</span><h2>{question.question}</h2></div><div className="answer-options">{optionOrder.map((optionIndex) => { const option = question.options[optionIndex]; if (option === undefined) return null; const correct = submitted && optionIndex === question.correctIndex; const wrong = submitted && selected === optionIndex && !correct; return <button key={`${optionIndex}-${option}`} className={`answer-option${selected === optionIndex ? " is-selected" : ""}${correct ? " is-correct" : ""}${wrong ? " is-wrong" : ""}`} aria-pressed={selected === optionIndex} disabled={submitted} onClick={() => { setSelected(optionIndex); setAnswers((current) => ({ ...current, [questionIndex]: optionIndex })); }}><span className="answer-letter">{String.fromCharCode(65 + optionIndex)}</span><span>{option}</span>{correct ? <CheckCircle2 size={17} /> : wrong ? <XCircle size={17} /> : null}</button>; })}</div>{submitted ? <div className={`answer-feedback${isCorrect ? " feedback-correct" : " feedback-wrong"}`} role="status"><strong>{isCorrect ? "Bonne réponse" : "Réponse incorrecte"}</strong><p>{question.explanation}</p><small>Les XP sont calculés à la fin, selon l’amélioration par rapport à votre meilleur score.</small></div> : null}<div className="session-control-row"><span>Meilleur score : {Math.max(0, previousBest)} / {exam.questions.length}</span>{submitted ? <button className="button-primary" onClick={advance}><span>{lastQuestion ? "Terminer et voir le corrigé" : "Question suivante"}</span><ArrowRight size={16} /></button> : <button className="button-primary" disabled={selected === null} onClick={() => setSubmitted(true)}><span>Valider ma réponse</span><ArrowRight size={16} /></button>}</div></ContentPanel><div className="session-safety"><Shield size={15} /> Chaque bonne réponse rapporte jusqu’à 15 XP, sans doublons.</div></div>;
}
