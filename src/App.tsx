import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { QuizScreen } from './components/QuizScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { QUESTIONS } from './data/subjects';
import {
  buildExportFileName,
  buildExportPayload,
  buildSummaryText,
} from './engine/format';
import { buildPresetAnswers, randomAnswers, type DemoPresetId } from './engine/presets';
import { buildQuizPages, type QuizMode } from './engine/quiz';
import {
  EMPTY_ADJUSTMENTS,
  isComplete,
  normalizeAdjustments,
  recommend,
  type AdjustmentKey,
  type Adjustments,
  type AnswerValue,
  type Answers,
} from './engine/recommend';

type Screen = 'home' | 'quiz' | 'results';

interface StoredState {
  screen: Screen;
  mode: QuizMode;
  answers: Answers;
  adjustments: Adjustments;
  pageIndex: number;
  shuffleSeed: number;
}

interface ToastState {
  id: number;
  message: string;
}

const STORAGE_KEY = 'dung-mon:state:v1';
const DEFAULT_SEED = 2026;

function sanitizeAnswers(raw: unknown): Answers {
  if (!raw || typeof raw !== 'object') return {};
  const source = raw as Record<string, unknown>;
  const result: Answers = {};
  for (const question of QUESTIONS) {
    const value = source[question.id];
    if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5) {
      result[question.id] = value as AnswerValue;
    }
  }
  return result;
}

function loadStoredState(): StoredState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const mode: QuizMode = parsed.mode === 'mixed' ? 'mixed' : 'grouped';
    const answers = sanitizeAnswers(parsed.answers);
    const complete = isComplete(answers);
    let screen: Screen = 'home';
    if (parsed.screen === 'results' && complete) screen = 'results';
    else if (parsed.screen === 'quiz') screen = 'quiz';
    const storedPage = typeof parsed.pageIndex === 'number' && Number.isFinite(parsed.pageIndex) ? parsed.pageIndex : 0;
    const storedSeed =
      typeof parsed.shuffleSeed === 'number' && Number.isFinite(parsed.shuffleSeed)
        ? Math.abs(Math.trunc(parsed.shuffleSeed)) >>> 0
        : DEFAULT_SEED;

    return {
      screen,
      mode,
      answers,
      adjustments: normalizeAdjustments(parsed.adjustments),
      pageIndex: Math.min(Math.max(Math.trunc(storedPage), 0), 12),
      shuffleSeed: storedSeed || DEFAULT_SEED,
    };
  } catch {
    return null;
  }
}

