import { describe, expect, it } from 'vitest';
import {
  DIMENSIONS,
  QUESTIONS,
  SUBJECTS,
  SUBJECT_BY_ID,
  TOTAL_QUESTIONS,
  questionId,
  type DimensionKey,
  type SubjectId,
} from '../data/subjects';
import {
  ADJUSTMENT_DEFS,
  FIT_THRESHOLDS,
  TIE_BREAK_THRESHOLD,
  WARNING_TEXT,
  assertQuestionBankIntegrity,
  classifyFitLevel,
  computeBaseScore,
  getMissingQuestionIds,
  getShellWarning,
  isComplete,
  recommend,
  validateAnswers,
  type AnswerValue,
  type Answers,
  type RecommendationResult,
} from './recommend';
import { DEMO_PRESETS, buildPresetAnswers, randomAnswers } from './presets';

function makeAnswers(fill: AnswerValue = 3): Answers {
  return Object.fromEntries(QUESTIONS.map((question) => [question.id, fill])) as Answers;
}

function setAnswer(
  answers: Answers,
  subjectId: SubjectId,
  dimension: DimensionKey,
  value: AnswerValue,
): void {
  answers[questionId(subjectId, dimension)] = value;
}

function setVector(
  answers: Answers,
  subjectId: SubjectId,
  vector: [AnswerValue, AnswerValue, AnswerValue, AnswerValue, AnswerValue],
): void {
  DIMENSIONS.forEach((dimension, index) => setAnswer(answers, subjectId, dimension.key, vector[index]));
}

