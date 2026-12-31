import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../data/subjects';
import {
  COOKIE_NAME,
  STORAGE_KEY,
  buildExpiredProgressCookie,
  buildProgressCookie,
  decodeStateFromCookie,
  encodeStateForCookie,
  loadStoredState,
  normalizeStoredState,
  parseStoredJson,
  readCookieValue,
  type StoredState,
} from './persistence';

function makeCompleteAnswers(value: 1 | 2 | 3 | 4 | 5): Record<string, number> {
  return Object.fromEntries(QUESTIONS.map((question) => [question.id, value]));
}

function sampleState(): StoredState {
  return normalizeStoredState({
    screen: 'results',
    mode: 'mixed',
    answers: makeCompleteAnswers(4),
    adjustments: { speed: true, reasoning: false, languageMemory: true, avoidHeavyMath: false },
    pageIndex: 7,
    shuffleSeed: 123456789,
  })!;
}

describe('persistence — cookie dự phòng', () => {
  it('mã hóa → giải mã giữ nguyên toàn bộ trạng thái bài làm', () => {
    const state = sampleState();
    const token = encodeStateForCookie(state);
    expect(token).toMatch(/^v1\.[hqr]\.[gm]\.\d+\.[0-9a-z]+\.[0-9a-f]+\.[0-5]{65}$/);
    expect(token.length).toBeLessThan(120);
    expect(decodeStateFromCookie(token)).toEqual(state);
  });

  it('giữ đúng từng câu trả lời, kể cả khi làm dở', () => {
    const answers: Record<string, number> = {};
    QUESTIONS.forEach((question, index) => {
      if (index % 3 !== 0) answers[question.id] = ((index % 5) + 1) as 1 | 2 | 3 | 4 | 5;
    });
    const state = normalizeStoredState({
      screen: 'quiz',
      mode: 'grouped',
      answers,
      adjustments: { speed: false, reasoning: true, languageMemory: false, avoidHeavyMath: true },
      pageIndex: 3,
      shuffleSeed: 42,
    })!;
    const decoded = decodeStateFromCookie(encodeStateForCookie(state));
    expect(decoded).toEqual(state);
    expect(Object.keys(decoded!.answers)).toHaveLength(Object.keys(answers).length);
  });

  it('trạng thái results nhưng chưa đủ 65 câu sẽ hạ về home khi chuẩn hóa', () => {
    const partial = normalizeStoredState({
      screen: 'results',
      mode: 'grouped',
      answers: { [QUESTIONS[0].id]: 5 },
    })!;
    expect(partial.screen).toBe('home');
    const decoded = decodeStateFromCookie(encodeStateForCookie(partial));
    expect(decoded?.screen).toBe('home');
    expect(decoded?.answers).toEqual({ [QUESTIONS[0].id]: 5 });
  });

  it('chuẩn hóa giá trị rác: câu trả lời ngoài 1–5, trang vượt 12, seed 0/âm/không phải số', () => {
    const state = normalizeStoredState({
      screen: 'quiz',
      mode: 'khác',
      answers: {
        [QUESTIONS[0].id]: 9,
        [QUESTIONS[1].id]: 0,
        [QUESTIONS[2].id]: '4',
        [QUESTIONS[3].id]: 3,
        khong_ton_tai: 5,
      },
      adjustments: 'sai',
      pageIndex: 99,
      shuffleSeed: 0,
    })!;
    expect(state.mode).toBe('grouped');
    expect(state.answers).toEqual({ [QUESTIONS[3].id]: 3 });
    expect(state.pageIndex).toBe(12);
    expect(state.shuffleSeed).toBe(2026);
    expect(state.adjustments).toEqual({
      speed: false,
      reasoning: false,
      languageMemory: false,
      avoidHeavyMath: false,
    });
    expect(normalizeStoredState(null)).toBeNull();
    expect(normalizeStoredState('x' as never)).toBeNull();
  });

  it('từ chối token hỏng / sai phiên bản / sai độ dài', () => {
    const valid = encodeStateForCookie(sampleState());
    const parts = valid.split('.');
    expect(decodeStateFromCookie('')).toBeNull();
    expect(decodeStateFromCookie(null)).toBeNull();
    expect(decodeStateFromCookie('v2.' + parts.slice(1).join('.'))).toBeNull();
    expect(decodeStateFromCookie(parts.slice(0, 6).join('.'))).toBeNull();
    expect(decodeStateFromCookie(valid + '.thua')).toBeNull();
    expect(decodeStateFromCookie(parts.slice(0, 6).join('.') + '.' + '6'.repeat(65))).toBeNull();
    expect(decodeStateFromCookie(parts.slice(0, 6).join('.') + '.' + '4'.repeat(64))).toBeNull();
    expect(decodeStateFromCookie(parts.slice(0, 1).join('.') + '.x.' + parts.slice(2).join('.'))).toBeNull();
  });
});

