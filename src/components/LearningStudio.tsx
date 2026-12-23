import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  STUDIO_FLASHCARDS,
  STUDIO_LESSONS,
  STUDIO_QA,
  type StudioLesson,
} from '../data/studio';
import {
  createInitialStudioState,
  exportStudioStateJson,
  getCardBox,
  getStudioLevel,
  isCardDue,
  loadStudioState,
  parseStudioStateJson,
  recordFlashcardReview,
  recordQAAnswer,
  recordSectionCheck,
  saveStudioState,
  sectionCheckKey,
  type StudioState,
} from '../lib/studio';

type StudioTab = 'learn' | 'flashcards' | 'qa';

export function LearningStudio() {
  const [state, setState] = useState<StudioState>(() => createInitialStudioState());
  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<StudioTab>('learn');
  const [activeLessonId, setActiveLessonId] = useState<string>(STUDIO_LESSONS[0].id);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [qaSelections, setQaSelections] = useState<Record<string, number>>({});
  const [qaTopic, setQaTopic] = useState<string>('All');
  const [cardFilter, setCardFilter] = useState<'due' | 'all'>('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadStudioState();
    setState(loaded);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveStudioState(state);
    }
  }, [state, hydrated]);

  const showToast = (msg: string | null) => {
    if (!msg) return;
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const activeLesson: StudioLesson =
    STUDIO_LESSONS.find((l) => l.id === activeLessonId) ?? STUDIO_LESSONS[0];

  const boxCounts = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0 };
    for (const card of STUDIO_FLASHCARDS) {
      counts[getCardBox(state, card.id)] += 1;
    }
    return counts;
  }, [state]);

  const visibleCards = useMemo(() => {
    if (cardFilter === 'due') {
      return STUDIO_FLASHCARDS.filter((c) => isCardDue(state, c.id));
    }
    return STUDIO_FLASHCARDS;
  }, [state, cardFilter]);

  const currentCard = visibleCards.length > 0 ? visibleCards[cardIndex % visibleCards.length] : null;

  const qaTopics = useMemo(() => {
    return ['All', ...Array.from(new Set(STUDIO_QA.map((q) => q.topic)))];
  }, []);

  const filteredQA = useMemo(() => {
    return qaTopic === 'All' ? STUDIO_QA : STUDIO_QA.filter((q) => q.topic === qaTopic);
  }, [qaTopic]);

  const handleLessonAnswer = (lesson: StudioLesson, sectionId: string, optionIdx: number, correctIdx: number) => {
    const key = sectionCheckKey(lesson.id, sectionId);
    setSelectedAnswers((prev) => ({ ...prev, [key]: optionIdx }));
    const sectionIds = lesson.sections.map((s) => s.id);
    const res = recordSectionCheck(state, lesson.id, sectionId, sectionIds, optionIdx === correctIdx);
    setState(res.state);
    showToast(res.message);
  };

  const handleCardGrade = (knewIt: boolean) => {
    if (!currentCard) return;
    const res = recordFlashcardReview(state, currentCard.id, knewIt);
    setState(res.state);
    showToast(res.message);
    setFlipped(false);
    setCardIndex((prev) => (visibleCards.length > 1 ? (prev + 1) % visibleCards.length : 0));
  };

  const handleQAAnswer = (questionId: string, optionIdx: number, correctIdx: number) => {
    setQaSelections((prev) => ({ ...prev, [questionId]: optionIdx }));
    const res = recordQAAnswer(state, questionId, optionIdx === correctIdx);
    setState(res.state);
    showToast(res.message);
  };

  const handleExport = () => {
    const blob = new Blob([exportStudioStateJson(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'centwise-learn-progress.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Progress exported');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      const parsed = parseStudioStateJson(text);
      if (!parsed) {
        showToast('Invalid progress JSON file');
        return;
      }
      setState(parsed);
      showToast('Progress imported!');
    };
    input.click();
  };

  const handleReset = () => {
    if (typeof window !== 'undefined' && !window.confirm('Reset all XP, streak, lesson progress, and flashcard boxes?')) {
      return;
    }
    const fresh = createInitialStudioState();
    setState(fresh);
    setSelectedAnswers({});
    setQaSelections({});
    setCardIndex(0);
    setFlipped(false);
    showToast('Studio progress reset');
  };

  const level = getStudioLevel(state.xp);

  return (
    <div class="studio-wrap">
      {toast && (
        <div class="studio-toast" role="status" aria-live="polite" data-testid="studio-toast">
          {toast}
        </div>
      )}

      <div class="studio-stats" aria-label="Study progress">
        <div class="studio-stat">
          <span class="studio-stat-label">Total XP</span>
          <strong class="studio-stat-value" data-testid="studio-xp">{state.xp} XP</strong>
        </div>
        <div class="studio-stat">
          <span class="studio-stat-label">Rank · Lv. {level.level}</span>
          <strong class="studio-stat-value" data-testid="studio-rank">{level.title}</strong>
        </div>
        <div class="studio-stat">
          <span class="studio-stat-label">Daily Streak</span>
          <strong class="studio-stat-value" data-testid="studio-streak">
            {state.streak} {state.streak === 1 ? 'day' : 'days'}
          </strong>
        </div>
        <div class="studio-stat">
          <span class="studio-stat-label">Mastered (Box 3)</span>
          <strong class="studio-stat-value">
            {boxCounts[3]} / {STUDIO_FLASHCARDS.length}
          </strong>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn" onClick={handleExport}>Export</button>
          <button type="button" class="btn" onClick={handleImport}>Import</button>
          <button type="button" class="btn studio-reset-btn" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      <div class="studio-tabs" role="tablist" aria-label="Studio modes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'learn'}
          class={`studio-tab ${tab === 'learn' ? 'is-active' : ''}`}
          onClick={() => setTab('learn')}
        >
          Learn ({STUDIO_LESSONS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'flashcards'}
          class={`studio-tab ${tab === 'flashcards' ? 'is-active' : ''}`}
          onClick={() => setTab('flashcards')}
        >
          Flashcards ({STUDIO_FLASHCARDS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'qa'}
          class={`studio-tab ${tab === 'qa' ? 'is-active' : ''}`}
          onClick={() => setTab('qa')}
        >
          Q&amp;A ({STUDIO_QA.length})
        </button>
      </div>

      {tab === 'learn' && (
        <div class="studio-learn-grid">
          <aside class="studio-lesson-list" aria-label="Lessons">
            {STUDIO_LESSONS.map((lesson) => {
              const done = state.completedLessons.includes(lesson.id);
              const active = lesson.id === activeLesson.id;
              return (
                <button
                  type="button"
                  key={lesson.id}
                  class={`studio-lesson-btn ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
                  onClick={() => setActiveLessonId(lesson.id)}
                >
                  <div class="studio-lesson-meta">
                    <span>{lesson.topic}</span>
                    <span>{done ? 'Done · +25 XP' : `${lesson.minutes} min`}</span>
                  </div>
                  <strong>{lesson.title}</strong>
                </button>
              );
            })}
          </aside>

          <article class="studio-lesson-body">
            <header class="studio-lesson-header">
              <h2>{activeLesson.title}</h2>
              <p>{activeLesson.summary}</p>
              {state.completedLessons.includes(activeLesson.id) && (
                <span class="studio-badge-done">Completed (+25 XP earned)</span>
              )}
            </header>

            {activeLesson.sections.map((section, sIdx) => {
              const key = sectionCheckKey(activeLesson.id, section.id);
              const passed = Boolean(state.sectionChecks[key]);
              const chosen = selectedAnswers[key];
              const hasAnswered = chosen !== undefined;
              const isRight = hasAnswered && chosen === section.question.correctIndex;

              return (
                <section key={section.id} class="studio-section-card">
                  <div class="studio-section-head">
                    <h3>
                      {sIdx + 1}. {section.title}
                    </h3>
                    {passed && <span class="studio-pill-pass">Passed</span>}
                  </div>
                  {section.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                  <div class="studio-takeaway">
                    <strong>Key takeaway:</strong> {section.takeaway}
                    {section.calculatorSlug && (
                      <>
                        {' '}
                        <a href={`/${section.calculatorSlug}`}>
                          Open {section.calculatorLabel ?? 'calculator'} →
                        </a>
                      </>
                    )}
                  </div>

                  <div class="studio-check">
                    <p class="studio-check-prompt">{section.question.prompt}</p>
                    <div class="studio-options">
                      {section.question.options.map((opt, idx) => {
                        let cls = 'studio-option';
                        if (hasAnswered && idx === chosen) {
                          cls += idx === section.question.correctIndex ? ' is-correct' : ' is-wrong';
                        } else if (passed && idx === section.question.correctIndex) {
                          cls += ' is-correct';
                        }
                        return (
                          <button
                            type="button"
                            key={idx}
                            class={cls}
                            onClick={() =>
                              handleLessonAnswer(activeLesson, section.id, idx, section.question.correctIndex)
                            }
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {(hasAnswered || passed) && (
                      <p class={`studio-feedback ${isRight || passed ? 'is-ok' : 'is-err'}`}>
                        {isRight || passed ? 'Correct. ' : 'Not quite — try again. '}
                        {section.question.explanation}
                      </p>
                    )}
                  </div>
                </section>
              );
            })}
          </article>
        </div>
      )}

      {tab === 'flashcards' && (
        <div class="studio-flashcards">
          <div class="studio-box-meter" aria-label="Leitner box distribution">
            <div class="studio-box-pill">
              <strong>Box 1</strong> New / Review ({boxCounts[1]})
            </div>
            <div class="studio-box-pill">
              <strong>Box 2</strong> Learning ({boxCounts[2]})
            </div>
            <div class="studio-box-pill is-mastered">
              <strong>Box 3</strong> Mastered ({boxCounts[3]})
            </div>
          </div>

          <div class="studio-fc-toolbar">
            <button
              type="button"
              class={`btn ${cardFilter === 'all' ? 'btn-primary' : ''}`}
              onClick={() => {
                setCardFilter('all');
                setCardIndex(0);
                setFlipped(false);
              }}
            >
              All Cards ({STUDIO_FLASHCARDS.length})
            </button>
            <button
              type="button"
              class={`btn ${cardFilter === 'due' ? 'btn-primary' : ''}`}
              onClick={() => {
                setCardFilter('due');
                setCardIndex(0);
                setFlipped(false);
              }}
            >
              Due Now ({STUDIO_FLASHCARDS.filter((c) => isCardDue(state, c.id)).length})
            </button>
          </div>

          {currentCard ? (
            <div class="studio-fc-stage">
              <button
                type="button"
                class={`studio-flashcard ${flipped ? 'is-flipped' : ''}`}
                onClick={() => setFlipped((f) => !f)}
                aria-label={flipped ? 'Show front of flashcard' : 'Show answer'}
                data-testid="flashcard-stage"
              >
                <span class="studio-fc-top">
                  <span>{currentCard.topic}</span>
                  <span>Box {getCardBox(state, currentCard.id)}</span>
                </span>
                <span class="studio-fc-main">
                  {flipped ? currentCard.back : currentCard.front}
                </span>
                <span class="studio-fc-hint">
                  {flipped ? 'Click to flip back' : 'Click to reveal answer'}
                </span>
              </button>

              <div class="studio-fc-actions">
                {!flipped ? (
                  <button type="button" class="btn btn-primary" onClick={() => setFlipped(true)}>
                    Show Answer
                  </button>
                ) : (
                  <>
                    <button type="button" class="btn" onClick={() => handleCardGrade(false)}>
                      Needs Review (→ Box 1)
                    </button>
                    <button type="button" class="btn btn-primary" onClick={() => handleCardGrade(true)}>
                      Got It (+5 XP)
                    </button>
                  </>
                )}
              </div>
              {currentCard.calculatorSlug && flipped && (
                <p class="studio-fc-link">
                  <a href={`/${currentCard.calculatorSlug}`}>Try the matching calculator →</a>
                </p>
              )}
            </div>
          ) : (
            <div class="empty-state">
              All cards are caught up! Switch to <strong>All Cards</strong> for extra practice.
            </div>
          )}
        </div>
      )}

      {tab === 'qa' && (
        <div class="studio-qa">
          <div class="studio-fc-toolbar">
            {qaTopics.map((topic) => (
              <button
                type="button"
                key={topic}
                class={`btn ${qaTopic === topic ? 'btn-primary' : ''}`}
                onClick={() => setQaTopic(topic)}
              >
                {topic}
              </button>
            ))}
          </div>

          <div class="studio-qa-list">
            {filteredQA.map((item) => {
              const progress = state.answeredQA[item.id];
              const chosen = qaSelections[item.id];
              const hasAnswered = chosen !== undefined;
              const isRight = hasAnswered && chosen === item.correctIndex;

              return (
                <div key={item.id} class="studio-section-card">
                  <div class="studio-section-head">
                    <span class="studio-qa-topic">{item.topic}</span>
                    {progress?.firstCorrectAwarded && (
                      <span class="studio-pill-pass">+20 XP earned</span>
                    )}
                  </div>
                  <p class="studio-check-prompt">{item.question}</p>
                  <div class="studio-options">
                    {item.options.map((opt, idx) => {
                      let cls = 'studio-option';
                      if (hasAnswered && idx === chosen) {
                        cls += idx === item.correctIndex ? ' is-correct' : ' is-wrong';
                      }
                      return (
                        <button
                          type="button"
                          key={idx}
                          class={cls}
                          onClick={() => handleQAAnswer(item.id, idx, item.correctIndex)}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <p class={`studio-feedback ${isRight ? 'is-ok' : 'is-err'}`}>
                      {isRight ? 'Correct! ' : 'Try again. '}
                      {item.explanation}
                      {item.calculatorSlug && (
                        <>
                          {' '}
                          <a href={`/${item.calculatorSlug}`}>Open calculator →</a>
                        </>
                      )}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
