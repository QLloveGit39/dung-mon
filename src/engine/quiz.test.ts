import { describe, expect, it } from 'vitest';
import { DIMENSIONS, QUESTIONS, SUBJECTS } from '../data/subjects';
import { buildPresetAnswers } from './presets';
import {
  buildQuizPages,
  countPageAnswered,
  findFirstIncompletePageIndex,
  mulberry32,
  seededShuffle,
} from './quiz';

describe('dựng trang câu hỏi', () => {
  it('chế độ theo môn: 13 trang × 5 câu, mỗi trang trọn một môn', () => {
    const pages = buildQuizPages('grouped');
    expect(pages).toHaveLength(13);
    for (const [index, page] of pages.entries()) {
      expect(page.questions).toHaveLength(5);
      expect(page.questions.every((question) => question.subjectId === SUBJECTS[index].id)).toBe(true);
      expect(page.subjectId).toBe(SUBJECTS[index].id);
      expect(page.title).toBe(SUBJECTS[index].fullName);
    }
    expect(new Set(pages.flatMap((page) => page.questions.map((question) => question.id))).size).toBe(65);
  });

  it('chế độ trộn đều: 13 trang × 5 câu, mỗi trang 5 môn và 5 chiều khác nhau', () => {
    for (const seed of [1, 7, 42, 2026, 99999]) {
      const pages = buildQuizPages('mixed', seed);
      expect(pages).toHaveLength(13);
      const all = pages.flatMap((page) => page.questions);
      expect(all).toHaveLength(65);
      expect(new Set(all.map((question) => question.id)).size).toBe(65);

      for (const page of pages) {
        expect(page.questions).toHaveLength(5);
        expect(new Set(page.questions.map((question) => question.subjectId)).size).toBe(5);
        expect(new Set(page.questions.map((question) => question.dimension)).size).toBe(5);
        expect(page.subjectId).toBeUndefined();
      }

      for (const subject of SUBJECTS) {
        const ofSubject = all.filter((question) => question.subjectId === subject.id);
        expect(ofSubject, `${seed}/${subject.id}`).toHaveLength(5);
        expect(new Set(ofSubject.map((question) => question.dimension)).size).toBe(DIMENSIONS.length);
      }
    }
  });

  it('trộn đều deterministic theo seed và các seed khác nhau cho thứ tự khác nhau', () => {
    expect(buildQuizPages('mixed', 42)).toEqual(buildQuizPages('mixed', 42));
    expect(buildQuizPages('mixed', 42)).not.toEqual(buildQuizPages('mixed', 43));
    expect(buildQuizPages('grouped')).toEqual(buildQuizPages('grouped'));
    expect(buildQuizPages('mixed').flatMap((page) => page.questions.map((question) => question.id))).not.toEqual(
      QUESTIONS.map((question) => question.id),
    );
  });

  it('PRNG và seededShuffle ổn định, không làm mất phần tử', () => {
    const rngA = mulberry32(123);
    const rngB = mulberry32(123);
    const seqA = Array.from({ length: 5 }, () => rngA());
    const seqB = Array.from({ length: 5 }, () => rngB());
    expect(seqA).toEqual(seqB);
    expect(seqA.every((value) => value >= 0 && value < 1)).toBe(true);

    const items = [...Array(20).keys()];
    const shuffled = seededShuffle(items, mulberry32(7));
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
    expect(shuffled).not.toEqual(items);
    expect(items).toEqual([...Array(20).keys()]);
  });

  it('tìm đúng trang còn thiếu và đếm số câu đã trả lời', () => {
    const pages = buildQuizPages('grouped');
    const answers = buildPresetAnswers('tech');
    expect(findFirstIncompletePageIndex(pages, {})).toBe(0);
    expect(findFirstIncompletePageIndex(pages, answers)).toBe(-1);
    expect(countPageAnswered(pages[0], answers)).toBe(5);

    delete answers[pages[4].questions[2].id];
    expect(findFirstIncompletePageIndex(pages, answers)).toBe(4);
    expect(countPageAnswered(pages[4], answers)).toBe(4);

    for (const page of pages) {
      for (const question of page.questions) delete answers[question.id];
    }
    expect(findFirstIncompletePageIndex(pages, answers)).toBe(0);
  });
});
