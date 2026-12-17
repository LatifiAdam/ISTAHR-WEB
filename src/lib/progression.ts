import type { CertificationPath, CyberLab, QuizSet } from "@/lib/catalog";
import { orderedCoreLabs, thematicQuizzes } from "@/lib/catalog";

export const MAX_LIFETIME_XP = 10_000;
export const ADVANCED_UNLOCK_XP = 4_200;
export const XP_PER_CORRECT_ANSWER = 15;
export const HINT_COST_XP = 30;
export const QUIZ_PASS_PERCENT = 70;

export interface ProgressState {
  balance: number;
  lifetimeXp: number;
  usedAssistance: boolean;
  terminalDone: string[];
  labQuestionDone: string[];
  awardedQuestions: string[];
  quizBestPercent: Record<string, number>;
  quizPassed: string[];
  examBestScore: Record<string, number>;
  hintsPurchased: string[];
  solutionsPurchased: string[];
}

export const emptyProgress = (): ProgressState => ({
  balance: 0,
  lifetimeXp: 0,
  usedAssistance: false,
  terminalDone: [],
  labQuestionDone: [],
  awardedQuestions: [],
  quizBestPercent: {},
  quizPassed: [],
  examBestScore: {},
  hintsPurchased: [],
  solutionsPurchased: [],
});

export function requiredCorrectAnswers(total: number): number {
  return total <= 0 ? 0 : Math.ceil((total * QUIZ_PASS_PERCENT) / 100);
}

export function awardXpOnce(state: ProgressState, key: string, requestedXp: number): ProgressState {
  if (state.awardedQuestions.includes(key)) return state;
  const credit = Math.min(Math.max(0, requestedXp), Math.max(0, MAX_LIFETIME_XP - state.lifetimeXp));
  return {
    ...state,
    balance: Math.min(MAX_LIFETIME_XP, state.balance + credit),
    lifetimeXp: state.lifetimeXp + credit,
    awardedQuestions: [...state.awardedQuestions, key],
  };
}

export function awardTerminal(state: ProgressState, lab: CyberLab): ProgressState {
  if (state.terminalDone.includes(lab.id)) return state;
  const earned = awardXpOnce(state, `terminal:${lab.id}`, lab.terminalXp);
  return { ...earned, terminalDone: [...state.terminalDone, lab.id] };
}

export function awardLabQuestion(state: ProgressState, lab: CyberLab): ProgressState {
  if (state.labQuestionDone.includes(lab.id)) return state;
  const earned = awardXpOnce(state, `lab-question:${lab.id}`, lab.qcmXp);
  return { ...earned, labQuestionDone: [...state.labQuestionDone, lab.id] };
}

export function completeLab(state: ProgressState, labId: string): boolean {
  return state.terminalDone.includes(labId) && state.labQuestionDone.includes(labId);
}

export function recordQuizAnswer(
  state: ProgressState,
  quizId: string,
  questionIndex: number,
  isCorrect: boolean,
): ProgressState {
  return isCorrect ? awardXpOnce(state, `quiz:${quizId}:q${questionIndex}`, XP_PER_CORRECT_ANSWER) : state;
}

export function recordQuizResult(
  state: ProgressState,
  quiz: QuizSet,
  score: number,
): ProgressState {
  const total = quiz.questions.length;
  if (total <= 0) return state;
  const safeScore = Math.max(0, Math.min(total, score));
  const percent = Math.round((safeScore * 100) / total);
  const previousBest = state.quizBestPercent[quiz.id] ?? 0;
  const passed = safeScore >= requiredCorrectAnswers(total);
  return {
    ...state,
    quizBestPercent: { ...state.quizBestPercent, [quiz.id]: Math.max(previousBest, percent) },
    quizPassed: passed || state.quizPassed.includes(quiz.id) ? [...new Set([...state.quizPassed, quiz.id])] : state.quizPassed,
  };
}

export function recordExamResult(
  state: ProgressState,
  examId: string,
  score: number,
  total: number,
): ProgressState {
  const safeTotal = Math.max(0, total);
  if (safeTotal === 0) return state;
  const safeScore = Math.max(0, Math.min(safeTotal, score));
  const previousBest = state.examBestScore[examId] ?? -1;
  const improvedAnswers = Math.max(0, safeScore - Math.max(0, previousBest));
  const earned = awardXpOnceForExam(state, examId, improvedAnswers * XP_PER_CORRECT_ANSWER);
  return {
    ...earned,
    examBestScore: { ...state.examBestScore, [examId]: Math.max(safeScore, previousBest) },
  };
}

function awardXpOnceForExam(state: ProgressState, examId: string, xp: number): ProgressState {
  const credit = Math.min(Math.max(0, xp), Math.max(0, MAX_LIFETIME_XP - state.lifetimeXp));
  return {
    ...state,
    balance: Math.min(MAX_LIFETIME_XP, state.balance + credit),
    lifetimeXp: state.lifetimeXp + credit,
    awardedQuestions: state.awardedQuestions.includes(`exam:${examId}`)
      ? state.awardedQuestions
      : [...state.awardedQuestions, `exam:${examId}`],
  };
}

