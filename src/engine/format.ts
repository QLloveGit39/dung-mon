/**
 * Sinh tóm tắt văn bản và payload JSON từ kết quả engine.
 * Hoàn toàn thuần túy (trừ thời điểm xuất mặc định), không gọi mạng.
 */

import { DIMENSION_BY_KEY, SUBJECT_BY_ID, type DimensionKey } from '../data/subjects';
import {
  ADJUSTMENT_DEFS,
  type AdjustmentKey,
  type Answers,
  type RecommendationResult,
  type SubjectResult,
} from './recommend';
import { QUIZ_MODE_LABELS, type QuizMode } from './quiz';

export interface FormatOptions {
  mode?: QuizMode;
  now?: Date;
}

export interface ExportOptions extends FormatOptions {
  answers: Answers;
  shuffleSeed?: number;
}

export interface SerializedSubject extends SubjectResult {
  commonMisconception: string;
  examReality: string;
}

function adjustmentLabel(key: AdjustmentKey): string {
  return ADJUSTMENT_DEFS.find((definition) => definition.key === key)?.label ?? key;
}

function formatScore(score: number): string {
  return score.toFixed(2);
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function serializeSubject(entry: SubjectResult): SerializedSubject {
  const subject = SUBJECT_BY_ID[entry.subjectId];
  return {
    ...entry,
    commonMisconception: subject.commonMisconception,
    examReality: subject.examReality,
  };
}

/** Payload JSON đầy đủ, ổn định cấu trúc, dùng cho nút "Xuất JSON". */
export function buildExportPayload(result: RecommendationResult, options: ExportOptions) {
  const now = options.now ?? new Date();
  return {
    app: 'dung-mon',
    version: '1.0.0',
    engine: result.engineVersion,
    exportedAt: now.toISOString(),
    mode: options.mode ?? 'grouped',
    modeLabel: QUIZ_MODE_LABELS[options.mode ?? 'grouped'],
    ...(options.shuffleSeed !== undefined ? { shuffleSeed: options.shuffleSeed } : {}),
    totalQuestions: result.totalQuestions,
    answeredQuestions: Object.keys(options.answers).length,
    adjustments: {
      active: result.activeAdjustments,
      activeLabels: result.activeAdjustments.map(adjustmentLabel),
    },
    confidenceGap: result.confidenceGap,
    fitLevel: result.fitLevel,
    fitExplanation: result.fitExplanation,
    gapNote: result.gapNote,
    tieBreak: {
      threshold: 3,
      priority: [
        'finalScore ↓ (môn điểm cao hơn luôn xếp trên)',
        'khi hòa finalScore: pressure (áp lực/cày đề) ↓',
        'khi hòa áp lực: confidence (tự tin thực tế) ↓',
        'khi hòa cả hai: subject order ↑',
      ],
      used: result.tieBreakUsed,
      changedTop1: result.tieBreakChangedTop,
      note: result.top1.tieBreak.note,
    },
    warningRule: 'Hứng thú ≥ 4 và áp lực/cày đề ≤ 2',
    top1: serializeSubject(result.top1),
    top3: result.top3.map(serializeSubject),
    reconsider: result.reconsider.map(serializeSubject),
    ranking: result.ranking.map((entry) => ({
      rank: entry.rank,
      subjectId: entry.subjectId,
      fullName: entry.fullName,
      group: entry.group,
      baseScore: entry.baseScore,
      adjustment: entry.adjustment,
      finalScore: entry.finalScore,
      warning: entry.warning,
      tieBreakConsulted: entry.tieBreak.consulted,
      tieBreakChanged: entry.tieBreak.changed,
    })),
    answers: options.answers,
  };
}

/** Tóm tắt văn bản ngắn gọn để sao chép / gửi bạn bè / lưu lại. */
export function buildSummaryText(result: RecommendationResult, options: FormatOptions = {}): string {
  const now = options.now ?? new Date();
  const top1 = result.top1;
  const subject = SUBJECT_BY_ID[top1.subjectId];
  const activeLabels =
    result.activeAdjustments.length > 0
      ? result.activeAdjustments.map(adjustmentLabel).join(', ')
      : 'Không dùng';

  const lines: string[] = [];
  lines.push('ĐÚNG MÔN — TÓM TẮT KẾT QUẢ CHỌN MÔN THI HSG');
  lines.push(`Thời điểm: ${formatDate(now)}`);
  if (options.mode) lines.push(`Chế độ làm bài: ${QUIZ_MODE_LABELS[options.mode]}`);
  lines.push(`Điều chỉnh nhanh: ${activeLabels}`);
  lines.push('');
  lines.push(`MÔN GỢI Ý SỐ 1: ${top1.fullName} — ${formatScore(top1.finalScore)}/100`);
  lines.push(`Mức phù hợp: ${result.fitLevel} (Top 1 cách Top 2 ${result.confidenceGap.toFixed(1)} điểm)`);
  lines.push(`Lý do: ${top1.reason}`);
  lines.push(`Đọc thêm: ${result.fitExplanation}`);
  if (top1.tieBreak.consulted) lines.push(`Tie-breaker: ${top1.tieBreak.note}`);
  lines.push(`Kiểm tra nhanh — Hiểu lầm thường gặp: ${subject.commonMisconception}`);
  lines.push(`Kiểm tra nhanh — Đề thi thực tế: ${subject.examReality}`);
  if (top1.warning) lines.push(`CẢNH BÁO: ${top1.warningText}`);

  lines.push('');
  lines.push('TOP 3 LỰA CHỌN');
  for (const entry of result.top3) {
    const info = SUBJECT_BY_ID[entry.subjectId];
    lines.push(
      `${entry.rank}. ${entry.fullName} — ${formatScore(entry.finalScore)}/100 (gốc ${formatScore(entry.baseScore)}, điều chỉnh ${entry.adjustment >= 0 ? '+' : ''}${formatScore(entry.adjustment)})`,
    );
    lines.push(`   Lý do: ${entry.reason}`);
    lines.push(`   Hiểu lầm thường gặp: ${info.commonMisconception}`);
    lines.push(`   Đề thi thực tế: ${info.examReality}`);
    if (entry.tieBreak.consulted) lines.push(`   Tie-breaker: ${entry.tieBreak.note}`);
    if (entry.warning) lines.push(`   CẢNH BÁO: ${entry.warningText}`);
  }

  lines.push('');
  lines.push('2 MÔN NÊN CÂN NHẮC LẠI');
  for (const entry of result.reconsider) {
    lines.push(`${entry.rank}. ${entry.fullName} — ${formatScore(entry.finalScore)}/100`);
    lines.push(`   Lý do: ${entry.reason}`);
  }

  lines.push('');
  lines.push(`Thang điểm: ${Object.values(DIMENSION_BY_KEY)
    .map((dimension) => `${dimension.shortLabel} ${Math.round(dimension.weight * 100)}%`)
    .join(' · ')}.`);
  lines.push('Lưu ý: Kết quả chỉ mang tính tham khảo, không thay thế trải nghiệm học thử và tư vấn của giáo viên.');
  lines.push('Đúng Môn chạy hoàn toàn trên trình duyệt, không dùng AI/LLM.');

  return lines.join('\n');
}

/** Tên file JSON an toàn, theo ngày xuất. */
export function buildExportFileName(now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `dung-mon-ket-qua-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}.json`;
}

/** Tiện ích nhỏ cho UI: nhãn chiều đánh giá. */
export function dimensionShortLabel(key: DimensionKey): string {
  return DIMENSION_BY_KEY[key].shortLabel;
}
