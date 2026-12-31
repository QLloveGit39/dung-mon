import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  Calculator,
  Check,
  Copy,
  Download,
  Gauge,
  Info,
  Quote,
  RotateCcw,
  Save,
  Scale,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import {
  DIMENSIONS,
  GROUPS,
  GROUP_BY_ID,
  SUBJECT_BY_ID,
  type GroupId,
} from '../data/subjects';
import { QUIZ_MODE_LABELS, type QuizMode } from '../engine/quiz';
import {
  ADJUSTMENT_DEFS,
  WARNING_TEXT,
  type AdjustmentKey,
  type Adjustments,
  type FitLevel,
  type RecommendationResult,
  type SubjectResult,
} from '../engine/recommend';
import { Brand } from './Brand';
import { WarningBanner } from './WarningBanner';

interface ResultsScreenProps {
  result: RecommendationResult;
  mode: QuizMode;
  adjustments: Adjustments;
  onToggleAdjustment: (key: AdjustmentKey) => void;
  onResetAdjustments: () => void;
  onCopy: () => void;
  onExport: () => void;
  onRestart: () => void;
  onHome: () => void;
  onOpenGuide: () => void;
}

type GroupFilter = 'all' | GroupId;

const ADJUSTMENT_ICONS: Record<AdjustmentKey, LucideIcon> = {
  speed: Gauge,
  reasoning: Brain,
  languageMemory: BookOpen,
  avoidHeavyMath: Calculator,
};

const FIT_CLASS: Record<FitLevel, string> = {
  'Rất phù hợp': 'high',
  'Khá phù hợp': 'mid',
  'Cân nhắc': 'low',
};

function signed(value: number): string {
  const abs = Math.abs(value).toFixed(2);
  if (value > 0.004) return `+${abs}`;
  if (value < -0.004) return `−${abs}`;
  return '0.00';
}

