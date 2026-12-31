import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GuideScreen } from './components/GuideScreen';
import { HomeScreen } from './components/HomeScreen';
import { QuizScreen } from './components/QuizScreen';
import { RestartDialog } from './components/RestartDialog';
import { ResultsScreen } from './components/ResultsScreen';
import {
  buildExportFileName,
  buildExportPayload,
  buildSummaryText,
} from './engine/format';
import {
  STORAGE_KEY,
  buildExpiredProgressCookie,
  buildProgressCookie,
  loadStoredState,
  readCookieValue,
  type StoredState,
} from './engine/persistence';
import { buildPresetAnswers, randomAnswers, type DemoPresetId } from './engine/presets';
import { buildQuizPages, type QuizMode } from './engine/quiz';
import {
  EMPTY_ADJUSTMENTS,
  isComplete,
  recommend,
  type AdjustmentKey,
  type Adjustments,
  type AnswerValue,
  type Answers,
} from './engine/recommend';

type Screen = 'home' | 'quiz' | 'results';
type View = Screen | 'guide';

interface ToastState {
  id: number;
  message: string;
}

const GUIDE_HASH = '#huong-dan';
const DEFAULT_SEED = 2026;

function loadBootState(): StoredState | null {
  return loadStoredState({
    getItem: (key) => window.localStorage.getItem(key),
    getCookie: (name) => readCookieValue(document.cookie, name),
  });
}

function isSecurePage(): boolean {
  return window.location.protocol === 'https:';
}

/** Lưu tiến độ & kết quả: localStorage (chính) + cookie dự phòng. */
function persistBrowserState(state: StoredState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Trình duyệt chặn localStorage hoặc hết dung lượng: cookie vẫn là phương án dự phòng.
  }
  try {
    document.cookie = buildProgressCookie(state, isSecurePage());
  } catch {
    // Cookie bị chặn: ứng dụng vẫn chạy bình thường.
  }
}

/** Chỉ gọi khi người dùng xác nhận "Làm lại": xóa cứng bài cũ khỏi trình duyệt. */
function clearBrowserState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Bỏ qua.
  }
  try {
    document.cookie = buildExpiredProgressCookie(isSecurePage());
  } catch {
    // Bỏ qua.
  }
}

