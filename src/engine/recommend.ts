/**
 * Engine gợi ý môn thi HSG — thuần túy, deterministic, không gọi mạng, không AI.
 *
 * Quy trình:
 * 1. Mỗi môn: điểm thô = trung bình có trọng số 5 câu (thang 1–5), chuẩn hóa tuyến tính về 0–100.
 * 2. Cộng/trừ điểm theo các nút "Điều chỉnh nhanh" (hồ sơ tĩnh của môn).
 * 3. Xếp hạng: finalScore giảm dần là khóa chính tuyệt đối (môn điểm cao hơn luôn đứng trên).
 *    Chỉ khi các môn bằng finalScore (chênh 0 < ngưỡng 3.00) mới dùng tie-breaker:
 *    áp lực/cày đề ↓, tự tin thực tế ↓, thứ tự môn ↑.
 * 4. Tính confidenceGap (làm tròn 1 chữ số thập phân, đồng bộ với diễn giải), fitLevel,
 *    cảnh báo "thích phần vỏ" và lý do bằng template.
 */

import {
  DIMENSIONS,
  DIMENSION_BY_KEY,
  QUESTIONS,
  QUESTION_BY_ID,
  SUBJECT_BY_ID,
  SUBJECTS,
  TOTAL_QUESTIONS,
  questionId,
  type DimensionKey,
  type GroupId,
  type SubjectDefinition,
  type SubjectId,
} from '../data/subjects';

export type AnswerValue = 1 | 2 | 3 | 4 | 5;
export type Answers = Record<string, AnswerValue>;

export type AdjustmentKey = 'speed' | 'reasoning' | 'languageMemory' | 'avoidHeavyMath';
export type Adjustments = Record<AdjustmentKey, boolean>;

export type FitLevel = 'Rất phù hợp' | 'Khá phù hợp' | 'Cân nhắc';

export interface AdjustmentDefinition {
  key: AdjustmentKey;
  label: string;
  shortLabel: string;
  description: string;
}

export const ADJUSTMENT_KEYS: readonly AdjustmentKey[] = [
  'speed',
  'reasoning',
  'languageMemory',
  'avoidHeavyMath',
] as const;

export const ADJUSTMENT_DEFS: readonly AdjustmentDefinition[] = [
  {
    key: 'speed',
    label: 'Ưu tiên tốc độ bứt phá',
    shortLabel: 'Tốc độ bứt phá',
    description: 'Cộng điểm cho các môn dễ thấy tiến bộ rõ sớm khi luyện đều (ngoại ngữ, Địa, GDCD…).',
  },
  {
    key: 'reasoning',
    label: 'Thiên về suy luận/cơ chế',
    shortLabel: 'Suy luận / cơ chế',
    description: 'Cộng điểm cho các môn nặng suy luận, cơ chế, chứng minh (Toán, Lý, Tin, Hóa…).',
  },
  {
    key: 'languageMemory',
    label: 'Thiên về ngôn ngữ/ghi nhớ',
    shortLabel: 'Ngôn ngữ / ghi nhớ',
    description: 'Cộng điểm cho các môn thiên về ngôn ngữ, ghi nhớ có hệ thống (Văn, Sử, ngoại ngữ…).',
  },
  {
    key: 'avoidHeavyMath',
    label: 'Tránh áp lực tính toán nặng',
    shortLabel: 'Tránh tính toán nặng',
    description: 'Trừ điểm dần các môn có áp lực tính toán định lượng cao (Toán, Lý, Tin, Hóa).',
  },
] as const;

export const EMPTY_ADJUSTMENTS: Adjustments = {
  speed: false,
  reasoning: false,
  languageMemory: false,
  avoidHeavyMath: false,
};

/** Ngưỡng "sát nút": chênh lệch nhỏ hơn 3.00 điểm được ghi chú là sát nhau; môn điểm cao hơn luôn xếp trên. */
export const TIE_BREAK_THRESHOLD = 3;

/** Ngưỡng phân loại fitLevel tổng thể. */
export const FIT_THRESHOLDS = {
  highScore: 70,
  highGap: 5,
  mediumScore: 60,
  mediumGap: 3,
} as const;

export const WARNING_TEXT = 'Coi chừng thích phần vỏ, chưa hợp cường độ thi đấu';