function expectSaneResult(result: RecommendationResult): void {
  expect(result.ranking).toHaveLength(13);
  expect(result.top3).toHaveLength(3);
  expect(result.reconsider).toHaveLength(2);
  expect(result.totalQuestions).toBe(65);
  expect(Number.isFinite(result.confidenceGap)).toBe(true);
  expect(result.confidenceGap).toBeGreaterThanOrEqual(0);
  expect(new Set(result.ranking.map((entry) => entry.subjectId)).size).toBe(13);
  expect(result.ranking.map((entry) => entry.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);

  for (const entry of result.ranking) {
    expect(Number.isFinite(entry.baseScore)).toBe(true);
    expect(Number.isFinite(entry.adjustment)).toBe(true);
    expect(Number.isFinite(entry.finalScore)).toBe(true);
    expect(Number.isFinite(entry.weightedMean)).toBe(true);
    expect(entry.baseScore).toBeGreaterThanOrEqual(0);
    expect(entry.baseScore).toBeLessThanOrEqual(100);
    expect(entry.finalScore).toBeGreaterThanOrEqual(0);
    expect(entry.finalScore).toBeLessThanOrEqual(100);
    expect(entry.reason.length).toBeGreaterThan(10);
    for (const dimension of DIMENSIONS) {
      expect([1, 2, 3, 4, 5]).toContain(entry.responses[dimension.key]);
    }
  }

  expect(result.top1.subjectId).toBe(result.ranking[0].subjectId);
  expect(result.top3.map((entry) => entry.subjectId)).toEqual(
    result.ranking.slice(0, 3).map((entry) => entry.subjectId),
  );
  expect(result.reconsider.map((entry) => entry.subjectId)).toEqual(
    result.ranking.slice(11, 13).map((entry) => entry.subjectId),
  );
  expect(result.reconsider.map((entry) => entry.rank)).toEqual([12, 13]);

  // Bất biến: bảng ranking luôn giảm dần theo finalScore, không môn điểm thấp hơn nào đứng trên môn điểm cao hơn.
  for (let index = 1; index < result.ranking.length; index += 1) {
    expect(
      result.ranking[index - 1].finalScore,
      `${result.ranking[index - 1].subjectId} vs ${result.ranking[index].subjectId}`,
    ).toBeGreaterThanOrEqual(result.ranking[index].finalScore);
  }

  // confidenceGap làm tròn 1 chữ số thập phân và nhất quán với số hiển thị trong diễn giải.
  const rawGapCents = Math.abs(Math.round(result.top1.finalScore * 100) - Math.round(result.ranking[1].finalScore * 100));
  expect(result.confidenceGap).toBe(Math.round(rawGapCents / 10) / 10);
  expect(result.fitExplanation).toContain(`${result.confidenceGap.toFixed(1)} điểm`);

  // Tie-breaker chỉ được dùng khi có ít nhất một môn khác cùng finalScore.
  for (const entry of result.ranking) {
    const sameScore = result.ranking.filter((other) => other.finalScore === entry.finalScore);
    if (sameScore.length > 1) {
      expect(entry.tieBreak.consulted, entry.subjectId).toBe(true);
      expect(entry.tieBreak.note, entry.subjectId).toBeTruthy();
      expect(entry.tieBreak.note, entry.subjectId).toContain('Hòa');
    } else {
      expect(entry.tieBreak.consulted, entry.subjectId).toBe(false);
      expect(entry.tieBreak.changed, entry.subjectId).toBe(false);
      expect(entry.tieBreak.note, entry.subjectId).toBeNull();
    }
  }
}

describe('ngân hàng câu hỏi', () => {
  it('có đúng 13 môn × 5 câu = 65 câu, không trùng id/nội dung', () => {
    expect(assertQuestionBankIntegrity).not.toThrow();
    expect(SUBJECTS).toHaveLength(13);
    expect(QUESTIONS).toHaveLength(65);
    expect(TOTAL_QUESTIONS).toBe(65);
    expect(new Set(QUESTIONS.map((question) => question.id)).size).toBe(65);
    expect(new Set(QUESTIONS.map((question) => question.text)).size).toBe(65);

    for (const subject of SUBJECTS) {
      const questions = QUESTIONS.filter((question) => question.subjectId === subject.id);
      expect(questions, subject.id).toHaveLength(5);
      expect(questions.map((question) => question.dimension).sort()).toEqual(
        DIMENSIONS.map((dimension) => dimension.key).sort(),
      );
      expect(questions.reduce((sum, question) => sum + question.weight, 0)).toBeCloseTo(1, 10);
    }
  });

  it('giữ đúng thứ tự 13 môn và id theo yêu cầu', () => {
    expect(SUBJECTS.map((subject) => subject.id)).toEqual([
      'math',
      'physics',
      'chemistry',
      'biology',
      'literature',
      'english',
      'chinese',
      'french',
      'japanese',
      'geography',
      'history',
      'informatics',
      'civics',
    ]);
    expect(SUBJECTS.map((subject) => subject.order)).toEqual([...Array(13).keys()]);
  });

  it('trọng số 5 chiều rõ ràng và tổng bằng 1', () => {
    expect(DIMENSIONS.map((dimension) => [dimension.key, dimension.weight])).toEqual([
      ['interest', 0.25],
      ['thinking', 0.25],
      ['pressure', 0.2],
      ['style', 0.15],
      ['confidence', 0.15],
    ]);
    expect(DIMENSIONS.reduce((sum, dimension) => sum + dimension.weight, 0)).toBeCloseTo(1, 10);
  });

  it('mỗi môn đều có đủ hiểu lầm thường gặp, thực tế đề thi và hồ sơ điều chỉnh', () => {
    for (const subject of SUBJECTS) {
      expect(subject.commonMisconception.length, subject.id).toBeGreaterThan(20);
      expect(subject.examReality.length, subject.id).toBeGreaterThan(20);
      expect(subject.commonMisconception).not.toBe(subject.examReality);
      for (const value of Object.values(subject.traits)) {
        expect(Number.isFinite(value), subject.id).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
      for (const key of DIMENSIONS.map((dimension) => dimension.key)) {
        expect(subject.questions[key].trim().length, `${subject.id}.${key}`).toBeGreaterThan(15);
      }
    }
  });
});

describe('chuẩn hóa điểm', () => {
  it('thang 1–5 chuẩn hóa tuyến tính về 0–100', () => {
    const math = SUBJECT_BY_ID.math;
    expect(computeBaseScore(math, makeAnswers(1))).toBe(0);
    expect(computeBaseScore(math, makeAnswers(3))).toBe(50);
    expect(computeBaseScore(math, makeAnswers(5))).toBe(100);
  });

  it('tính đúng trung bình có trọng số', () => {
    const physics = SUBJECT_BY_ID.physics;
    const answers = makeAnswers(1);
    // Chỉ câu hứng thú (trọng số 0.25) = 5: weighted mean = 0.75×1 + 0.25×5 = 2.0 ⇒ (2−1)×25 = 25.
    setAnswer(answers, 'physics', 'interest', 5);
    expect(computeBaseScore(physics, answers)).toBe(25);

    setVector(answers, 'physics', [4, 4, 4, 4, 4]);
    expect(computeBaseScore(physics, answers)).toBe(75);
  });
});

describe('xếp hạng và tie-breaker deterministic', () => {
  it('tất cả câu = 3 ⇒ mọi môn 50 điểm, giữ thứ tự môn gốc', () => {
    const result = recommend(makeAnswers(3));
    expectSaneResult(result);
    expect(result.ranking.every((entry) => entry.finalScore === 50)).toBe(true);
    expect(result.ranking.map((entry) => entry.subjectId)).toEqual(SUBJECTS.map((subject) => subject.id));
    expect(result.top1.subjectId).toBe('math');
    expect(result.confidenceGap).toBe(0);
    expect(result.fitLevel).toBe('Cân nhắc');
    expect(result.top1.tieBreak.consulted).toBe(true);
    expect(result.top1.tieBreak.changed).toBe(false);
    expect(result.tieBreakUsed).toBe(true);
  });

  it('hòa 60 điểm: xét áp lực/cày đề ↓, rồi tự tin thực tế ↓, rồi thứ tự môn ↑', () => {
    const answers = makeAnswers(3);
    // Công thức quanh nền 3: +6.25Δinterest +6.25Δthinking +5Δpressure +3.75Δstyle +3.75Δconfidence.
    // Cả 6 môn dưới đây đều đúng 60.00 điểm, chỉ khác áp lực / tự tin:
    setVector(answers, 'math', [3, 4, 3, 5, 2]); // p3, c2
    setVector(answers, 'physics', [3, 3, 5, 4, 2]); // p5, c2
    setVector(answers, 'chemistry', [3, 4, 3, 3, 4]); // p3, c4
    setVector(answers, 'english', [3, 3, 5, 3, 3]); // p5, c3
    setVector(answers, 'informatics', [3, 3, 5, 2, 4]); // p5, c4
    setVector(answers, 'civics', [2, 3, 4, 5, 4]); // p4, c4

    const result = recommend(answers);
    expectSaneResult(result);

    for (const id of ['math', 'physics', 'chemistry', 'english', 'informatics', 'civics'] as SubjectId[]) {
      expect(result.ranking.find((entry) => entry.subjectId === id)?.finalScore, id).toBe(60);
    }

    // Nhóm 60 điểm: p5 (informatics c4 > english c3 > physics c2), rồi p4 (civics),
    // rồi p3 (chemistry c4 > math c2). Cùng p và c thì thứ tự môn gốc quyết định.
    expect(result.ranking.slice(0, 6).map((entry) => entry.subjectId)).toEqual([
      'informatics',
      'english',
      'physics',
      'civics',
      'chemistry',
      'math',
    ]);
    // 7 môn còn lại 50 điểm, giữ thứ tự gốc.
    expect(result.ranking.slice(6).every((entry) => entry.finalScore === 50)).toBe(true);
    expect(result.ranking.slice(6).map((entry) => entry.subjectId)).toEqual([
      'biology',
      'literature',
      'chinese',
      'french',
      'japanese',
      'geography',
      'history',
    ]);

    expect(result.top1.subjectId).toBe('informatics');
    expect(result.top1.tieBreak.consulted).toBe(true);
    expect(result.top1.tieBreak.changed).toBe(true);
    expect(result.top1.tieBreak.note).toContain('Hòa 60.00 điểm với Tiếng Anh (Top 2)');
    expect(result.top1.tieBreak.note).toContain('xếp trên vì');
    expect(result.top1.tieBreak.note).toContain('cùng áp lực/cày đề 5/5');
    expect(result.top1.tieBreak.note).toContain('tự tin thực tế 4/5 cao hơn 3/5');
    expect(result.confidenceGap).toBe(0);
    expect(result.fitLevel).toBe('Cân nhắc');
    expect(result.fitExplanation).toContain('quá sát nhau');
    expect(result.gapNote).toContain('bằng điểm 60.00');
  });

  it('cùng áp lực và cùng tự tin: thứ tự môn gốc là tie-breaker cuối cùng', () => {
    const answers = makeAnswers(3);
    // Cùng 60 điểm, cùng p5/c2: physics (order 1) phải đứng trước informatics (order 11).
    setVector(answers, 'physics', [3, 3, 5, 4, 2]);
    setVector(answers, 'informatics', [3, 3, 5, 4, 2]);
    const result = recommend(answers);
    expect(result.ranking.slice(0, 2).map((entry) => entry.subjectId)).toEqual(['physics', 'informatics']);
    expect(result.confidenceGap).toBe(0);
    expect(result.top1.tieBreak.changed).toBe(false);
    expect(result.top1.tieBreak.consulted).toBe(true);
    expect(result.top1.tieBreak.note).toContain('thứ tự môn gốc (Vật lý đứng trước) quyết định');
  });

  it('chênh 1.25 điểm (< 3): môn điểm cao hơn vẫn đứng trên, không đảo bằng tie-breaker', () => {
    const answers = makeAnswers(3);
    // math: [5,5,4,5,5] ⇒ 95.00 (p=4, c=5)
    setVector(answers, 'math', [5, 5, 4, 5, 5]);
    // physics: [5,4,5,5,5] ⇒ 93.75 (p=5, c=5) — áp lực cao hơn nhưng điểm thấp hơn.
    setVector(answers, 'physics', [5, 4, 5, 5, 5]);

    const result = recommend(answers);
    expect(result.top1.subjectId).toBe('math');
    expect(result.top1.finalScore).toBe(95);
    expect(result.ranking[1].subjectId).toBe('physics');
    expect(result.ranking[1].finalScore).toBe(93.75);
    // 1.25 làm tròn 1 chữ số → 1.3; confidenceGap, fitExplanation và gapNote dùng cùng số này.
    expect(result.confidenceGap).toBe(1.3);
    expect(result.fitExplanation).toContain('1.3 điểm');
    expect(result.gapNote).toContain('1.3 điểm');
    expect(result.gapNote).toContain('finalScore cao hơn');
    expect(result.top1.tieBreak.consulted).toBe(false);
    expect(result.top1.tieBreak.changed).toBe(false);
    expect(result.top1.tieBreak.note).toBeNull();
    expect(result.tieBreakChangedTop).toBe(false);
    expect(result.fitLevel).toBe('Cân nhắc');
  });

  it('chênh 2.5 điểm (< 3): môn điểm cao hơn giữ Top 1', () => {
    const answers = makeAnswers(3);
    setAnswer(answers, 'math', 'style', 5); // 57.50 (p3, c3)
    setAnswer(answers, 'physics', 'pressure', 4); // 55.00 (p4, c3)
    const result = recommend(answers);
    expect(result.top1.subjectId).toBe('math');
    expect(result.top1.finalScore).toBe(57.5);
    expect(result.ranking[1].subjectId).toBe('physics');
    expect(result.ranking[1].finalScore).toBe(55);
    expect(result.confidenceGap).toBe(2.5);
    expect(result.top1.tieBreak.consulted).toBe(false);
    expect(result.top1.tieBreak.changed).toBe(false);
    expect(result.gapNote).toContain('2.5 điểm');
    expect(result.gapNote).toContain('finalScore cao hơn');
    expect(result.fitLevel).toBe('Cân nhắc');
  });

  it('chênh 3.75 điểm (≥ 3): không kích hoạt tie-breaker ở vị trí dẫn đầu, gap làm tròn 1 chữ số', () => {
    const answers = makeAnswers(3);
    setAnswer(answers, 'math', 'style', 5); // 57.50 (p3, c3)
    setAnswer(answers, 'physics', 'confidence', 4); // 53.75 (p3, c4) — tự tin hơn nhưng cách 3.75 điểm
    const result = recommend(answers);
    expect(result.top1.subjectId).toBe('math');
    expect(result.top1.finalScore).toBe(57.5);
    expect(result.ranking[1].subjectId).toBe('physics');
    expect(result.confidenceGap).toBe(3.8);
    expect(result.top1.tieBreak.consulted).toBe(false);
    expect(result.ranking[1].tieBreak.consulted).toBe(false);
    // Nhóm 50 điểm phía dưới vẫn có tie-breaker riêng, nhưng không ảnh hưởng Top 1/Top 2.
    expect(result.top1.tieBreak.changed).toBe(false);
    expect(result.tieBreakChangedTop).toBe(false);
  });

  it('hòa điểm do áp lực quyết định: tieBreak.note nêu rõ lý do Top 1 trên Top 2', () => {
    const answers = makeAnswers(3);
    setVector(answers, 'math', [3, 4, 3, 5, 2]); // 60.00 (p3, c2) — thứ tự môn gốc đứng trước
    setVector(answers, 'physics', [3, 3, 5, 4, 2]); // 60.00 (p5, c2)
    const result = recommend(answers);
    expect(result.top1.subjectId).toBe('physics');
    expect(result.ranking[1].subjectId).toBe('math');
    expect(result.top1.tieBreak.changed).toBe(true);
    expect(result.tieBreakChangedTop).toBe(true);
    expect(result.top1.tieBreak.note).toBe(
      'Hòa 60.00 điểm với Toán học (Top 2); xếp trên vì áp lực/cày đề 5/5 cao hơn 3/5.',
    );
    // Môn xếp sau cũng có note giải thích vì sao bị đẩy xuống.
    expect(result.ranking[1].tieBreak.note).toContain('Hòa 60.00 điểm với Vật lý (Top 1)');
    expect(result.ranking[1].tieBreak.note).toContain('áp lực/cày đề 3/5 thấp hơn 5/5');
    expect(result.gapNote).toContain('bằng điểm 60.00');
    expect(result.fitExplanation).toContain('0.0 điểm');
  });

  it('kết quả ổn định: gọi lại nhiều lần, đổi thứ tự khóa answers vẫn giống hệt', () => {
    const answers = buildPresetAnswers('natural');
    const a = recommend(answers);
    const b = recommend(answers);
    const reversedKeys = Object.fromEntries(Object.entries(answers).reverse()) as Answers;
    const c = recommend(reversedKeys);
    expect(a).toEqual(b);
    expect(a).toEqual(c);
    expect(JSON.stringify(a)).toBe(JSON.stringify(c));
  });

  it('fitLevel phản ánh cả điểm Top 1 và confidenceGap', () => {
    const { highScore, highGap, mediumScore, mediumGap } = FIT_THRESHOLDS;
    expect(TIE_BREAK_THRESHOLD).toBe(3);
    expect(classifyFitLevel(highScore, highGap)).toBe('Rất phù hợp');
    expect(classifyFitLevel(80, highGap)).toBe('Rất phù hợp');
    expect(classifyFitLevel(highScore, highGap - 0.01)).toBe('Khá phù hợp');
    expect(classifyFitLevel(80, 4.99)).toBe('Khá phù hợp');
    expect(classifyFitLevel(80, 2.99)).toBe('Cân nhắc');
    expect(classifyFitLevel(mediumScore, mediumGap)).toBe('Khá phù hợp');
    expect(classifyFitLevel(mediumScore, mediumGap - 0.01)).toBe('Cân nhắc');
    expect(classifyFitLevel(mediumScore - 0.01, 10)).toBe('Cân nhắc');
    expect(classifyFitLevel(highScore - 0.01, 3)).toBe('Khá phù hợp');
  });
});

describe('cảnh báo thực tế và nhãn "thích phần vỏ"', () => {
  it('chỉ gắn nhãn khi hứng thú ≥ 4 và áp lực ≤ 2', () => {
    expect(getShellWarning(4, 2)).toBe(WARNING_TEXT);
    expect(getShellWarning(5, 1)).toBe(WARNING_TEXT);
    expect(getShellWarning(4, 3)).toBeNull();
    expect(getShellWarning(3, 2)).toBeNull();
    expect(getShellWarning(5, 3)).toBeNull();
    expect(getShellWarning(3, 1)).toBeNull();
    expect(WARNING_TEXT).toBe('Coi chừng thích phần vỏ, chưa hợp cường độ thi đấu');
  });

  it('preset "thích phần vỏ" gắn cảnh báo cho top và không gắn nhầm môn khác', () => {
    const result = recommend(buildPresetAnswers('surface'));
    expectSaneResult(result);
    expect(result.top1.subjectId).toBe('informatics');
    expect(result.top1.warning).toBe(true);
    expect(result.top1.warningText).toBe(WARNING_TEXT);
    expect(result.top1.responses.interest).toBeGreaterThanOrEqual(4);
    expect(result.top1.responses.pressure).toBeLessThanOrEqual(2);
    for (const entry of result.ranking) {
      const expected = entry.responses.interest >= 4 && entry.responses.pressure <= 2;
      expect(entry.warning, entry.subjectId).toBe(expected);
      expect(entry.warningText).toBe(expected ? WARNING_TEXT : null);
    }
  });

  it('top 3 luôn có thể truy xuất hiểu lầm thường gặp và thực tế đề thi', () => {
    for (const preset of DEMO_PRESETS) {
      const result = recommend(buildPresetAnswers(preset.id));
      for (const entry of result.top3) {
        const subject = SUBJECT_BY_ID[entry.subjectId];
        expect(subject.commonMisconception.length).toBeGreaterThan(20);
        expect(subject.examReality.length).toBeGreaterThan(20);
      }
    }
  });
});

describe('điều chỉnh nhanh', () => {
  it('không bật tiêu chí nào ⇒ adjustment = 0, finalScore = baseScore', () => {
    const result = recommend(buildPresetAnswers('natural'));
    expect(result.adjusted).toBe(false);
    expect(result.activeAdjustments).toEqual([]);
    for (const entry of result.ranking) {
      expect(entry.adjustment).toBe(0);
      expect(entry.finalScore).toBe(entry.baseScore);
      expect(entry.adjustmentDetails).toEqual([]);
    }
  });

  it('"Tránh áp lực tính toán nặng" trừ đúng môn nặng toán, không trừ môn nhẹ', () => {
    const answers = buildPresetAnswers('language');
    const base = recommend(answers);
    const adjusted = recommend(answers, { avoidHeavyMath: true });
    expectSaneResult(adjusted);
    expect(adjusted.activeAdjustments).toEqual(['avoidHeavyMath']);

    const mathBase = base.ranking.find((entry) => entry.subjectId === 'math')!;
    const mathAdjusted = adjusted.ranking.find((entry) => entry.subjectId === 'math')!;
    // mathLoad 98, ngưỡng 45, hệ số 0.1 ⇒ −5.3
    expect(mathAdjusted.adjustment).toBe(-5.3);
    expect(mathAdjusted.finalScore).toBeCloseTo(mathBase.baseScore - 5.3, 2);

    const literatureBase = base.ranking.find((entry) => entry.subjectId === 'literature')!;
    const literatureAdjusted = adjusted.ranking.find((entry) => entry.subjectId === 'literature')!;
    expect(literatureAdjusted.baseScore).toBe(literatureBase.baseScore);
    expect(literatureAdjusted.adjustment).toBe(0);
  });

  it('các tiêu chí cộng/trừ đúng hồ sơ tĩnh và xếp hạng lại ngay', () => {
    const answers = buildPresetAnswers('natural');
    const base = recommend(answers);
    const boosted = recommend(answers, { reasoning: true, languageMemory: true });
    expectSaneResult(boosted);
    expect(boosted.activeAdjustments).toEqual(['reasoning', 'languageMemory']);

    for (const entry of boosted.ranking) {
      expect(entry.adjustmentDetails.map((detail) => detail.key)).toEqual(['reasoning', 'languageMemory']);
      const subject = SUBJECT_BY_ID[entry.subjectId];
      const expectedDelta =
        Math.round((subject.traits.reasoning - 50) * 0.09 * 100) / 100 +
        Math.round((subject.traits.languageMemory - 50) * 0.09 * 100) / 100;
      expect(entry.adjustment).toBeCloseTo(expectedDelta, 1);
      expect(entry.finalScore).toBeCloseTo(
        Math.min(100, Math.max(0, entry.baseScore + entry.adjustment)),
        5,
      );
    }

    const mathBase = base.ranking.find((entry) => entry.subjectId === 'math')!;
    const mathBoosted = boosted.ranking.find((entry) => entry.subjectId === 'math')!;
    expect(mathBoosted.finalScore).toBeGreaterThan(mathBase.finalScore);
    expect(boosted.top1.subjectId).toBe('informatics');
  });

  it('bật đủ 4 tiêu chí không tạo NaN, điểm luôn nằm trong 0–100', () => {
    const allOn = { speed: true, reasoning: true, languageMemory: true, avoidHeavyMath: true };
    for (const preset of DEMO_PRESETS) {
      const result = recommend(buildPresetAnswers(preset.id), allOn);
      expectSaneResult(result);
      expect(result.activeAdjustments).toEqual(ADJUSTMENT_DEFS.map((definition) => definition.key));
    }
    const result = recommend(makeAnswers(5), allOn);
    const math = result.ranking.find((entry) => entry.subjectId === 'math')!;
    expect(math.baseScore).toBe(100);
    expect(math.adjustment).toBeLessThan(0);
    expect(math.finalScore).toBeLessThanOrEqual(100);
    expect(Number.isFinite(math.finalScore)).toBe(true);
  });

  it('sau điều chỉnh: điểm cao hơn vẫn giữ Top 1 dù chênh < 3, gap làm tròn đồng bộ 1 chữ số', () => {
    const answers = buildPresetAnswers('surface');
    const plain = recommend(answers);
    const adjusted = recommend(answers, { languageMemory: true, avoidHeavyMath: true });
    expect(plain.top1.subjectId).toBe('informatics');
    expectSaneResult(adjusted);
    // Tiếng Anh 57.5 + 3.78 = 61.28; Tin học 67.5 − 1.98 − 4.10 = 61.42 ⇒ sát nhau 0.14 điểm.
    // Tin học điểm cao hơn nên vẫn đứng trên; tie-breaker không được phép lật ngược.
    expect(adjusted.top1.subjectId).toBe('informatics');
    expect(adjusted.top1.finalScore).toBe(61.42);
    expect(adjusted.ranking[1].subjectId).toBe('english');
    expect(adjusted.ranking[1].finalScore).toBe(61.28);
    expect(adjusted.confidenceGap).toBe(0.1);
    expect(adjusted.top1.tieBreak.consulted).toBe(false);
    expect(adjusted.top1.tieBreak.changed).toBe(false);
    expect(adjusted.fitExplanation).toContain('0.1 điểm');
    expect(adjusted.gapNote).toContain('0.1 điểm');
    expect(adjusted.gapNote).toContain('finalScore cao hơn');
    expect(adjusted.fitLevel).toBe('Cân nhắc');
  });

  it('tái hiện dữ liệu xuất 30/12: Hóa 68.75 > Tin 68.40 ⇒ Hóa Top 1, gap 0.4 đồng bộ', () => {
    const answers = makeAnswers(2); // 25.00 điểm cho các môn còn lại
    // Tin học: [4,3,4,5,4] ⇒ 72.50 − 4.10 = 68.40
    setVector(answers, 'informatics', [4, 3, 4, 5, 4]);
    // Hóa học: [4,4,4,4,3] ⇒ 71.25 − 2.50 = 68.75
    setVector(answers, 'chemistry', [4, 4, 4, 4, 3]);

    const result = recommend(answers, { avoidHeavyMath: true });
    expectSaneResult(result);
    expect(result.top1.subjectId).toBe('chemistry');
    expect(result.top1.finalScore).toBe(68.75);
    expect(result.ranking[1].subjectId).toBe('informatics');
    expect(result.ranking[1].finalScore).toBe(68.4);
    expect(result.confidenceGap).toBe(0.4);
    expect(result.fitLevel).toBe('Cân nhắc');
    expect(result.fitExplanation).toContain('68.8 điểm');
    expect(result.fitExplanation).toContain('0.4 điểm');
    expect(result.fitExplanation).not.toContain('0.3');
    expect(result.gapNote).toContain('0.4 điểm');
    expect(result.gapNote).toContain('finalScore cao hơn');
    expect(result.gapNote).not.toContain('thắng tie-breaker');
    expect(result.top1.tieBreak.consulted).toBe(false);
    expect(result.tieBreakChangedTop).toBe(false);
    expect(result.ranking.slice(0, 2).map((entry) => entry.subjectId)).toEqual(['chemistry', 'informatics']);
    expect(result.ranking[2].finalScore).toBeLessThan(68);

    const info = result.ranking.find((entry) => entry.subjectId === 'informatics')!;
    expect(info.baseScore).toBe(72.5);
    expect(info.adjustment).toBe(-4.1);
  });
});

describe('preset, random và dữ liệu bất biến', () => {
  it('mọi preset đều đủ 65 câu, không NaN, không trùng môn, ổn định', () => {
    for (const preset of DEMO_PRESETS) {
      const answers = buildPresetAnswers(preset.id);
      expect(Object.keys(answers)).toHaveLength(65);
      expect(isComplete(answers)).toBe(true);
      expect(getMissingQuestionIds(answers)).toEqual([]);
      const first = recommend(answers);
      const second = recommend(answers);
      expectSaneResult(first);
      expect(first).toEqual(second);
    }
  });

  it('preset "Khối tự nhiên" cho kết quả đúng như kỳ vọng', () => {
    const result = recommend(buildPresetAnswers('natural'));
    expect(result.top1.subjectId).toBe('informatics');
    expect(result.top1.baseScore).toBe(96.25);
    expect(result.top3.map((entry) => entry.subjectId)).toEqual(['informatics', 'math', 'physics']);
    expect(result.confidenceGap).toBe(5);
    expect(result.fitLevel).toBe('Rất phù hợp');
    expect(result.reconsider.map((entry) => entry.subjectId)).toEqual(['french', 'japanese']);
  });

  it('preset "Ngôn ngữ – xã hội" và "Công nghệ – tư duy" ổn định', () => {
    const language = recommend(buildPresetAnswers('language'));
    expect(language.top1.subjectId).toBe('english');
    expect(language.top1.baseScore).toBe(95);
    expect(language.top3.map((entry) => entry.subjectId)).toEqual(['english', 'literature', 'history']);
    expect(language.fitLevel).toBe('Khá phù hợp');
    expect(language.reconsider.map((entry) => entry.subjectId)).toEqual(['chemistry', 'informatics']);

    const tech = recommend(buildPresetAnswers('tech'));
    expect(tech.top1.subjectId).toBe('informatics');
    expect(tech.top1.baseScore).toBe(100);
    expect(tech.top3.map((entry) => entry.subjectId)).toEqual(['informatics', 'math', 'physics']);
    expect(tech.fitLevel).toBe('Rất phù hợp');
  });

  it('điền ngẫu nhiên có seed: đủ 65 câu, giá trị 1–5, deterministic, 100 seed đều không NaN', () => {
    const first = randomAnswers(123);
    const second = randomAnswers(123);
    expect(first).toEqual(second);
    expect(Object.keys(first)).toHaveLength(65);
    expect(Object.values(first).every((value) => Number.isInteger(value) && value >= 1 && value <= 5)).toBe(true);
    expect(randomAnswers(124)).not.toEqual(first);

    for (let seed = 0; seed < 100; seed += 1) {
      expectSaneResult(recommend(randomAnswers(seed)));
    }
  });

  it('báo lỗi rõ ràng khi thiếu câu hoặc giá trị ngoài 1–5', () => {
    const partial: Record<string, unknown> = makeAnswers(3);
    delete partial['math-interest'];
    expect(getMissingQuestionIds(partial)).toEqual(['math-interest']);
    expect(isComplete(partial)).toBe(false);
    expect(() => validateAnswers(partial)).toThrow(/math-interest/);
    expect(() => recommend(partial as Answers)).toThrow();

    const invalid: Record<string, unknown> = makeAnswers(3);
    invalid['physics-thinking'] = 6;
    expect(getMissingQuestionIds(invalid)).toEqual(['physics-thinking']);
    expect(() => recommend(invalid as Answers)).toThrow(/physics-thinking/);
  });
});
