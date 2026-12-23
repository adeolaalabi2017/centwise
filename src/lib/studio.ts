export type LeitnerBox = 1 | 2 | 3;

export interface FlashcardProgress {
  box: LeitnerBox;
  dueAt: number;
  masteredAwarded: boolean;
}

export interface QAProgress {
  firstCorrectAwarded: boolean;
  attempts: number;
  lastCorrect: boolean;
}

export interface StudioState {
  xp: number;
  streak: number;
  lastActiveDate: string | null; // YYYY-MM-DD local date
  completedLessons: string[];
  sectionChecks: Record<string, boolean>; // `${lessonId}:${sectionId}` -> true
  flashcards: Record<string, FlashcardProgress>;
  answeredQA: Record<string, QAProgress>;
}

export interface StudioActionResult {
  state: StudioState;
  xpEarned: number;
  message: string | null;
}

export const STORAGE_KEY = 'centwise-studio-v1';

export const XP_LESSON_COMPLETE = 25;
export const XP_FLASHCARD_CORRECT = 5;
export const XP_FLASHCARD_MASTERY = 15;
export const XP_QA_FIRST_CORRECT = 20;

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialStudioState(): StudioState {
  return {
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    completedLessons: [],
    sectionChecks: {},
    flashcards: {},
    answeredQA: {},
  };
}

export function getTodayString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateUTC(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Updates daily streak based on YYYY-MM-DD local date strings.
 * - First activity or gap > 1 day: resets streak to 1.
 * - Same day: preserves streak.
 * - Exactly 1 day gap: increments streak by 1.
 */
export function updateStreak(state: StudioState, todayStr: string): StudioState {
  if (!state.lastActiveDate) {
    return { ...state, streak: 1, lastActiveDate: todayStr };
  }
  if (state.lastActiveDate === todayStr) {
    return state;
  }
  const diffDays = Math.round(
    (parseDateUTC(todayStr) - parseDateUTC(state.lastActiveDate)) / DAY_MS
  );
  if (diffDays === 1) {
    return { ...state, streak: state.streak + 1, lastActiveDate: todayStr };
  }
  if (diffDays > 1) {
    return { ...state, streak: 1, lastActiveDate: todayStr };
  }
  // Clock moved backwards; keep existing state
  return state;
}

export function sectionCheckKey(lessonId: string, sectionId: string): string {
  return `${lessonId}:${sectionId}`;
}

export function recordSectionCheck(
  state: StudioState,
  lessonId: string,
  sectionId: string,
  sectionIds: string[],
  isCorrect: boolean,
  todayStr: string = getTodayString()
): StudioActionResult {
  if (!isCorrect) {
    return { state, xpEarned: 0, message: null };
  }

  const key = sectionCheckKey(lessonId, sectionId);
  const nextChecks = { ...state.sectionChecks, [key]: true };
  let nextState = updateStreak({ ...state, sectionChecks: nextChecks }, todayStr);

  const alreadyCompleted = state.completedLessons.includes(lessonId);
  const allPassed = sectionIds.every((id) => nextChecks[sectionCheckKey(lessonId, id)]);

  if (!alreadyCompleted && allPassed) {
    nextState = {
      ...nextState,
      xp: nextState.xp + XP_LESSON_COMPLETE,
      completedLessons: [...nextState.completedLessons, lessonId],
    };
    return {
      state: nextState,
      xpEarned: XP_LESSON_COMPLETE,
      message: `+${XP_LESSON_COMPLETE} XP — Lesson complete!`,
    };
  }

  return { state: nextState, xpEarned: 0, message: null };
}

export function getCardBox(state: StudioState, cardId: string): LeitnerBox {
  return state.flashcards[cardId]?.box ?? 1;
}

export function isCardDue(state: StudioState, cardId: string, nowMs: number = Date.now()): boolean {
  const entry = state.flashcards[cardId];
  if (!entry) return true;
  return entry.dueAt <= nowMs;
}

export function getBoxIntervalDays(box: LeitnerBox): number {
  if (box === 1) return 0;
  if (box === 2) return 2;
  return 7;
}

export function recordFlashcardReview(
  state: StudioState,
  cardId: string,
  knewIt: boolean,
  nowMs: number = Date.now(),
  todayStr: string = getTodayString()
): StudioActionResult {
  const prev: FlashcardProgress = state.flashcards[cardId] ?? {
    box: 1,
    dueAt: 0,
    masteredAwarded: false,
  };

  let nextState = updateStreak(state, todayStr);
  let xpEarned = 0;
  let message: string | null = null;
  let nextEntry: FlashcardProgress;

  if (knewIt) {
    const nextBox = (prev.box < 3 ? prev.box + 1 : 3) as LeitnerBox;
    xpEarned += XP_FLASHCARD_CORRECT;
    let masteredAwarded = prev.masteredAwarded;

    if (nextBox === 3 && !prev.masteredAwarded) {
      xpEarned += XP_FLASHCARD_MASTERY;
      masteredAwarded = true;
      message = `+${xpEarned} XP — Mastered (Box 3)!`;
    } else {
      message = `+${xpEarned} XP — Moved to Box ${nextBox}`;
    }

    nextEntry = {
      box: nextBox,
      dueAt: nowMs + getBoxIntervalDays(nextBox) * DAY_MS,
      masteredAwarded,
    };
  } else {
    nextEntry = {
      box: 1,
      dueAt: nowMs,
      masteredAwarded: prev.masteredAwarded,
    };
    message = 'Moved back to Box 1 for review';
  }

  nextState = {
    ...nextState,
    xp: nextState.xp + xpEarned,
    flashcards: {
      ...nextState.flashcards,
      [cardId]: nextEntry,
    },
  };

  return { state: nextState, xpEarned, message };
}

export function recordQAAnswer(
  state: StudioState,
  questionId: string,
  isCorrect: boolean,
  todayStr: string = getTodayString()
): StudioActionResult {
  const prev: QAProgress = state.answeredQA[questionId] ?? {
    firstCorrectAwarded: false,
    attempts: 0,
    lastCorrect: false,
  };

  let nextState = updateStreak(state, todayStr);
  let xpEarned = 0;
  let message: string | null = null;
  let firstCorrectAwarded = prev.firstCorrectAwarded;

  if (isCorrect && !prev.firstCorrectAwarded) {
    xpEarned = XP_QA_FIRST_CORRECT;
    firstCorrectAwarded = true;
    message = `+${XP_QA_FIRST_CORRECT} XP — First correct answer!`;
  }

  nextState = {
    ...nextState,
    xp: nextState.xp + xpEarned,
    answeredQA: {
      ...nextState.answeredQA,
      [questionId]: {
        firstCorrectAwarded,
        attempts: prev.attempts + 1,
        lastCorrect: isCorrect,
      },
    },
  };

  return { state: nextState, xpEarned, message };
}

export function loadStudioState(): StudioState {
  if (typeof window === 'undefined') return createInitialStudioState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStudioState();
    const parsed = JSON.parse(raw) as Partial<StudioState>;
    return {
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) ? parsed.streak : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      sectionChecks: parsed.sectionChecks && typeof parsed.sectionChecks === 'object' ? parsed.sectionChecks : {},
      flashcards: parsed.flashcards && typeof parsed.flashcards === 'object' ? parsed.flashcards : {},
      answeredQA: parsed.answeredQA && typeof parsed.answeredQA === 'object' ? parsed.answeredQA : {},
    };
  } catch {
    return createInitialStudioState();
  }
}