/** Hệ số điều chỉnh: mỗi tiêu chí tối đa khoảng ±4.5 điểm, trừ tính toán tối đa -5.3 điểm. */
export const ADJUSTMENT_COEFFICIENTS = {
  speed: 0.09,
  reasoning: 0.09,
  languageMemory: 0.09,
  avoidHeavyMath: 0.1,
  mathLoadThreshold: 45,
} as const;

export interface AdjustmentDetail {
  key: AdjustmentKey;
  label: string;
  delta: number;
}

export interface TieBreakInfo {
  /** Môn này bằng finalScore với ít nhất một môn khác nên tie-breaker được dùng để phân định thứ tự. */
  consulted: boolean;
  /** Tie-breaker đã đổi vị trí của môn này trong nhóm hòa điểm so với thứ tự môn gốc. */
  changed: boolean;
  /** Giải thích rõ vì sao môn này đứng trên/kém môn kề sát trong nhóm hòa điểm (null nếu không hòa). */
  note: string | null;
}

export interface SubjectResult {
  subjectId: SubjectId;
  name: string;
  fullName: string;
  mark: string;
  group: GroupId;
  originalOrder: number;
  rank: number;
  baseScore: number;
  adjustment: number;
  finalScore: number;
  adjustmentDetails: AdjustmentDetail[];
  /** Điểm trung bình có trọng số trên thang 1–5. */
  weightedMean: number;
  /** Câu trả lời gốc của 5 chiều, dùng cho tie-breaker và giải thích. */
  responses: Record<DimensionKey, AnswerValue>;
  reason: string;
  warning: boolean;
  warningText: string | null;
  tieBreak: TieBreakInfo;
}

export interface RecommendationResult {
  engineVersion: 'rule-v1';
  top1: SubjectResult;
  top3: SubjectResult[];
  /** Hai môn xếp cuối (hạng 12, 13) — điểm thấp nhất sau khi đã xét tie-breaker. */
  reconsider: [SubjectResult, SubjectResult];
  ranking: SubjectResult[];
  confidenceGap: number;
  fitLevel: FitLevel;
  fitExplanation: string;
  gapNote: string;
  tieBreakUsed: boolean;
  tieBreakChangedTop: boolean;
  adjusted: boolean;
  activeAdjustments: AdjustmentKey[];
  totalQuestions: number;
}