function stripGuideHash(): void {
  if (window.location.hash !== GUIDE_HASH) return;
  try {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch {
    window.location.hash = '';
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
  const [boot] = useState<StoredState | null>(() => loadBootState());
  const [screen, setScreen] = useState<Screen>(boot?.screen ?? 'home');
  const [guideOpen, setGuideOpen] = useState<boolean>(() => window.location.hash === GUIDE_HASH);
  const [mode, setMode] = useState<QuizMode>(boot?.mode ?? 'grouped');
  const [answers, setAnswers] = useState<Answers>(boot?.answers ?? {});
  const [adjustments, setAdjustments] = useState<Adjustments>({
    ...(boot?.adjustments ?? EMPTY_ADJUSTMENTS),
  });
  const [pageIndex, setPageIndex] = useState(boot?.pageIndex ?? 0);
  const [shuffleSeed, setShuffleSeed] = useState(boot?.shuffleSeed ?? DEFAULT_SEED);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [restartConfirmOpen, setRestartConfirmOpen] = useState(false);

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

  // Nút Back/Forward của trình duyệt khi đang ở trang hướng dẫn (#huong-dan).
  useEffect(() => {
    const syncGuideFromHash = () => setGuideOpen(window.location.hash === GUIDE_HASH);
    window.addEventListener('popstate', syncGuideFromHash);
    window.addEventListener('hashchange', syncGuideFromHash);
    return () => {
      window.removeEventListener('popstate', syncGuideFromHash);
      window.removeEventListener('hashchange', syncGuideFromHash);
    };
  }, []);

  const pages = useMemo(() => buildQuizPages(mode, shuffleSeed), [mode, shuffleSeed]);
  const answeredCount = Object.keys(answers).length;
  const allAnswered = isComplete(answers);
  const result = useMemo(
    () => (allAnswered ? recommend(answers, adjustments) : null),
    [allAnswered, answers, adjustments],
  );

  // Tự động lưu mỗi khi có thay đổi: từng câu trả lời, điều chỉnh, chế độ, trang đang làm.
  // Trạng thái "đang mở trang hướng dẫn" không ghi đè màn hình đã lưu.
  useEffect(() => {
    persistBrowserState({ screen, mode, answers, adjustments, pageIndex, shuffleSeed });
  }, [screen, mode, answers, adjustments, pageIndex, shuffleSeed]);

  const startOrResume = () => {
    if (allAnswered) {
      setScreen('results');
      return;
    }
    if (answeredCount > 0) {
      const firstIncomplete = pages.findIndex((page) =>
        page.questions.some((question) => typeof answers[question.id] !== 'number'),
      );
      setPageIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
      setScreen('quiz');
      return;
    }
    setAnswers({});
    setAdjustments({ ...EMPTY_ADJUSTMENTS });
    setPageIndex(0);
    setScreen('quiz');
  };

  const handleStart = () => {
    stripGuideHash();
    setGuideOpen(false);
    startOrResume();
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
    stripGuideHash();
    setGuideOpen(false);
    setScreen('home');
    scrollPageTop(false);
  };

  const openGuide = useCallback(() => {
    if (window.location.hash !== GUIDE_HASH) {
      try {
        window.history.pushState(null, '', GUIDE_HASH);
      } catch {
        window.location.hash = GUIDE_HASH;
      }
    }
    setGuideOpen(true);
    scrollPageTop(false);
  }, []);

  const requestRestart = useCallback(() => setRestartConfirmOpen(true), []);
  const cancelRestart = useCallback(() => setRestartConfirmOpen(false), []);

  const confirmRestart = useCallback(() => {
    // Đây là hành động duy nhất xóa bài làm & kết quả đã lưu (localStorage + cookie).
    clearBrowserState();
    stripGuideHash();
    setGuideOpen(false);
    setAnswers({});
    setAdjustments({ ...EMPTY_ADJUSTMENTS });
    setPageIndex(0);
    if (mode === 'mixed') setShuffleSeed(nextSeed());
    setScreen('quiz');
    setRestartConfirmOpen(false);
    showToast('Đã xóa bài làm cũ và bắt đầu bài mới từ trang 1.');
    scrollPageTop(false);
  }, [mode, showToast]);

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
    anchor.href = url;
    const fileName = buildExportFileName(now);
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Đã xuất file ${fileName}.`);
  };

  const view: View = guideOpen ? 'guide' : screen;

  return (
    <>
      {view === 'guide' ? (
        <GuideScreen
          answeredCount={answeredCount}
          isComplete={allAnswered}
          hasProgress={answeredCount > 0}
          onPrimary={handleStart}
          onRestart={requestRestart}
          onHome={handleHome}
        />
      ) : view === 'results' && result ? (
        <ResultsScreen
          result={result}
          mode={mode}
          adjustments={adjustments}
          onToggleAdjustment={handleToggleAdjustment}
          onResetAdjustments={handleResetAdjustments}
          onCopy={handleCopy}
          onExport={handleExport}
          onRestart={requestRestart}
          onHome={handleHome}
          onOpenGuide={openGuide}
        />
      ) : view === 'quiz' ? (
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
          onOpenGuide={openGuide}
        />
      ) : (
        <HomeScreen
          answeredCount={answeredCount}
          isComplete={allAnswered}
          hasProgress={answeredCount > 0}
          onStart={handleStart}
          onQuickRandom={handleQuickRandom}
          onPreset={handlePreset}
          onRestart={requestRestart}
          onOpenGuide={openGuide}
        />
      )}

      {restartConfirmOpen && <RestartDialog onCancel={cancelRestart} onConfirm={confirmRestart} />}

      {toast && (
        <div className="toast" role="status" aria-live="polite" key={toast.id}>
          {toast.message}
        </div>
      )}
    </>
  );
}
