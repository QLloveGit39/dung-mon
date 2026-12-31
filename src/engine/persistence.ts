/**
 * Lưu tiến độ & kết quả bài làm trên chính trình duyệt của người dùng.
 *
 * - localStorage (`dung-mon:state:v1`): bản đầy đủ (JSON).
 * - cookie (`dung-mon-progress`): bản rút gọn, mã hóa cố định ~130 ký tự để làm
 *   phương án dự phòng khi localStorage bị chặn / bị xóa. Cookie do JavaScript
 *   tự đặt, không gửi dữ liệu lên máy chủ nào.
 * - Chỉ hành động "Làm lại" (clearStoredState) mới xóa cả hai.
 */

import { QUESTIONS } from '../data/subjects';
import {
  ADJUSTMENT_KEYS,
  EMPTY_ADJUSTMENTS,
  isComplete,
  normalizeAdjustments,
  type AdjustmentKey,
  type Adjustments,
  type AnswerValue,
  type Answers,
} from './recommend';
import type { QuizMode } from './quiz';

export type StoredScreen = 'home' | 'quiz' | 'results';

export interface StoredState {
  screen: StoredScreen;
  mode: QuizMode;
  answers: Answers;
  adjustments: Adjustments;
  pageIndex: number;
  shuffleSeed: number;
}

export const STORAGE_KEY = 'dung-mon:state:v1';
export const COOKIE_NAME = 'dung-mon-progress';
/** Cookie sống 1 năm kể từ lần làm bài gần nhất. */
export const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
export const DEFAULT_SEED = 2026;
export const LAST_PAGE_INDEX = 12;

const COOKIE_VERSION = 'v1';
const SCREEN_CODES: Record<StoredScreen, string> = { home: 'h', quiz: 'q', results: 'r' };
const SCREEN_BY_CODE: Record<string, StoredScreen> = { h: 'home', q: 'quiz', r: 'results' };
const ADJUSTMENT_BITS: readonly AdjustmentKey[] = ADJUSTMENT_KEYS;

/** Dữ liệu thô có thể đến từ JSON localStorage hoặc cookie đã giải mã. */
export interface StoredStateInput {
  screen?: unknown;
  mode?: unknown;
  answers?: unknown;
  adjustments?: unknown;
  pageIndex?: unknown;
  shuffleSeed?: unknown;
}