function round2(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function toCents(score: number): number {
  return Math.round(score * 100);
}

/** Khoảng cách giữa hai điểm, làm tròn 1 chữ số thập phân; tính theo cent để 0.35 ⇒ 0.4 nhất quán. */
function roundGapToTenths(a: number, b: number): number {
  return Math.round(Math.abs(toCents(a) - toCents(b)) / 10) / 10;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function isAnswerValue(value: unknown): value is AnswerValue {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

export function getMissingQuestionIds(answers: Partial<Record<string, unknown>>): string[] {
  return QUESTIONS.filter((question) => !isAnswerValue(answers[question.id])).map((question) => question.id);
}

export function isComplete(answers: Partial<Record<string, unknown>>): answers is Answers {
  return getMissingQuestionIds(answers).length === 0;
}

/** Kiểm tra đủ 65 câu và mọi giá trị đều là số nguyên 1–5; nếu thiếu thì báo lỗi rõ ràng. */
export function validateAnswers(answers: Record<string, unknown>): asserts answers is Answers {
  const missing = getMissingQuestionIds(answers);
  if (missing.length > 0) {
    const preview = missing.slice(0, 5).join(', ');
    const more = missing.length > 5 ? `, … (+${missing.length - 5})` : '';
    throw new Error(`Còn thiếu hoặc sai ${missing.length} câu trả lời: ${preview}${more}`);
  }
}

export function normalizeAdjustments(input: Partial<Adjustments> | undefined): Adjustments {
  return {
    speed: Boolean(input?.speed),
    reasoning: Boolean(input?.reasoning),
    languageMemory: Boolean(input?.languageMemory),
    avoidHeavyMath: Boolean(input?.avoidHeavyMath),
  };
}

/** Điểm gốc 0–100 của một môn, trước điều chỉnh. */
export function computeBaseScore(subject: SubjectDefinition, answers: Answers): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const dimension of DIMENSIONS) {
    const question = QUESTION_BY_ID[questionId(subject.id, dimension.key)];
    const value = answers[question.id];
    if (!isAnswerValue(value)) {
      throw new Error(`Câu ${question.id} chưa có giá trị hợp lệ (1–5).`);
    }
    weightedSum += value * dimension.weight;
    totalWeight += dimension.weight;
  }

  const weightedMean = weightedSum / totalWeight;
  // Thang 1–5 → 0–100: 1 ⇒ 0, 3 ⇒ 50, 5 ⇒ 100.
  return clamp(round2((weightedMean - 1) * 25), 0, 100);
}

export function computeAdjustmentDetails(
  subject: SubjectDefinition,
  adjustments: Adjustments,
): AdjustmentDetail[] {
  const { speed, reasoning, languageMemory, avoidHeavyMath, mathLoadThreshold } = ADJUSTMENT_COEFFICIENTS;
  const raw: Partial<Record<AdjustmentKey, number>> = {
    speed: (subject.traits.speed - 50) * speed,
    reasoning: (subject.traits.reasoning - 50) * reasoning,
    languageMemory: (subject.traits.languageMemory - 50) * languageMemory,
    avoidHeavyMath: -Math.max(0, subject.traits.mathLoad - mathLoadThreshold) * avoidHeavyMath,
  };

  return ADJUSTMENT_DEFS.filter((definition) => adjustments[definition.key]).map((definition) => ({
    key: definition.key,
    label: definition.shortLabel,
    delta: round2(raw[definition.key] ?? 0),
  }));
}

/** Quy tắc fitLevel tổng thể, phụ thuộc cả điểm Top 1 lẫn confidenceGap. */
export function classifyFitLevel(topScore: number, confidenceGap: number): FitLevel {
  const { highScore, highGap, mediumScore, mediumGap } = FIT_THRESHOLDS;
  if (topScore >= highScore && confidenceGap >= highGap) return 'Rất phù hợp';
  if (topScore >= mediumScore && confidenceGap >= mediumGap) return 'Khá phù hợp';
  return 'Cân nhắc';
}

/** Cảnh báo "thích phần vỏ": hứng thú cao (≥ 4) nhưng chịu áp lực thấp (≤ 2). */
export function getShellWarning(interest: number, pressure: number): string | null {
  return interest >= 4 && pressure <= 2 ? WARNING_TEXT : null;
}

function dimensionPhrase(subject: SubjectDefinition, dimension: DimensionKey): string {
  switch (dimension) {
    case 'interest':
      return 'hứng thú tự nhiên';
    case 'thinking':
      return `tư duy ${subject.thinkingPhrase}`;
    case 'pressure':
      return 'sức chịu áp lực/cày đề';
    case 'style':
      return `kiểu học ${subject.stylePhrase}`;
    case 'confidence':
      return 'độ tự tin thực tế';
  }
}

function sortedStrengths(responses: Record<DimensionKey, AnswerValue>): DimensionKey[] {
  return [...DIMENSIONS]
    .filter((dimension) => responses[dimension.key] >= 4)
    .sort(
      (a, b) =>
        responses[b.key] - responses[a.key] ||
        b.weight - a.weight ||
        DIMENSIONS.indexOf(a) - DIMENSIONS.indexOf(b),
    )
    .map((dimension) => dimension.key);
}

function sortedWeaknesses(responses: Record<DimensionKey, AnswerValue>): DimensionKey[] {
  return [...DIMENSIONS]
    .sort(
      (a, b) =>
        responses[a.key] - responses[b.key] ||
        b.weight - a.weight ||
        DIMENSIONS.indexOf(a) - DIMENSIONS.indexOf(b),
    )
    .map((dimension) => dimension.key);
}

type ReasonRole = 'top' | 'middle' | 'low';

/** Lý do ngắn gọn, sinh 100% từ template + dữ liệu câu trả lời. */
export function buildReason(
  subject: SubjectDefinition,
  responses: Record<DimensionKey, AnswerValue>,
  role: ReasonRole,
): string {
  const strengths = sortedStrengths(responses);
  const weaknesses = sortedWeaknesses(responses);
  const lowest = weaknesses[0];
  const lowestValue = responses[lowest];
  const highestValue = Math.max(...DIMENSIONS.map((dimension) => responses[dimension.key]));

  if (role === 'top') {
    const strengthText =
      strengths.length > 0
        ? `Nổi bật: ${strengths
            .slice(0, 2)
            .map((key) => `${dimensionPhrase(subject, key)} (${responses[key]}/5)`)
            .join(', ')}.`
        : highestValue >= 3
          ? 'Chưa có điểm nào thật nổi bật; các câu trả lời mới ở mức vừa phải.'
          : 'Các câu trả lời còn thấp, chưa có tín hiệu nổi bật.';

    const weaknessText =
      lowestValue <= 3
        ? `Cần lưu ý: ${dimensionPhrase(subject, lowest)} (${lowestValue}/5).`
        : 'Không có điểm yếu đáng kể.';

    return `${strengthText} ${weaknessText}`;
  }

  if (role === 'low') {
    if (lowestValue <= 3) {
      const weakText = weaknesses
        .filter((key) => responses[key] <= 3)
        .slice(0, 2)
        .map((key) => `${dimensionPhrase(subject, key)} (${responses[key]}/5)`)
        .join(' và ');
      return `Điểm thấp nhất ở ${weakText}; chưa đủ sức cạnh tranh so với phần còn lại.`;
    }
    return 'Các câu trả lời đều tích cực; môn này xếp cuối do thứ tự ổn định sau tie-breaker, không phải vì điểm yếu rõ rệt.';
  }

  const best = [...DIMENSIONS].sort(
    (a, b) =>
      responses[b.key] - responses[a.key] ||
      b.weight - a.weight ||
      DIMENSIONS.indexOf(a) - DIMENSIONS.indexOf(b),
  )[0];
  const worst = weaknesses[0];

  if (responses[best.key] === responses[worst]) {
    return `Các tiêu chí khá cân bằng quanh mức ${responses[best.key]}/5.`;
  }
  return `Mạnh nhất: ${dimensionPhrase(subject, best.key)} (${responses[best.key]}/5); thấp nhất: ${dimensionPhrase(subject, worst)} (${responses[worst]}/5).`;
}

interface ScoredSubject {
  subject: SubjectDefinition;
  baseScore: number;
  finalScore: number;
  adjustment: number;
  adjustmentDetails: AdjustmentDetail[];
  weightedMean: number;
  responses: Record<DimensionKey, AnswerValue>;
}

interface OrderedSubject {
  scored: ScoredSubject;
  tieBreak: TieBreakInfo;
}

function scoreSubject(subject: SubjectDefinition, answers: Answers, adjustments: Adjustments): ScoredSubject {
  const responses = {} as Record<DimensionKey, AnswerValue>;
  let weightedSum = 0;
  let totalWeight = 0;

  for (const dimension of DIMENSIONS) {
    const value = answers[questionId(subject.id, dimension.key)];
    if (!isAnswerValue(value)) {
      throw new Error(`Câu ${questionId(subject.id, dimension.key)} chưa có giá trị hợp lệ (1–5).`);
    }
    responses[dimension.key] = value;
    weightedSum += value * dimension.weight;
    totalWeight += dimension.weight;
  }

  const weightedMean = weightedSum / totalWeight;
  const baseScore = clamp(round2((weightedMean - 1) * 25), 0, 100);
  const adjustmentDetails = computeAdjustmentDetails(subject, adjustments);
  const rawAdjustment = adjustmentDetails.reduce((sum, detail) => sum + detail.delta, 0);
  const finalScore = clamp(round2(baseScore + rawAdjustment), 0, 100);
  const adjustment = round2(finalScore - baseScore);

  return {
    subject,
    baseScore,
    finalScore,
    adjustment,
    adjustmentDetails,
    weightedMean: round2(weightedMean * 1000) / 1000,
    responses,
  };
}

/** Vì sao `winner` xếp trên `loser` khi hai môn bằng finalScore (nhìn từ phía `perspective`). */
function tieReason(winner: ScoredSubject, loser: ScoredSubject, perspective: 'above' | 'below'): string {
  const w = winner.responses;
  const l = loser.responses;

  if (w.pressure !== l.pressure) {
    return perspective === 'above'
      ? `áp lực/cày đề ${w.pressure}/5 cao hơn ${l.pressure}/5`
      : `áp lực/cày đề ${l.pressure}/5 thấp hơn ${w.pressure}/5`;
  }
  if (w.confidence !== l.confidence) {
    return perspective === 'above'
      ? `cùng áp lực/cày đề ${w.pressure}/5 nhưng tự tin thực tế ${w.confidence}/5 cao hơn ${l.confidence}/5`
      : `cùng áp lực/cày đề ${w.pressure}/5 nhưng tự tin thực tế ${l.confidence}/5 thấp hơn ${w.confidence}/5`;
  }
  return `cùng áp lực/cày đề ${w.pressure}/5 và tự tin thực tế ${w.confidence}/5 nên thứ tự môn gốc (${winner.subject.fullName} đứng trước) quyết định`;
}

/**
 * Xếp hạng deterministic:
 * - Khóa chính tuyệt đối: finalScore giảm dần. Môn điểm thấp hơn KHÔNG BAO GIỜ đứng trên môn điểm cao hơn.
 * - Tie-breaker chỉ dùng khi các môn bằng finalScore (chênh 0 < ngưỡng 3.00):
 *   áp lực/cày đề giảm dần → tự tin thực tế giảm dần → thứ tự môn tăng dần.
 * - `tieBreak.note` nêu rõ lý do thứ tự giữa môn này và môn kề sát trong nhóm hòa điểm.
 */
function orderWithTieBreak(scored: ScoredSubject[]): OrderedSubject[] {
  const byScore = [...scored].sort(
    (a, b) => toCents(b.finalScore) - toCents(a.finalScore) || a.subject.order - b.subject.order,
  );

  // Trong từng nhóm bằng finalScore, tie-breaker mới được phép đổi thứ tự.
  const orderedScored: ScoredSubject[] = [];
  let groupStart = 0;
  while (groupStart < byScore.length) {
    const cents = toCents(byScore[groupStart].finalScore);
    let groupEnd = groupStart + 1;
    while (groupEnd < byScore.length && toCents(byScore[groupEnd].finalScore) === cents) {
      groupEnd += 1;
    }
    const group = byScore.slice(groupStart, groupEnd).sort(
      (a, b) =>
        b.responses.pressure - a.responses.pressure ||
        b.responses.confidence - a.responses.confidence ||
        a.subject.order - b.subject.order,
    );
    orderedScored.push(...group);
    groupStart = groupEnd;
  }

  return orderedScored.map((item, index) => {
    const cents = toCents(item.finalScore);
    const sameScore = orderedScored.filter((other) => toCents(other.finalScore) === cents);
    if (sameScore.length < 2) {
      return { scored: item, tieBreak: { consulted: false, changed: false, note: null } };
    }

    const indexInGroup = sameScore.findIndex((other) => other.subject.id === item.subject.id);
    const baseline = [...sameScore].sort((a, b) => a.subject.order - b.subject.order);
    const baselineIndex = baseline.findIndex((other) => other.subject.id === item.subject.id);
    const changed = indexInGroup !== baselineIndex;

    if (indexInGroup === 0) {
      // Đứng đầu nhóm hòa điểm: giải thích vì sao xếp trên môn kế tiếp (với Top 1 là Top 2).
      const below = orderedScored[index + 1];
      const belowLabel = index === 0 ? 'Top 2' : `hạng ${index + 2}`;
      const note = `Hòa ${item.finalScore.toFixed(2)} điểm với ${below.subject.fullName} (${belowLabel}); xếp trên vì ${tieReason(item, below, 'above')}.`;
      return { scored: item, tieBreak: { consulted: true, changed, note } };
    }

    // Các môn còn lại trong nhóm: giải thích vì sao xếp sau môn ngay trên.
    const above = orderedScored[index - 1];
    const aboveLabel = index === 1 ? 'Top 1' : `hạng ${index}`;
    const note = `Hòa ${item.finalScore.toFixed(2)} điểm với ${above.subject.fullName} (${aboveLabel}); xếp sau vì ${tieReason(above, item, 'below')}.`;
    return { scored: item, tieBreak: { consulted: true, changed, note } };
  });
}

function buildGapNote(ordered: OrderedSubject[], gap: number): string {
  const [first, second] = ordered;
  const gapText = gap.toFixed(1);

  if (first.tieBreak.consulted) {
    return `Hai môn bằng điểm ${first.scored.finalScore.toFixed(2)} – ${first.scored.subject.fullName} xếp trên ${second.scored.subject.fullName} nhờ tie-breaker (ưu tiên áp lực/cày đề, rồi tự tin thực tế).`;
  }
  if (gap < TIE_BREAK_THRESHOLD) {
    return `Hai môn chỉ cách ${gapText} điểm (< 3) – ${first.scored.subject.fullName} xếp trên ${second.scored.subject.fullName} vì finalScore cao hơn; tie-breaker chỉ áp dụng khi bằng điểm.`;
  }
  if (gap < 5) {
    return `Chênh lệch ${gapText} điểm chưa phải lợi thế quá lớn – Top 2 vẫn là lựa chọn đáng cân nhắc.`;
  }
  if (gap < 9) {
    return `Chênh lệch ${gapText} điểm là lợi thế vừa phải – nên so sánh thêm Top 2 và Top 3 trước khi chốt.`;
  }
  return `Chênh lệch ${gapText} điểm khá thoáng – nhưng vẫn nên kiểm tra thực tế ở cả Top 3 trước khi chốt.`;
}

function buildFitExplanation(fitLevel: FitLevel, topScore: number, gap: number): string {
  const { highScore, mediumScore } = FIT_THRESHOLDS;
  // `gap` là confidenceGap đã làm tròn 1 chữ số; mọi diễn giải bên dưới dùng đúng gap.toFixed(1).

  if (fitLevel === 'Rất phù hợp') {
    return `Top 1 đạt ${topScore.toFixed(1)} điểm và hơn Top 2 ${gap.toFixed(1)} điểm – đủ cao và đủ tách biệt để ưu tiên.`;
  }
  if (fitLevel === 'Khá phù hợp') {
    if (topScore < highScore) {
      return `Top 1 đạt ${topScore.toFixed(1)} điểm, chưa thật cao nhưng đang hơn Top 2 ${gap.toFixed(1)} điểm – nên cân nhắc cùng Top 3.`;
    }
    return `Top 1 đạt ${topScore.toFixed(1)} điểm và hơn Top 2 ${gap.toFixed(1)} điểm – khá rõ, nhưng vẫn nên đọc kỹ thẻ kiểm tra thực tế.`;
  }
  if (topScore >= mediumScore) {
    return `Top 1 đạt ${topScore.toFixed(1)} điểm nhưng chỉ cách Top 2 ${gap.toFixed(1)} điểm (< 3) – hai môn quá sát nhau, hãy đọc kỹ Top 3 trước khi chốt.`;
  }
  if (gap >= 3) {
    return `Top 1 mới đạt ${topScore.toFixed(1)} điểm – tín hiệu còn yếu dù đang hơn Top 2 ${gap.toFixed(1)} điểm; nên khám phá thêm trước khi chọn.`;
  }
  return `Top 1 mới đạt ${topScore.toFixed(1)} điểm và chỉ cách Top 2 ${gap.toFixed(1)} điểm – tín hiệu còn yếu, chưa đủ tách biệt.`;
}

/**
 * Hàm thuần túy chính của ứng dụng.
 * @throws Error nếu chưa trả lời đủ 65 câu hoặc có giá trị ngoài 1–5.
 */
export function recommend(
  answers: Answers,
  adjustmentsInput?: Partial<Adjustments>,
): RecommendationResult {
  validateAnswers(answers);

  const adjustments = normalizeAdjustments(adjustmentsInput);
  const activeAdjustments = ADJUSTMENT_KEYS.filter((key) => adjustments[key]);
  const scored = SUBJECTS.map((subject) => scoreSubject(subject, answers, adjustments));
  const ordered = orderWithTieBreak(scored);

  const n = ordered.length;
  const topIds = new Set(ordered.slice(0, 3).map((entry) => entry.scored.subject.id));
  const lowIds = new Set(ordered.slice(n - 2).map((entry) => entry.scored.subject.id));

  const ranking: SubjectResult[] = ordered.map((entry, index) => {
    const { scored: item, tieBreak } = entry;
    const role: ReasonRole = topIds.has(item.subject.id) ? 'top' : lowIds.has(item.subject.id) ? 'low' : 'middle';
    const warningText = getShellWarning(
      item.responses.interest,
      item.responses.pressure,
    );

    return {
      subjectId: item.subject.id,
      name: item.subject.name,
      fullName: item.subject.fullName,
      mark: item.subject.mark,
      group: item.subject.group,
      originalOrder: item.subject.order,
      rank: index + 1,
      baseScore: item.baseScore,
      adjustment: item.adjustment,
      finalScore: item.finalScore,
      adjustmentDetails: item.adjustmentDetails,
      weightedMean: item.weightedMean,
      responses: item.responses,
      reason: buildReason(item.subject, item.responses, role),
      warning: warningText !== null,
      warningText,
      tieBreak,
    };
  });

  const top1 = ranking[0];
  const top2 = ranking[1];
  const confidenceGap = roundGapToTenths(top1.finalScore, top2.finalScore);
  // Dùng đúng confidenceGap đã làm tròn 1 chữ số cho cả fitLevel lẫn diễn giải để không lệch số.
  const fitLevel = classifyFitLevel(top1.finalScore, confidenceGap);
  const tieBreakUsed = ranking.some((entry) => entry.tieBreak.consulted);

  return {
    engineVersion: 'rule-v1',
    top1,
    top3: ranking.slice(0, 3),
    reconsider: [ranking[n - 2], ranking[n - 1]],
    ranking,
    confidenceGap,
    fitLevel,
    fitExplanation: buildFitExplanation(fitLevel, top1.finalScore, confidenceGap),
    gapNote: buildGapNote(ordered, confidenceGap),
    tieBreakUsed,
    tieBreakChangedTop: top1.tieBreak.changed,
    adjusted: activeAdjustments.length > 0,
    activeAdjustments,
    totalQuestions: TOTAL_QUESTIONS,
  };
}

/** Kiểm tra nhanh toàn bộ ngân hàng câu hỏi (dùng trong test và có thể gọi khi khởi động). */
export function assertQuestionBankIntegrity(): void {
  if (SUBJECTS.length !== 13) throw new Error(`Cần đúng 13 môn, hiện có ${SUBJECTS.length}.`);
  if (QUESTIONS.length !== 65) throw new Error(`Cần đúng 65 câu, hiện có ${QUESTIONS.length}.`);

  for (const subject of SUBJECTS) {
    const subjectQuestions = QUESTIONS.filter((question) => question.subjectId === subject.id);
    if (subjectQuestions.length !== 5) {
      throw new Error(`Môn ${subject.id} phải có đúng 5 câu, hiện có ${subjectQuestions.length}.`);
    }
    const totalWeight = subjectQuestions.reduce((sum, question) => sum + question.weight, 0);
    if (Math.abs(totalWeight - 1) > 1e-9) {
      throw new Error(`Tổng trọng số môn ${subject.id} phải bằng 1, hiện là ${totalWeight}.`);
    }
    for (const dimension of DIMENSIONS) {
      const question = subjectQuestions.find((item) => item.dimension === dimension.key);
      if (!question) throw new Error(`Môn ${subject.id} thiếu câu cho chiều ${dimension.key}.`);
      if (question.weight !== dimension.weight) {
        throw new Error(`Trọng số câu ${question.id} không khớp định nghĩa chiều.`);
      }
      if (!question.text.trim()) throw new Error(`Câu ${question.id} đang trống.`);
    }
  }

  const ids = new Set(QUESTIONS.map((question) => question.id));
  if (ids.size !== QUESTIONS.length) throw new Error('Có id câu hỏi bị trùng.');
  const texts = new Set(QUESTIONS.map((question) => question.text));
  if (texts.size !== QUESTIONS.length) throw new Error('Có nội dung câu hỏi bị trùng.');
  if (Object.keys(SUBJECT_BY_ID).length !== 13) throw new Error('Bảng tra môn không khớp.');
  if (Object.keys(DIMENSION_BY_KEY).length !== 5) throw new Error('Bảng tra chiều không khớp.');
}

export type { SubjectId, DimensionKey };
