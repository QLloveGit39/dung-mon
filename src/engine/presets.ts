/**
 * Dữ liệu mẫu để thử thuật toán:
 * - 4 hồ sơ preset cố định (kết quả deterministic)
 * - 1 hàm điền ngẫu nhiên có seed (cũng deterministic theo seed)
 */

import {
  DIMENSIONS,
  QUESTIONS,
  SUBJECTS,
  questionId,
  type SubjectId,
} from '../data/subjects';
import type { AnswerValue, Answers } from './recommend';
import { mulberry32 } from './quiz';

export type DemoPresetId = 'natural' | 'language' | 'tech' | 'surface';

type FiveAnswers = [number, number, number, number, number];

export interface DemoPreset {
  id: DemoPresetId;
  label: string;
  description: string;
}

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: 'natural',
    label: 'Khối tự nhiên',
    description: 'Thích Toán, Lý, Hóa, Tin; chịu cày đề nhưng không quá hợp Văn.',
  },
  {
    id: 'language',
    label: 'Ngôn ngữ – xã hội',
    description: 'Mạnh Văn, Anh, Sử, Địa; thích đọc viết và ghi nhớ có hệ thống.',
  },
  {
    id: 'tech',
    label: 'Công nghệ – tư duy',
    description: 'Mê thuật toán, Toán, Lý; chịu được bài khó và áp lực tính toán.',
  },
  {
    id: 'surface',
    label: 'Thích phần vỏ, ngại cày',
    description: 'Hứng thú cao với công nghệ, tiếng Anh nhưng ngại cường độ luyện đề.',
  },
] as const;

const BASE_VECTOR: FiveAnswers = [2, 2, 2, 2, 2];

const PRESET_VECTORS: Record<DemoPresetId, Partial<Record<SubjectId, FiveAnswers>>> = {
  natural: {
    math: [5, 5, 4, 5, 4],
    physics: [5, 4, 5, 4, 3],
    chemistry: [4, 4, 4, 4, 3],
    biology: [3, 4, 3, 4, 3],
    literature: [2, 2, 2, 3, 2],
    english: [3, 3, 3, 3, 3],
    geography: [3, 3, 2, 3, 3],
    history: [2, 2, 2, 3, 2],
    informatics: [5, 5, 5, 5, 4],
    civics: [3, 2, 3, 3, 3],
  },
  language: {
    math: [2, 2, 2, 2, 2],
    physics: [2, 2, 2, 2, 2],
    chemistry: [2, 2, 2, 2, 2],
    biology: [3, 3, 3, 3, 3],
    literature: [5, 5, 4, 5, 4],
    english: [5, 5, 4, 5, 5],
    chinese: [4, 4, 3, 4, 3],
    french: [3, 3, 3, 4, 3],
    japanese: [4, 4, 3, 4, 3],
    geography: [4, 4, 4, 4, 3],
    history: [5, 4, 4, 4, 4],
    informatics: [2, 2, 2, 2, 2],
    civics: [4, 4, 3, 4, 3],
  },
  tech: {
    math: [5, 5, 4, 4, 4],
    physics: [4, 5, 4, 4, 3],
    chemistry: [3, 4, 3, 3, 3],
    biology: [3, 3, 3, 3, 3],
    literature: [2, 3, 2, 3, 2],
    english: [4, 3, 3, 4, 4],
    chinese: [2, 2, 2, 2, 2],
    french: [2, 2, 2, 2, 2],
    japanese: [3, 2, 2, 3, 2],
    geography: [3, 3, 3, 3, 3],
    history: [2, 2, 2, 2, 2],
    informatics: [5, 5, 5, 5, 5],
    civics: [3, 3, 3, 3, 3],
  },
  surface: {
    math: [4, 3, 2, 3, 2],
    physics: [4, 3, 2, 3, 2],
    chemistry: [3, 3, 2, 3, 2],
    biology: [4, 3, 2, 3, 2],
    literature: [4, 2, 2, 3, 2],
    english: [5, 3, 2, 3, 3],
    chinese: [5, 2, 2, 3, 2],
    french: [4, 2, 2, 2, 2],
    japanese: [5, 2, 1, 3, 2],
    geography: [4, 3, 2, 3, 2],
    history: [4, 3, 2, 3, 2],
    informatics: [5, 4, 2, 4, 3],
    civics: [4, 3, 2, 3, 2],
  },
};

function toAnswerValue(value: number, context: string): AnswerValue {
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error(`Giá trị preset không hợp lệ tại ${context}: ${value}`);
  }
  return value as AnswerValue;
}

/** Trả về bộ 65 câu trả lời đầy đủ cho một hồ sơ mẫu. */
export function buildPresetAnswers(presetId: DemoPresetId): Answers {
  const overrides = PRESET_VECTORS[presetId];
  const answers: Answers = {};

  for (const subject of SUBJECTS) {
    const vector = overrides[subject.id] ?? BASE_VECTOR;
    DIMENSIONS.forEach((dimension, index) => {
      answers[questionId(subject.id, dimension.key)] = toAnswerValue(
        vector[index],
        `${presetId}/${subject.id}/${dimension.key}`,
      );
    });
  }

  return answers;
}

/** Điền ngẫu nhiên đủ 65 câu, mỗi câu 1–5; cùng seed ⇒ cùng kết quả. */
export function randomAnswers(seed: number): Answers {
  const rng = mulberry32(seed);
  const answers: Answers = {};
  for (const question of QUESTIONS) {
    answers[question.id] = (Math.floor(rng() * 5) + 1) as AnswerValue;
  }
  return answers;
}
