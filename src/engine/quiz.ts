/**
 * Dựng thứ tự câu hỏi cho 2 chế độ:
 * - grouped: 13 trang, mỗi trang trọn 5 câu của một môn.
 * - mixed: 13 trang, mỗi trang 5 câu từ 5 môn khác nhau, cân bằng xoay vòng
 *   để mỗi môn vẫn xuất hiện đủ 5 lần và mỗi chiều đánh giá xuất hiện đúng 1 lần/môn.
 */

import {
  DIMENSIONS,
  GROUP_BY_ID,
  QUESTIONS,
  QUESTION_BY_ID,
  SUBJECTS,
  questionId,
  type DimensionKey,
  type Question,
  type SubjectId,
} from '../data/subjects';

export type QuizMode = 'grouped' | 'mixed';

export interface QuizPage {
  id: string;
  index: number;
  title: string;
  kicker: string;
  subjectId?: SubjectId;
  questions: Question[];
}

export const QUIZ_MODE_LABELS: Record<QuizMode, string> = {
  grouped: 'Theo môn',
  mixed: 'Trộn đều',
};

/** PRNG nhỏ, deterministic, không phụ thuộc Math.random. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildGroupedPages(): QuizPage[] {
  return SUBJECTS.map((subject, index) => ({
    id: `subject-${subject.id}`,
    index,
    title: subject.fullName,
    kicker: `Môn ${String(index + 1).padStart(2, '0')}/13 · Nhóm ${GROUP_BY_ID[subject.group].label}`,
    subjectId: subject.id,
    questions: QUESTIONS.filter((question) => question.subjectId === subject.id),
  }));
}

function buildMixedPages(seed: number): QuizPage[] {
  const rng = mulberry32(seed);
  const subjectOrder = seededShuffle(
    SUBJECTS.map((subject) => subject.id),
    rng,
  );
  const dimensionOrder = seededShuffle(
    DIMENSIONS.map((dimension) => dimension.key),
    rng,
  );
  const shift = Math.floor(rng() * SUBJECTS.length);
  const subjectCount = subjectOrder.length;

  // Ma trận 13×5: trang p, ô k nhận môn (5p + k + shift) mod 13 và chiều dimensionOrder[k].
  // Vì 5 và 13 nguyên tố cùng nhau, mỗi môn xuất hiện đúng 5 lần với 5 chiều khác nhau,
  // và mỗi trang luôn có 5 môn khác nhau.
  const rawPages: Question[][] = [];
  for (let pageIndex = 0; pageIndex < subjectCount; pageIndex += 1) {
    const pageQuestions: Question[] = [];
    for (let slot = 0; slot < DIMENSIONS.length; slot += 1) {
      const subjectId = subjectOrder[(pageIndex * DIMENSIONS.length + slot + shift) % subjectCount];
      const dimension: DimensionKey = dimensionOrder[slot];
      pageQuestions.push(QUESTION_BY_ID[questionId(subjectId, dimension)]);
    }
    rawPages.push(pageQuestions);
  }

  const pageOrder = seededShuffle(
    rawPages.map((_, index) => index),
    rng,
  );

  return pageOrder.map((rawIndex, displayIndex) => ({
    id: `mixed-${rawIndex}`,
    index: displayIndex,
    title: `Cụm trộn ${String(displayIndex + 1).padStart(2, '0')}`,
    kicker: '5 môn khác nhau · 5 góc nhìn khác nhau',
    questions: rawPages[rawIndex],
  }));
}

/**
 * Tạo 13 trang câu hỏi. Cùng (mode, seed) luôn cho cùng kết quả.
 */
export function buildQuizPages(mode: QuizMode, seed = 2026): QuizPage[] {
  return mode === 'grouped' ? buildGroupedPages() : buildMixedPages(seed);
}

/** Trả về index trang đầu tiên còn câu chưa trả lời; -1 nếu đã làm đủ 65 câu. */
export function findFirstIncompletePageIndex(
  pages: readonly QuizPage[],
  answers: Partial<Record<string, unknown>>,
): number {
  return pages.findIndex((page) =>
    page.questions.some((question) => typeof answers[question.id] !== 'number'),
  );
}

export function countPageAnswered(
  page: QuizPage,
  answers: Partial<Record<string, unknown>>,
): number {
  return page.questions.filter((question) => typeof answers[question.id] === 'number').length;
}