function nextSeed(): number {
  return ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function scrollPageTop(smooth: boolean): void {
  window.requestAnimationFrame(() => {
    window.scrollTo({ top: 0, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
  });
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Thử fallback bên dưới.
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [boot] = useState<StoredState | null>(() => loadStoredState());
  const [screen, setScreen] = useState<Screen>(boot?.screen ?? 'home');
  const [mode, setMode] = useState<QuizMode>(boot?.mode ?? 'grouped');
  const [answers, setAnswers] = useState<Answers>(boot?.answers ?? {});
  const [adjustments, setAdjustments] = useState<Adjustments>({
    ...(boot?.adjustments ?? EMPTY_ADJUSTMENTS),
  });
  const [pageIndex, setPageIndex] = useState(boot?.pageIndex ?? 0);
  const [shuffleSeed, setShuffleSeed] = useState(boot?.shuffleSeed ?? DEFAULT_SEED);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastId = useRef(0);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    toastId.current += 1;
    setToast({ id: toastId.current, message });
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const pages = useMemo(() => buildQuizPages(mode, shuffleSeed), [mode, shuffleSeed]);
  const answeredCount = Object.keys(answers).length;
  const allAnswered = isComplete(answers);
  const result = useMemo(
    () => (allAnswered ? recommend(answers, adjustments) : null),
    [allAnswered, answers, adjustments],
  );

  useEffect(() => {
    const state: StoredState = {
      screen,
      mode,
      answers,
      adjustments,
      pageIndex,
      shuffleSeed,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Trình duyệt chặn localStorage hoặc hết dung lượng: ứng dụng vẫn chạy bình thường.
    }
  }, [screen, mode, answers, adjustments, pageIndex, shuffleSeed]);

  const handleStart = () => {
    if (allAnswered) {
      setScreen('results');
      scrollPageTop(false);
      return;
    }
    if (answeredCount > 0) {
      const firstIncomplete = pages.findIndex((page) =>
        page.questions.some((question) => typeof answers[question.id] !== 'number'),
      );
      setPageIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
      setScreen('quiz');
      scrollPageTop(false);
      return;
    }
    setAnswers({});
    setAdjustments({ ...EMPTY_ADJUSTMENTS });
    setPageIndex(0);
    setScreen('quiz');
    scrollPageTop(false);
  };

  const handleQuickRandom = () => {
    setAnswers(randomAnswers(nextSeed()));
    setAdjustments({ ...EMPTY_ADJUSTMENTS });
    setPageIndex(0);
    setScreen('results');
    showToast('Đã điền thử ngẫu nhiên 65 câu và mở kết quả.');
    scrollPageTop(false);
  };

  const handlePreset = (presetId: DemoPresetId) => {
    setAnswers(buildPresetAnswers(presetId));
    setAdjustments({ ...EMPTY_ADJUSTMENTS });
    setPageIndex(0);
    setScreen('results');
    showToast('Đã điền hồ sơ mẫu và mở kết quả ngay.');
    scrollPageTop(false);
  };

  const handleSelectAnswer = (questionId: string, value: AnswerValue) => {
    setAnswers((previous) => ({ ...previous, [questionId]: value }));
  };

  const handleNavigate = (nextIndex: number) => {
    const clamped = Math.min(Math.max(nextIndex, 0), pages.length - 1);
    setPageIndex(clamped);
    scrollPageTop(true);
  };

  const handleToggleMode = (nextMode: QuizMode) => {
    if (nextMode === mode) return;
    const nextShuffleSeed = nextMode === 'mixed' ? nextSeed() : shuffleSeed;
    setMode(nextMode);
    setShuffleSeed(nextShuffleSeed);
    setPageIndex((current) => Math.min(current, 12));
    showToast(
      nextMode === 'mixed'
        ? 'Đã chuyển sang Trộn đều — câu trả lời được giữ nguyên.'
        : 'Đã chuyển sang Theo môn — câu trả lời được giữ nguyên.',
    );
  };

  const handleFinish = () => {
    if (!allAnswered) return;
    setScreen('results');
    scrollPageTop(false);
  };

  const handleHome = () => {
    setScreen('home');
    scrollPageTop(false);
  };

  const handleRestart = () => {
    setAnswers({});
    setAdjustments({ ...EMPTY_ADJUSTMENTS });
    setPageIndex(0);
    if (mode === 'mixed') setShuffleSeed(nextSeed());
    setScreen('quiz');
    showToast('Đã làm mới bài làm. Bắt đầu lại từ trang 1 nhé.');
    scrollPageTop(false);
  };

  const handleToggleAdjustment = (key: AdjustmentKey) => {
    setAdjustments((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  const handleResetAdjustments = () => {
    setAdjustments({ ...EMPTY_ADJUSTMENTS });
    showToast('Đã đặt lại các điều chỉnh nhanh.');
  };

  const handleCopy = async () => {
    if (!result) return;
    const text = buildSummaryText(result, { mode });
    const ok = await copyToClipboard(text);
    showToast(
      ok
        ? 'Đã sao chép tóm tắt kết quả vào bộ nhớ tạm.'
        : 'Trình duyệt không cho sao chép — hãy dùng “Xuất JSON”.',
    );
  };

  const handleExport = () => {
    if (!result) return;
    const now = new Date();
    const payload = buildExportPayload(result, {
      answers,
      mode,
      now,
      ...(mode === 'mixed' ? { shuffleSeed } : {}),
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const fileName = buildExportFileName(now);
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Đã xuất file ${fileName}.`);
  };

  return (
    <>
      {screen === 'results' && result ? (
        <ResultsScreen
          result={result}
          mode={mode}
          adjustments={adjustments}
          onToggleAdjustment={handleToggleAdjustment}
          onResetAdjustments={handleResetAdjustments}
          onCopy={handleCopy}
          onExport={handleExport}
          onRestart={handleRestart}
          onHome={handleHome}
        />
      ) : screen === 'quiz' ? (
        <QuizScreen
          pages={pages}
          pageIndex={Math.min(pageIndex, pages.length - 1)}
          answers={answers}
          mode={mode}
          answeredCount={answeredCount}
          onSelectAnswer={handleSelectAnswer}
          onNavigate={handleNavigate}
          onToggleMode={handleToggleMode}
          onQuickFill={handleQuickRandom}
          onFinish={handleFinish}
          onExit={handleHome}
        />
      ) : (
        <HomeScreen
          answeredCount={answeredCount}
          isComplete={allAnswered}
          hasProgress={answeredCount > 0}
          onStart={handleStart}
          onQuickRandom={handleQuickRandom}
          onPreset={handlePreset}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite" key={toast.id}>
          {toast.message}
        </div>
      )}
    </>
  );
}