export function purchaseSupport(
  state: ProgressState,
  kind: "hint" | "solution",
  lab: CyberLab,
): { state: ProgressState; purchased: boolean; message: string } {
  const collection = kind === "hint" ? state.hintsPurchased : state.solutionsPurchased;
  const cost = kind === "hint" ? HINT_COST_XP : lab.solutionCostXp;
  const label = kind === "hint" ? "l’indice" : "la solution";
  if (collection.includes(lab.id)) {
    return { state: { ...state, usedAssistance: true }, purchased: true, message: `${label} est déjà débloqué.` };
  }
  if (cost <= 0 || state.balance < cost) {
    return { state, purchased: false, message: `XP insuffisants : ${label} coûte ${cost} XP (solde : ${state.balance} XP).` };
  }
  const updated = kind === "hint"
    ? [...state.hintsPurchased, lab.id]
    : [...state.solutionsPurchased, lab.id];
  return {
    state: {
      ...state,
      balance: state.balance - cost,
      usedAssistance: true,
      ...(kind === "hint" ? { hintsPurchased: updated } : { solutionsPurchased: updated }),
    },
    purchased: true,
    message: `${label} débloqué (-${cost} XP).`,
  };
}

export function isQuizComplete(state: ProgressState, quizId: string): boolean {
  return state.quizPassed.includes(quizId) || (state.quizBestPercent[quizId] ?? 0) >= QUIZ_PASS_PERCENT;
}

export function isCoreLabUnlocked(state: ProgressState, labId: string): boolean {
  const index = orderedCoreLabs.findIndex((lab) => lab.id === labId);
  if (index < 0) return false;
  const lab = orderedCoreLabs[index];
  if (!lab) return false;
  if (lab.difficulty === "avance" && state.lifetimeXp < ADVANCED_UNLOCK_XP) return false;
  if (index === 0) return true;
  const previous = orderedCoreLabs[index - 1];
  if (!previous || !completeLab(state, previous.id)) return false;
  const previousQuizzes = thematicQuizzes.filter((quiz) => quiz.relatedLabCode === previous.code);
  return previousQuizzes.every((quiz) => isQuizComplete(state, quiz.id));
}

export function isCertificationLabUnlocked(
  state: ProgressState,
  path: CertificationPath,
  labId: string,
): boolean {
  const index = path.labs.findIndex((lab) => lab.id === labId);
  if (index < 0) return false;
  if (index === 0) return true;
  const previous = path.labs[index - 1];
  const previousQuiz = path.qcmSets[index - 1];
  if (!previous || !previousQuiz) return false;
  return completeLab(state, previous.id) && isQuizComplete(state, previousQuiz.id);
}

export function isQuizUnlocked(state: ProgressState, quiz: QuizSet, labs: CyberLab[]): boolean {
  const lab = labs.find((item) => item.code === quiz.relatedLabCode);
  return Boolean(lab && completeLab(state, lab.id));
}

export function areFinalExamsUnlocked(state: ProgressState): boolean {
  return (
    state.lifetimeXp >= ADVANCED_UNLOCK_XP &&
    orderedCoreLabs.every((lab) => completeLab(state, lab.id)) &&
    thematicQuizzes.every((quiz) => isQuizComplete(state, quiz.id))
  );
}

export function sanitizeProgress(value: unknown): ProgressState {
  if (!value || typeof value !== "object") return emptyProgress();
  const saved = value as Partial<ProgressState>;
  const safeArray = (candidate: unknown): string[] =>
    Array.isArray(candidate) ? candidate.filter((entry): entry is string => typeof entry === "string") : [];
  const safeRecord = (candidate: unknown): Record<string, number> => {
    if (!candidate || typeof candidate !== "object") return {};
    return Object.fromEntries(
      Object.entries(candidate).filter((entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1])),
    );
  };
  const balance = typeof saved.balance === "number" && Number.isFinite(saved.balance) ? saved.balance : 0;
  const lifetimeXp = typeof saved.lifetimeXp === "number" && Number.isFinite(saved.lifetimeXp) ? saved.lifetimeXp : 0;
  return {
    balance: Math.max(0, Math.min(MAX_LIFETIME_XP, balance)),
    lifetimeXp: Math.max(0, Math.min(MAX_LIFETIME_XP, lifetimeXp)),
    usedAssistance: saved.usedAssistance === true,
    terminalDone: safeArray(saved.terminalDone),
    labQuestionDone: safeArray(saved.labQuestionDone),
    awardedQuestions: safeArray(saved.awardedQuestions),
    quizBestPercent: safeRecord(saved.quizBestPercent),
    quizPassed: safeArray(saved.quizPassed),
    examBestScore: safeRecord(saved.examBestScore),
    hintsPurchased: safeArray(saved.hintsPurchased),
    solutionsPurchased: safeArray(saved.solutionsPurchased),
  };
}