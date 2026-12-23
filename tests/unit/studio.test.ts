import { describe, expect, it } from 'vitest';
import {
  XP_FLASHCARD_CORRECT,
  XP_FLASHCARD_MASTERY,
  XP_LESSON_COMPLETE,
  XP_QA_FIRST_CORRECT,
  createInitialStudioState,
  recordFlashcardReview,
  recordQAAnswer,
  recordSectionCheck,
  updateStreak,
} from '../../src/lib/studio';

describe('studio gamification engine', () => {
  it('tracks daily streaks and resets on > 1 day gap', () => {
    let s = createInitialStudioState();
    s = updateStreak(s, '2026-12-20');
    expect(s.streak).toBe(1);
    expect(s.lastActiveDate).toBe('2026-12-20');

    // Same day preserves streak
    s = updateStreak(s, '2026-12-20');
    expect(s.streak).toBe(1);

    // Next day increments
    s = updateStreak(s, '2026-12-21');
    expect(s.streak).toBe(2);

    // Gap of 2 days resets to 1
    s = updateStreak(s, '2026-12-23');
    expect(s.streak).toBe(1);
    expect(s.lastActiveDate).toBe('2026-12-23');
  });

  it('awards +25 XP once when all sections of a lesson are passed', () => {
    let s = createInitialStudioState();
    const sections = ['s1', 's2'];

    const wrong = recordSectionCheck(s, 'l1', 's1', sections, false, '2026-12-23');
    expect(wrong.xpEarned).toBe(0);

    const first = recordSectionCheck(s, 'l1', 's1', sections, true, '2026-12-23');
    expect(first.xpEarned).toBe(0);
    s = first.state;

    const done = recordSectionCheck(s, 'l1', 's2', sections, true, '2026-12-23');
    expect(done.xpEarned).toBe(XP_LESSON_COMPLETE);
    expect(done.state.xp).toBe(25);
    expect(done.state.completedLessons).toContain('l1');
    s = done.state;

    // Re-passing does not re-award XP
    const repeat = recordSectionCheck(s, 'l1', 's2', sections, true, '2026-12-23');
    expect(repeat.xpEarned).toBe(0);
    expect(repeat.state.xp).toBe(25);
  });

  it('promotes flashcards through 3 Leitner boxes and awards mastery bonus once', () => {
    let s = createInitialStudioState();
    const now = 1_700_000_000_000;

    // Box 1 -> Box 2 (+5 XP)
    const r1 = recordFlashcardReview(s, 'fc-1', true, now, '2026-12-23');
    expect(r1.xpEarned).toBe(XP_FLASHCARD_CORRECT);
    expect(r1.state.flashcards['fc-1'].box).toBe(2);
    s = r1.state;

    // Box 2 -> Box 3 (+5 XP + 15 XP mastery = 20 XP)
    const r2 = recordFlashcardReview(s, 'fc-1', true, now, '2026-12-23');
    expect(r2.xpEarned).toBe(XP_FLASHCARD_CORRECT + XP_FLASHCARD_MASTERY);
    expect(r2.state.flashcards['fc-1'].box).toBe(3);
    s = r2.state;

    // Wrong answer demotes to Box 1, no XP
    const r3 = recordFlashcardReview(s, 'fc-1', false, now, '2026-12-23');
    expect(r3.xpEarned).toBe(0);
    expect(r3.state.flashcards['fc-1'].box).toBe(1);
    s = r3.state;

    // Back to Box 2 (+5 XP) and Box 3 (+5 XP only, mastery already awarded)
    s = recordFlashcardReview(s, 'fc-1', true, now, '2026-12-23').state;
    const r4 = recordFlashcardReview(s, 'fc-1', true, now, '2026-12-23');
    expect(r4.xpEarned).toBe(XP_FLASHCARD_CORRECT);
    expect(r4.state.flashcards['fc-1'].box).toBe(3);
  });

  it('awards +20 XP only on the first correct Q&A answer', () => {
    let s = createInitialStudioState();

    const wrong = recordQAAnswer(s, 'qa-1', false, '2026-12-23');
    expect(wrong.xpEarned).toBe(0);
    s = wrong.state;

    const firstRight = recordQAAnswer(s, 'qa-1', true, '2026-12-23');
    expect(firstRight.xpEarned).toBe(XP_QA_FIRST_CORRECT);
    expect(firstRight.state.xp).toBe(20);
    s = firstRight.state;

    const secondRight = recordQAAnswer(s, 'qa-1', true, '2026-12-23');
    expect(secondRight.xpEarned).toBe(0);
    expect(secondRight.state.xp).toBe(20);
    expect(secondRight.state.answeredQA['qa-1'].attempts).toBe(3);
  });
});