export function sanitizeAnswers(raw: unknown): Answers {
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

function sanitizeMode(raw: unknown): QuizMode {
  return raw === 'mixed' ? 'mixed' : 'grouped';
}

function sanitizeScreen(raw: unknown, complete: boolean): StoredScreen {
  if (raw === 'results' && complete) return 'results';
  if (raw === 'quiz') return 'quiz';
  return 'home';
}

function sanitizePageIndex(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.min(Math.max(Math.trunc(raw), 0), LAST_PAGE_INDEX);
}

function sanitizeSeed(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_SEED;
  const seed = Math.abs(Math.trunc(raw)) >>> 0;
  return seed === 0 ? DEFAULT_SEED : seed;
}

/** Chuẩn hóa dữ liệu đã lưu; trả về null nếu đầu vào không phải object. */
export function normalizeStoredState(raw: StoredStateInput | null | undefined): StoredState | null {
  if (!raw || typeof raw !== 'object') return null;
  const answers = sanitizeAnswers(raw.answers);
  return {
    screen: sanitizeScreen(raw.screen, isComplete(answers)),
    mode: sanitizeMode(raw.mode),
    answers,
    adjustments: normalizeAdjustments(raw.adjustments as Partial<Adjustments> | undefined),
    pageIndex: sanitizePageIndex(raw.pageIndex),
    shuffleSeed: sanitizeSeed(raw.shuffleSeed),
  };
}

/** Mã hóa trạng thái thành token ngắn gọn, an toàn cho cookie (chỉ [a-z0-9.]). */
export function encodeStateForCookie(state: StoredState): string {
  const answerDigits = QUESTIONS.map((question) => {
    const value = state.answers[question.id];
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5
      ? String(value)
      : '0';
  }).join('');
  let bits = 0;
  ADJUSTMENT_BITS.forEach((key, index) => {
    if (state.adjustments[key]) bits |= 1 << index;
  });
  return [
    COOKIE_VERSION,
    SCREEN_CODES[state.screen],
    state.mode === 'mixed' ? 'm' : 'g',
    String(sanitizePageIndex(state.pageIndex)),
    sanitizeSeed(state.shuffleSeed).toString(36),
    bits.toString(16),
    answerDigits,
  ].join('.');
}

/** Giải mã token cookie; trả về null nếu token hỏng / sai phiên bản. */
export function decodeStateFromCookie(token: string | null | undefined): StoredState | null {
  if (typeof token !== 'string') return null;
  const value = token.trim();
  const parts = value.split('.');
  if (parts.length !== 7) return null;
  const [version, screenCode, modeCode, pageRaw, seedRaw, bitsRaw, answerDigits] = parts;
  if (version !== COOKIE_VERSION) return null;
  const screen = SCREEN_BY_CODE[screenCode];
  if (!screen) return null;
  if (modeCode !== 'g' && modeCode !== 'm') return null;
  if (!/^\d{1,2}$/.test(pageRaw)) return null;
  if (!/^[0-9a-z]{1,8}$/i.test(seedRaw)) return null;
  if (!/^[0-9a-f]{1,2}$/i.test(bitsRaw)) return null;
  if (answerDigits.length !== QUESTIONS.length || !/^[0-5]+$/.test(answerDigits)) return null;

  const answers: Answers = {};
  QUESTIONS.forEach((question, index) => {
    const digit = Number(answerDigits[index]);
    if (digit >= 1 && digit <= 5) answers[question.id] = digit as AnswerValue;
  });

  const bits = Number.parseInt(bitsRaw, 16);
  const adjustments: Adjustments = { ...EMPTY_ADJUSTMENTS };
  ADJUSTMENT_BITS.forEach((key, index) => {
    adjustments[key] = (bits & (1 << index)) !== 0;
  });

  const seed = Number.parseInt(seedRaw, 36);
  return normalizeStoredState({
    screen,
    mode: modeCode === 'm' ? 'mixed' : 'grouped',
    answers,
    adjustments,
    pageIndex: Number(pageRaw),
    shuffleSeed: Number.isFinite(seed) ? seed >>> 0 : DEFAULT_SEED,
  });
}

/** Đọc JSON localStorage; trả về null nếu thiếu hoặc hỏng. */
export function parseStoredJson(rawJson: string | null | undefined): StoredState | null {
  if (!rawJson) return null;
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return normalizeStoredState(parsed as StoredStateInput);
  } catch {
    return null;
  }
}

/** Đọc một cookie từ chuỗi `document.cookie`. */
export function readCookieValue(cookieHeader: string, name: string): string | null {
  if (!cookieHeader) return null;
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(prefix)) continue;
    const rawValue = trimmed.slice(prefix.length);
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

export interface StorageSources {
  getItem: (key: string) => string | null;
  getCookie: (name: string) => string | null;
}

/**
 * Ưu tiên localStorage; nếu thiếu / hỏng thì khôi phục từ cookie dự phòng.
 */
export function loadStoredState(sources: StorageSources): StoredState | null {
  let localRaw: string | null = null;
  try {
    localRaw = sources.getItem(STORAGE_KEY);
  } catch {
    localRaw = null;
  }
  const local = parseStoredJson(localRaw);
  if (local) return local;

  try {
    return decodeStateFromCookie(sources.getCookie(COOKIE_NAME));
  } catch {
    return null;
  }
}

/** Chuỗi cookie để ghi tiến độ (dùng chung cho mọi lần lưu). */
export function buildProgressCookie(state: StoredState, secure: boolean): string {
  const token = encodeStateForCookie(state);
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${
    secure ? '; Secure' : ''
  }`;
}

/** Chuỗi cookie để xóa tiến độ ngay lập tức (dùng khi bấm "Làm lại"). */
export function buildExpiredProgressCookie(secure: boolean): string {
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure ? '; Secure' : ''}`;
}