describe('persistence — đọc/ghi & ưu tiên nguồn', () => {
  it('đọc cookie từ chuỗi document.cookie, bỏ qua cookie tên khác', () => {
    const token = encodeStateForCookie(sampleState());
    const header = `khac=123; ${COOKIE_NAME}=${token}; phien=abc`;
    expect(readCookieValue(header, COOKIE_NAME)).toBe(token);
    expect(readCookieValue(header, 'khong-co')).toBeNull();
    expect(readCookieValue('', COOKIE_NAME)).toBeNull();
    expect(readCookieValue(`${COOKIE_NAME}=${encodeURIComponent(token)}`, COOKIE_NAME)).toBe(token);
  });

  it('parseStoredJson trả về null với JSON hỏng hoặc không phải object', () => {
    expect(parseStoredJson(null)).toBeNull();
    expect(parseStoredJson('{hỏng')).toBeNull();
    expect(parseStoredJson('[1,2,3]')).toBeNull();
    expect(parseStoredJson('"chuỗi"')).toBeNull();
    expect(parseStoredJson('{}')).toEqual({
      screen: 'home',
      mode: 'grouped',
      answers: {},
      adjustments: { speed: false, reasoning: false, languageMemory: false, avoidHeavyMath: false },
      pageIndex: 0,
      shuffleSeed: 2026,
    });
  });

  it('ưu tiên localStorage; nếu localStorage thiếu hoặc hỏng thì khôi phục từ cookie', () => {
    const saved = sampleState();
    const cookieToken = encodeStateForCookie({ ...saved, pageIndex: 2 });
    const localJson = JSON.stringify(saved);

    expect(
      loadStoredState({
        getItem: (key) => (key === STORAGE_KEY ? localJson : null),
        getCookie: (name) => (name === COOKIE_NAME ? cookieToken : null),
      }),
    ).toEqual(saved);

    expect(
      loadStoredState({
        getItem: () => '{hỏng',
        getCookie: (name) => (name === COOKIE_NAME ? cookieToken : null),
      }),
    ).toEqual({ ...saved, pageIndex: 2 });

    expect(
      loadStoredState({
        getItem: () => {
          throw new Error('localStorage bị chặn');
        },
        getCookie: (name) => (name === COOKIE_NAME ? cookieToken : null),
      }),
    ).toEqual({ ...saved, pageIndex: 2 });

    expect(
      loadStoredState({
        getItem: () => null,
        getCookie: () => null,
      }),
    ).toBeNull();
  });

  it('cookie ghi tiến độ có Path=/, Max-Age dài và cờ Secure khi HTTPS; cookie xóa có Max-Age=0', () => {
    const state = sampleState();
    const secure = buildProgressCookie(state, true);
    expect(secure).toContain(`${COOKIE_NAME}=v1.r.m.7.`);
    expect(secure).toContain('Path=/');
    expect(secure).toContain('Max-Age=31536000');
    expect(secure).toContain('SameSite=Lax');
    expect(secure.endsWith('; Secure')).toBe(true);
    expect(buildProgressCookie(state, false)).not.toContain('Secure');

    const expired = buildExpiredProgressCookie(false);
    expect(expired).toContain(`${COOKIE_NAME}=;`);
    expect(expired).toContain('Path=/');
    expect(expired).toContain('Max-Age=0');
    expect(expired).not.toContain('Secure');
    expect(buildExpiredProgressCookie(true)).toContain('Secure');
  });
});