function Top3Card({ entry, adjusted }: { entry: SubjectResult; adjusted: boolean }) {
  const subject = SUBJECT_BY_ID[entry.subjectId];
  const group = GROUP_BY_ID[entry.group];
  const showAdjustment = adjusted && Math.abs(entry.adjustment) >= 0.005;

  return (
    <article
      className={`top3-card${entry.rank === 1 ? ' is-first' : ''}`}
      aria-labelledby={`top3-title-${entry.subjectId}`}
    >
      <header className="top3-head">
        <div className="top3-rank" aria-label={`Hạng ${entry.rank}`}>
          <span>#</span>
          {entry.rank}
        </div>
        <span className={`subject-mark lg group-${entry.group}`} aria-hidden="true">
          {entry.mark}
        </span>
        <div className="top3-title">
          <p className="top3-kicker">
            {entry.rank === 1 ? 'Môn gợi ý số 1' : 'Lựa chọn thay thế'} · Nhóm {group.label}
          </p>
          <h3 id={`top3-title-${entry.subjectId}`}>{entry.fullName}</h3>
        </div>
        <div className="top3-score">
          <div className="top3-score-main">
            <strong>{entry.finalScore.toFixed(1)}</strong>
            <span>/100</span>
          </div>
          <small className={entry.adjustment > 0 ? 'pos' : entry.adjustment < 0 ? 'neg' : ''}>
            {showAdjustment ? `${signed(entry.adjustment)} từ điều chỉnh` : `Điểm gốc ${entry.baseScore.toFixed(1)}`}
          </small>
        </div>
      </header>

      <div className="top3-body">
        <div className="top3-left">
          <p className="top3-reason">{entry.reason}</p>

          {entry.warning && entry.warningText && <WarningBanner text={entry.warningText} compact />}

          {entry.tieBreak.note && (
            <p className="tie-line">
              <Scale size={14} aria-hidden="true" />
              <span>{entry.tieBreak.note}</span>
            </p>
          )}

          <div className="mini-dims" aria-label={`Câu trả lời 5 chiều cho môn ${entry.fullName}`}>
            {DIMENSIONS.map((dimension) => {
              const value = entry.responses[dimension.key];
              return (
                <div className="mini-dim" key={dimension.key}>
                  <span className="mini-dim-label">{dimension.shortLabel}</span>
                  <span className="mini-dim-value">
                    {value}
                    <small>/5</small>
                  </span>
                  <span className="mini-dim-track" aria-hidden="true">
                    <i style={{ width: `${value * 20}%` }} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <aside
          className="reality-box"
          aria-label={`Kiểm tra nhanh trước khi chốt môn ${entry.fullName}`}
        >
          <div className="reality-head">
            <span className="reality-icon" aria-hidden="true">
              <ShieldCheck size={17} strokeWidth={2.2} />
            </span>
            <strong>Kiểm tra nhanh trước khi chốt</strong>
          </div>

          <div className="reality-item reality-misconception">
            <span className="reality-label">
              <Quote size={13} aria-hidden="true" />
              Hiểu lầm thường gặp
            </span>
            <p>{subject.commonMisconception}</p>
          </div>

          <div className="reality-item reality-fact">
            <span className="reality-label">
              <BookOpen size={13} aria-hidden="true" />
              Đề thi thực tế
            </span>
            <p>{subject.examReality}</p>
          </div>
        </aside>
      </div>
    </article>
  );
}

export function ResultsScreen({
  result,
  mode,
  adjustments,
  onToggleAdjustment,
  onResetAdjustments,
  onCopy,
  onExport,
  onRestart,
  onHome,
  onOpenGuide,
}: ResultsScreenProps) {
  const [activeGroup, setActiveGroup] = useState<GroupFilter>('all');

  const top1 = result.top1;
  const top1Group = GROUP_BY_ID[top1.group];
  const activeCount = result.activeAdjustments.length;
  const chartRows =
    activeGroup === 'all'
      ? result.ranking
      : result.ranking.filter((entry) => entry.group === activeGroup);

  return (
    <div className="results-page">
      <header className="site-header results-header">
        <Brand onClick={onHome} />
        <div className="result-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenGuide}>
            <BookOpen size={16} aria-hidden="true" />
            Cách dùng
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCopy}>
            <Copy size={16} aria-hidden="true" />
            <span className="btn-wide">Sao chép tóm tắt</span>
            <span className="btn-short">Sao chép</span>
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onExport}>
            <Download size={16} aria-hidden="true" />
            Xuất JSON
          </button>
          <button
            type="button"
            className="btn btn-restart result-restart-top"
            onClick={onRestart}
            title="Xóa bài đã lưu và làm test mới"
          >
            <RotateCcw size={17} strokeWidth={2.3} aria-hidden="true" />
            Làm lại
          </button>
        </div>
      </header>

      <main className="results-main">
        <div className="results-intro">
          <div>
            <p className="eyebrow">
              Kết quả · 65/65 câu · Chế độ {QUIZ_MODE_LABELS[mode]}
            </p>
            <h1>Hồ sơ môn thi của bạn.</h1>
            <p className="results-saved-note">
              <Save size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>
                Đã lưu trên máy này — về trang chủ vẫn còn, chỉ <strong>“Làm lại”</strong> mới xóa.
              </span>
            </p>
          </div>
          <p className="results-intro-note">
            Chấm tức thì bằng rule engine ngay trên trình duyệt. Bật “Điều chỉnh nhanh” nếu bạn muốn thêm
            ưu tiên — mọi thứ tính lại ngay, câu trả lời giữ nguyên.
          </p>
        </div>

        <section className="result-hero" aria-label="Môn gợi ý số 1 và điều chỉnh nhanh">
          <article className="top1-card">
            <div className="top1-orbit top1-orbit-a" aria-hidden="true" />
            <div className="top1-orbit top1-orbit-b" aria-hidden="true" />
            <span
              className={`top1-watermark${top1.mark.length > 3 ? ' is-long' : ''}`}
              aria-hidden="true"
            >
              {top1.mark}
            </span>

            <div className="top1-pills">
              <span className="pill-light">Môn gợi ý số 1</span>
              {top1.tieBreak.consulted && (
                <span className="pill-outline">
                  {top1.tieBreak.changed ? 'Thắng tie-breaker' : 'Giữ Top 1 nhờ tie-breaker'}
                </span>
              )}
            </div>

            <div className="top1-head">
              <div className="top1-identity">
                <span className={`subject-mark xl group-${top1.group}`} aria-hidden="true">
                  {top1.mark}
                </span>
                <div>
                  <h2 id="top1-title">{top1.fullName}</h2>
                  <p>Nhóm {top1Group.label}</p>
                </div>
              </div>
              <div className="top1-score" aria-label={`${top1.finalScore.toFixed(1)} trên 100 điểm`}>
                <span>{top1.finalScore.toFixed(1)}</span>
                <small>/100</small>
              </div>
            </div>

            <div className="top1-fit-row">
              <span className={`fit-badge fit-${FIT_CLASS[result.fitLevel]}`}>{result.fitLevel}</span>
              <span className="top1-gap">
                Cách Top 2 <strong>{result.confidenceGap.toFixed(1)} điểm</strong>
              </span>
              {result.adjusted && (
                <span className="top1-adjusted">
                  {activeCount} điều chỉnh · {signed(top1.adjustment)} điểm
                </span>
              )}
            </div>

            <p className="top1-explain">{result.fitExplanation}</p>
            <p className="top1-gap-note">{result.gapNote}</p>

            {top1.warning && top1.warningText && (
              <WarningBanner tone="dark" text={top1.warningText} />
            )}

            <div className="hero-dims" aria-label="Câu trả lời 5 chiều của môn gợi ý số 1">
              {DIMENSIONS.map((dimension) => {
                const value = top1.responses[dimension.key];
                return (
                  <div className="hero-dim" key={dimension.key}>
                    <div className="hero-dim-head">
                      <span>{dimension.shortLabel}</span>
                      <strong>{value}/5</strong>
                    </div>
                    <div className="hero-dim-track" aria-hidden="true">
                      <span style={{ width: `${value * 20}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {top1.tieBreak.note && (
              <p className="top1-tie">
                <Scale size={14} aria-hidden="true" />
                <span>{top1.tieBreak.note}</span>
              </p>
            )}
          </article>

          <aside className="adjust-card" aria-labelledby="adjust-title">
            <div className="adjust-head">
              <div>
                <p className="eyebrow">Tùy chọn, không bắt buộc</p>
                <h2 id="adjust-title">Điều chỉnh nhanh</h2>
              </div>
              {activeCount > 0 && (
                <button type="button" className="text-btn" onClick={onResetAdjustments}>
                  Đặt lại
                </button>
              )}
            </div>
            <p className="adjust-lead">
              Thêm lá phiếu ưu tiên của bạn. Điểm, thứ hạng và tie-breaker được tính lại ngay; câu trả lời
              không đổi.
            </p>

            <div className="adjust-list">
              {ADJUSTMENT_DEFS.map((definition) => {
                const active = adjustments[definition.key];
                const Icon = ADJUSTMENT_ICONS[definition.key];
                return (
                  <button
                    key={definition.key}
                    type="button"
                    className={`adjust-item${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => onToggleAdjustment(definition.key)}
                  >
                    <span className="adjust-icon" aria-hidden="true">
                      <Icon size={18} strokeWidth={2.1} />
                    </span>
                    <span className="adjust-copy">
                      <strong>{definition.label}</strong>
                      <small>{definition.description}</small>
                    </span>
                    <span className="adjust-check" aria-hidden="true">
                      {active && <Check size={14} strokeWidth={3.2} />}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="adjust-foot">
              Điểm cộng/trừ theo hồ sơ tĩnh của từng môn, tối đa khoảng ±5,3 điểm. Không AI, không học
              máy — chỉ là số học minh bạch.
            </p>
          </aside>
        </section>

        <section className="section top3-section" aria-labelledby="top3-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Đừng chốt vội</p>
              <h2 id="top3-heading">Top 3 lựa chọn</h2>
            </div>
            <p>
              Mỗi thẻ luôn kèm <strong>“Kiểm tra nhanh trước khi chốt”</strong>: hiểu lầm phổ biến và bản
              chất thật của đề thi HSG môn đó.
            </p>
          </div>

          <div className="top3-list">
            {result.top3.map((entry) => (
              <Top3Card key={entry.subjectId} entry={entry} adjusted={result.adjusted} />
            ))}
          </div>
        </section>

        <section className="section chart-section" aria-labelledby="chart-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Toàn cảnh 13 môn</p>
              <h2 id="chart-heading">Điểm xếp từ cao xuống thấp</h2>
            </div>
            <p>
              Thanh càng dài, mức khớp càng cao. Lọc theo nhóm để nhìn rõ thế mạnh của từng khối; thứ hạng
              vẫn giữ nguyên toàn cục.
            </p>
          </div>

          <div className="chart-card">
            <div className="chart-toolbar">
              <div className="chart-filters" role="group" aria-label="Lọc biểu đồ theo nhóm môn">
                <button
                  type="button"
                  className={activeGroup === 'all' ? 'is-active' : ''}
                  aria-pressed={activeGroup === 'all'}
                  onClick={() => setActiveGroup('all')}
                >
                  Tất cả
                  <span>13</span>
                </button>
                {GROUPS.map((group) => {
                  const count = result.ranking.filter((entry) => entry.group === group.id).length;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      className={activeGroup === group.id ? 'is-active' : ''}
                      aria-pressed={activeGroup === group.id}
                      onClick={() => setActiveGroup(group.id)}
                    >
                      <i className={`group-dot group-${group.id}`} aria-hidden="true" />
                      {group.label}
                      <span>{count}</span>
                    </button>
                  );
                })}
              </div>

              <span className="chart-status">
                {result.adjusted
                  ? `Đang bật ${activeCount} điều chỉnh`
                  : 'Đang dùng điểm gốc chưa điều chỉnh'}
              </span>
            </div>

            <div className="chart-legend" aria-hidden="true">
              <span>
                <i className="legend-swatch legend-top" /> Top 3
              </span>
              <span>Màu thanh = nhóm môn</span>
              <span>{chartRows.length} môn đang hiển thị</span>
            </div>

            <div className="chart-list" role="list" aria-label="Bảng điểm 13 môn">
              {chartRows.map((entry, index) => {
                const score = entry.finalScore;
                return (
                  <div
                    className={`chart-row${entry.rank <= 3 ? ' is-top3' : ''}`}
                    key={entry.subjectId}
                    role="listitem"
                    aria-label={`Hạng ${entry.rank}: ${entry.fullName}, ${score.toFixed(2)} trên 100${
                      entry.warning ? '. Có cảnh báo thực tế.' : ''
                    }`}
                    title={
                      result.adjusted
                        ? `Điểm gốc ${entry.baseScore.toFixed(2)} · điều chỉnh ${signed(entry.adjustment)}`
                        : undefined
                    }
                  >
                    <span className="chart-rank">{String(entry.rank).padStart(2, '0')}</span>
                    <span className={`subject-mark sm group-${entry.group}`} aria-hidden="true">
                      {entry.mark}
                    </span>
                    <div className="chart-name">
                      <strong>{entry.fullName}</strong>
                      {entry.warning && (
                        <span className="chart-warn" title={WARNING_TEXT}>
                          <AlertTriangle size={12} aria-hidden="true" />
                          Cảnh báo
                        </span>
                      )}
                    </div>
                    <div className="chart-bar-track" aria-hidden="true">
                      <div
                        className={`chart-bar group-${entry.group}`}
                        style={{
                          width: `${Math.max(score, 1.8)}%`,
                          animationDelay: `${Math.min(index, 13) * 35}ms`,
                        }}
                      />
                    </div>
                    <div className="chart-score">
                      <strong>{score.toFixed(1)}</strong>
                      {result.adjusted && (
                        <small className={entry.adjustment > 0 ? 'pos' : entry.adjustment < 0 ? 'neg' : ''}>
                          {signed(entry.adjustment)}
                        </small>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section reconsider-section" aria-labelledby="reconsider-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Nói thẳng để tránh chọn nhầm</p>
              <h2 id="reconsider-heading">2 môn nên cân nhắc lại</h2>
            </div>
            <p>
              Hai môn xếp cuối theo điểm đã điều chỉnh và tie-breaker. Không phải “môn dở” — chỉ là chưa
              khớp nhất với hồ sơ hiện tại của bạn.
            </p>
          </div>

          <div className="reconsider-grid">
            {result.reconsider.map((entry) => {
              return (
                <article className="reconsider-card" key={entry.subjectId}>
                  <div className="reconsider-top">
                    <span className="reconsider-rank">#{entry.rank}</span>
                    <span className={`subject-mark md group-${entry.group}`} aria-hidden="true">
                      {entry.mark}
                    </span>
                    <h3>{entry.fullName}</h3>
                    <span className="reconsider-score">
                      {entry.finalScore.toFixed(1)}
                      <small>/100</small>
                    </span>
                  </div>
                  <p className="reconsider-reason">{entry.reason}</p>
                  {entry.tieBreak.note && (
                    <p className="tie-line">
                      <Scale size={14} aria-hidden="true" />
                      <span>{entry.tieBreak.note}</span>
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="result-cta" aria-label="Lưu và làm lại">
          <div>
            <p className="eyebrow">Đã lưu trên máy bạn</p>
            <h2>Đọc kỹ Top 3, rồi tự quyết định.</h2>
            <p>
              Kết quả này chỉ là la bàn — hãy thử một đề HSG thật, hỏi giáo viên bộ môn và học thử vài tuần
              trước khi chốt. Bài làm đã tự lưu trên trình duyệt: quay lại, chụp màn hình hay chia sẻ bất cứ
              lúc nào. Muốn làm test khác, bấm <strong>“Làm lại bài mới”</strong>.
            </p>
          </div>
          <div className="result-cta-actions">
            <button type="button" className="btn btn-outline" onClick={onCopy}>
              <Copy size={17} aria-hidden="true" />
              Sao chép tóm tắt
            </button>
            <button type="button" className="btn btn-outline" onClick={onExport}>
              <Download size={17} aria-hidden="true" />
              Xuất JSON
            </button>
            <button
              type="button"
              className="btn btn-restart btn-lg result-cta-restart"
              onClick={onRestart}
              title="Xóa bài đã lưu và làm test mới từ câu 1"
            >
              <RotateCcw size={19} strokeWidth={2.3} aria-hidden="true" />
              Làm lại bài mới
            </button>
          </div>
          <p className="result-cta-note">
            <BookOpen size={14} aria-hidden="true" />
            <button type="button" className="text-btn text-btn-light" onClick={onOpenGuide}>
              Xem Cách dùng
            </button>
            để biết điều gì được giữ lại và khi nào dữ liệu bị xóa.
          </p>
        </section>
      </main>

      <footer className="site-footer results-footer">
        <div className="footer-brand">
          <Brand />
          <p>Chọn môn bằng dữ liệu, không bằng cảm giác.</p>
        </div>
        <div className="footer-meta">
          <span>
            <Info size={13} aria-hidden="true" /> Kết quả chỉ mang tính tham khảo, không thay thế tư vấn
            của giáo viên.
          </span>
          <span>Không backend · Không AI/LLM · Dữ liệu ở lại trình duyệt.</span>
        </div>
      </footer>
    </div>
  );
}

export { WARNING_TEXT };
