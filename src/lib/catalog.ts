import rawAcademy from "@/data/academy.json";

export type Difficulty = "debutant" | "intermediaire" | "avance";

export interface Question {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LabEnvironment {
  hostOs: string;
  targetOs: string;
  subnet: string;
  tools: string[];
}

export interface CourseConcept {
  title: string;
  explanation: string;
  useCase: string;
}

export interface CourseCommand {
  command: string;
  purpose: string;
  whenToUse: string;
}

export interface CyberLab {
  id: string;
  code: string;
  title: string;
  moduleApc: string;
  mitreTechnique: string;
  difficulty: Difficulty;
  baseXp: number;
  terminalXp: number;
  qcmXp: number;
  hintCostXp: number;
  solutionCostXp: number;
  estimatedMinutes: number;
  objective: string;
  scenario: string;
  environment: LabEnvironment;
  acceptedCommands: string[];
  commandKeywords: string[];
  simulatedTerminalOutput: string;
  hint: string;
  solutionSteps: string;
  qcm: Question;
  pathId: string;
  courseOverview: string;
  courseConcepts: CourseConcept[];
  courseCommands: CourseCommand[];
}

export interface QuizSet {
  id: string;
  title: string;
  relatedLabCode: string;
  moduleApc: string;
  questions: Question[];
}

export interface CertificationPath {
  id: string;
  title: string;
  subtitle: string;
  certificationExam: string;
  description: string;
  accent: "coral" | "blue" | "cyan";
  labs: CyberLab[];
  qcmSets: QuizSet[];
}

interface AcademyCatalog {
  campusName: string;
  environment: LabEnvironment;
  coreLabs: CyberLab[];
  thematicQuizzes: QuizSet[];
  exams: QuizSet[];
  certifications: CertificationPath[];
}

const academy = rawAcademy as unknown as AcademyCatalog;

export const campusName = academy.campusName;
export const environment = academy.environment;
export const coreLabs = academy.coreLabs;
export const thematicQuizzes = academy.thematicQuizzes;
export const exams = academy.exams;
export const certifications = academy.certifications;
export const certificationLabs = certifications.flatMap((path) => path.labs);
export const certificationQuizzes = certifications.flatMap((path) => path.qcmSets);
export const allLabs = [...coreLabs, ...certificationLabs];
export const allQuizzes = [...thematicQuizzes, ...certificationQuizzes];

const difficultyOrder: Record<Difficulty, number> = {
  debutant: 0,
  intermediaire: 1,
  avance: 2,
};

export const orderedCoreLabs = [...coreLabs].sort((a, b) => {
  const difficultyDifference = difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
  if (difficultyDifference !== 0) return difficultyDifference;
  const moduleDifference = a.moduleApc.localeCompare(b.moduleApc, "fr");
  return moduleDifference !== 0 ? moduleDifference : a.code.localeCompare(b.code, "fr");
});

export function getLabById(id: string): CyberLab | undefined {
  return allLabs.find((lab) => lab.id === id);
}

export function getQuizById(id: string): QuizSet | undefined {
  return allQuizzes.find((quiz) => quiz.id === id);
}

export function getCertificationById(id: string): CertificationPath | undefined {
  return certifications.find((path) => path.id === id);
}

export function getCoreLabByCode(code: string): CyberLab | undefined {
  return coreLabs.find((lab) => lab.code === code);
}

export function getCertificationQuizForLab(path: CertificationPath, code: string): QuizSet | undefined {
  return path.qcmSets.find((quiz) => quiz.relatedLabCode === code);
}
