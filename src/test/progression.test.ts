import { describe, expect, it } from "vitest";

import { coreLabs, orderedCoreLabs, thematicQuizzes } from "@/lib/catalog";
import {
  ADVANCED_UNLOCK_XP,
  MAX_LIFETIME_XP,
  XP_PER_CORRECT_ANSWER,
  areFinalExamsUnlocked,
  awardLabQuestion,
  awardTerminal,
  awardXpOnce,
  completeLab,
  emptyProgress,
  isCoreLabUnlocked,
  isQuizComplete,
  purchaseSupport,
  recordExamResult,
  recordQuizAnswer,
  recordQuizResult,
  requiredCorrectAnswers,
} from "@/lib/progression";

const lab = coreLabs.find((item) => item.code === "LAB-01");
const quiz = thematicQuizzes[0];

if (!lab || !quiz) throw new Error("Expected source lesson data in the academy catalog");

describe("ISTA training progression", () => {
  it("uses the source 70% threshold rounded up", () => {
    expect(requiredCorrectAnswers(20)).toBe(14);
    expect(requiredCorrectAnswers(4)).toBe(3);
    expect(requiredCorrectAnswers(0)).toBe(0);
  });

  it("awards lab terminal and question XP only once, and requires both to complete a lab", () => {
    const afterTerminal = awardTerminal(emptyProgress(), lab);
    expect(afterTerminal.balance).toBe(lab.terminalXp);
    expect(completeLab(afterTerminal, lab.id)).toBe(false);

    const terminalAgain = awardTerminal(afterTerminal, lab);
    expect(terminalAgain.balance).toBe(lab.terminalXp);

    const afterQuestion = awardLabQuestion(terminalAgain, lab);
    expect(afterQuestion.balance).toBe(lab.baseXp);
    expect(completeLab(afterQuestion, lab.id)).toBe(true);
    expect(awardLabQuestion(afterQuestion, lab).balance).toBe(lab.baseXp);
  });

  it("credits each quiz question once and keeps a passed series passed on weaker retries", () => {
    const firstAnswer = recordQuizAnswer(emptyProgress(), quiz.id, 0, true);
    const repeatedAnswer = recordQuizAnswer(firstAnswer, quiz.id, 0, true);
    expect(firstAnswer.balance).toBe(XP_PER_CORRECT_ANSWER);
    expect(repeatedAnswer.balance).toBe(XP_PER_CORRECT_ANSWER);

    const passed = recordQuizResult(repeatedAnswer, quiz, 14);
    expect(isQuizComplete(passed, quiz.id)).toBe(true);
    expect(passed.quizBestPercent[quiz.id]).toBe(70);

    const weakerRetry = recordQuizResult(passed, quiz, 8);
    expect(isQuizComplete(weakerRetry, quiz.id)).toBe(true);
    expect(weakerRetry.quizBestPercent[quiz.id]).toBe(70);
  });

  it("caps lifetime XP at 10,000", () => {
    const nearCap = { ...emptyProgress(), balance: 9_990, lifetimeXp: 9_990 };
    const capped = awardXpOnce(nearCap, "last-question", 15);
    expect(capped.lifetimeXp).toBe(MAX_LIFETIME_XP);
    expect(capped.balance).toBe(MAX_LIFETIME_XP);
    expect(awardXpOnce(capped, "last-question", 15).balance).toBe(MAX_LIFETIME_XP);
  });

  it("does not allow hint or solution purchases to overdraw XP", () => {
    const insufficient = { ...emptyProgress(), balance: lab.solutionCostXp - 1 };
    const rejected = purchaseSupport(insufficient, "solution", lab);
    expect(rejected.purchased).toBe(false);
    expect(rejected.state.balance).toBe(lab.solutionCostXp - 1);

    const funded = { ...emptyProgress(), balance: lab.solutionCostXp };
    const purchased = purchaseSupport(funded, "solution", lab);
    expect(purchased.purchased).toBe(true);
    expect(purchased.state.balance).toBe(0);
    expect(purchased.state.usedAssistance).toBe(true);
  });

  it("only awards exam XP for correct answers above the saved best score", () => {
    const firstTry = recordExamResult(emptyProgress(), "exam-test", 20, 40);
    expect(firstTry.balance).toBe(300);
    expect(firstTry.examBestScore["exam-test"]).toBe(20);

    const improved = recordExamResult(firstTry, "exam-test", 22, 40);
    expect(improved.balance).toBe(330);
    expect(improved.examBestScore["exam-test"]).toBe(22);

    const weaker = recordExamResult(improved, "exam-test", 21, 40);
    expect(weaker.balance).toBe(330);
    expect(weaker.examBestScore["exam-test"]).toBe(22);
  });

  it("requires the 4,200 lifetime XP threshold and completed prerequisites for advanced labs and final exams", () => {
    const advancedLab = orderedCoreLabs.find((item) => item.difficulty === "avance");
    if (!advancedLab) throw new Error("Expected advanced labs in the source catalog");
    const allOtherLabs = orderedCoreLabs.filter((item) => item.id !== advancedLab.id);
    const readyState = {
      ...emptyProgress(),
      terminalDone: allOtherLabs.map((item) => item.id),
      labQuestionDone: allOtherLabs.map((item) => item.id),
      quizPassed: thematicQuizzes.map((item) => item.id),
      lifetimeXp: ADVANCED_UNLOCK_XP - 1,
    };
    expect(isCoreLabUnlocked(readyState, advancedLab.id)).toBe(false);
    expect(areFinalExamsUnlocked(readyState)).toBe(false);
    const thresholdMet = { ...readyState, lifetimeXp: ADVANCED_UNLOCK_XP };
    expect(isCoreLabUnlocked(thresholdMet, advancedLab.id)).toBe(true);
    expect(areFinalExamsUnlocked(thresholdMet)).toBe(false);
  });
});