export function saveStudioState(state: StudioState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/privacy-mode errors
  }
}

export interface StudioLevel {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
}

const STUDIO_LEVELS: StudioLevel[] = [
  { level: 1, title: 'Starter', minXp: 0, nextXp: 50 },
  { level: 2, title: 'Saver', minXp: 50, nextXp: 150 },
  { level: 3, title: 'Planner', minXp: 150, nextXp: 300 },
  { level: 4, title: 'Investor', minXp: 300, nextXp: 550 },
  { level: 5, title: 'Strategist', minXp: 550, nextXp: 900 },
  { level: 6, title: 'Advisor', minXp: 900, nextXp: null },
];

export function getStudioLevel(xp: number): StudioLevel {
  let current = STUDIO_LEVELS[0];
  for (const lvl of STUDIO_LEVELS) {
    if (xp >= lvl.minXp) current = lvl;
  }
  return current;
}

export function exportStudioStateJson(state: StudioState): string {
  return JSON.stringify(state, null, 2);
}

export function parseStudioStateJson(raw: string): StudioState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<StudioState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) ? parsed.streak : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      sectionChecks: parsed.sectionChecks && typeof parsed.sectionChecks === 'object' ? parsed.sectionChecks : {},
      flashcards: parsed.flashcards && typeof parsed.flashcards === 'object' ? parsed.flashcards : {},
      answeredQA: parsed.answeredQA && typeof parsed.answeredQA === 'object' ? parsed.answeredQA : {},
    };
  } catch {
    return null;
  }
}
