import { describe, expect, it } from 'vitest';
import { SUBJECT_BY_ID } from '../data/subjects';
import {
  buildExportFileName,
  buildExportPayload,
  buildSummaryText,
  serializeSubject,
} from './format';
import { buildPresetAnswers } from './presets';
import { WARNING_TEXT, recommend } from './recommend';

const fixedDate = new Date('2026-12-30T08:15:00.000Z');

describe('xuất kết quả', () => {
  it('tóm tắt có đủ Top 1, Top 3, cảnh báo thực tế, 2 môn cân nhắc và disclaimer', () => {
    const answers = buildPresetAnswers('surface');
    const result = recommend(answers);
    const text = buildSummaryText(result, { mode: 'mixed', now: fixedDate });

    expect(text).toContain('MÔN GỢI Ý SỐ 1: Tin học');
    expect(text).toContain('TOP 3 LỰA CHỌN');
    expect(text).toContain('2 MÔN NÊN CÂN NHẮC LẠI');
    expect(text).toContain(WARNING_TEXT);
    expect(text).toContain(SUBJECT_BY_ID.informatics.commonMisconception);
    expect(text).toContain(SUBJECT_BY_ID.informatics.examReality);
    for (const entry of result.top3) {
      expect(text).toContain(SUBJECT_BY_ID[entry.subjectId].commonMisconception);
      expect(text).toContain(SUBJECT_BY_ID[entry.subjectId].examReality);
    }
    expect(text).toContain('Chế độ làm bài: Trộn đều');
    expect(text).toContain('Điều chỉnh nhanh: Không dùng');
    expect(text).toContain('không thay thế trải nghiệm học thử');
  });

  it('payload JSON đầy đủ, đúng 13 môn, có điều chỉnh và 65 câu trả lời', () => {
    const answers = buildPresetAnswers('language');
    const result = recommend(answers, { reasoning: true });
    const payload = buildExportPayload(result, {
      answers,
      mode: 'grouped',
      now: fixedDate,
      shuffleSeed: 99,
    });

    expect(payload.app).toBe('dung-mon');
    expect(payload.engine).toBe('rule-v1');
    expect(payload.exportedAt).toBe(fixedDate.toISOString());
    expect(payload.mode).toBe('grouped');
    expect(payload.shuffleSeed).toBe(99);
    expect(payload.totalQuestions).toBe(65);
    expect(payload.answeredQuestions).toBe(65);
    expect(payload.adjustments.active).toEqual(['reasoning']);
    expect(payload.adjustments.activeLabels).toEqual(['Thiên về suy luận/cơ chế']);
    expect(payload.top3).toHaveLength(3);
    expect(payload.reconsider).toHaveLength(2);
    expect(payload.ranking).toHaveLength(13);
    expect(payload.answers).toEqual(answers);
    expect(payload.top1.subjectId).toBe(result.top1.subjectId);
    expect(payload.top1.commonMisconception).toBe(SUBJECT_BY_ID[payload.top1.subjectId].commonMisconception);
    expect(payload.top1.examReality).toBe(SUBJECT_BY_ID[payload.top1.subjectId].examReality);
    expect(payload.confidenceGap).toBe(result.confidenceGap);
    expect(payload.fitLevel).toBe(result.fitLevel);
    expect(payload.tieBreak.used).toBe(result.tieBreakUsed);
    expect(payload.tieBreak.note).toBe(result.top1.tieBreak.note);
    expect(payload.tieBreak.priority[0]).toContain('finalScore');
    expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
  });

  it('tóm tắt dùng đúng 1 chữ số thập phân cho khoảng cách Top 1 – Top 2', () => {
    const answers = buildPresetAnswers('natural');
    const result = recommend(answers);
    const text = buildSummaryText(result, { mode: 'grouped', now: fixedDate });
    expect(text).toContain(`(Top 1 cách Top 2 ${result.confidenceGap.toFixed(1)} điểm)`);
    expect(text).toContain('Mức phù hợp: Rất phù hợp (Top 1 cách Top 2 5.0 điểm)');
  });

  it('serializeSubject và tên file hoạt động đúng', () => {
    const result = recommend(buildPresetAnswers('natural'));
    const serialized = serializeSubject(result.top1);
    expect(serialized.commonMisconception).toBe(SUBJECT_BY_ID[result.top1.subjectId].commonMisconception);
    expect(serialized.examReality).toBe(SUBJECT_BY_ID[result.top1.subjectId].examReality);
    expect(serialized.finalScore).toBe(result.top1.finalScore);
    expect(buildExportFileName(fixedDate)).toBe('dung-mon-ket-qua-20261230.json');
  });
});
