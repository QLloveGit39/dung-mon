import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Layers3,
  RotateCcw,
  Scale,
  ShieldCheck,
  Shuffle,
} from 'lucide-react';
import { DIMENSIONS, GROUPS, SUBJECTS } from '../data/subjects';
import { DEMO_PRESETS, type DemoPresetId } from '../engine/presets';
import { Brand } from './Brand';

interface HomeScreenProps {
  answeredCount: number;
  isComplete: boolean;
  hasProgress: boolean;
  onStart: () => void;
  onQuickRandom: () => void;
  onPreset: (presetId: DemoPresetId) => void;
  onRestart: () => void;
  onOpenGuide: () => void;
}

export function HomeScreen({
  answeredCount,
  isComplete,
  hasProgress,
  onStart,
  onQuickRandom,
  onPreset,
  onRestart,
  onOpenGuide,
}: HomeScreenProps) {
  const primaryLabel = isComplete
    ? 'Xem kết quả đã lưu'
    : hasProgress
      ? 'Tiếp tục làm bài'
      : 'Bắt đầu làm bài';
  const navCtaLabel = isComplete ? 'Xem kết quả' : hasProgress ? 'Tiếp tục' : 'Làm bài';

  return (
    <div className="home-page">
      <header className="site-header home-header">
        <Brand />
        <nav className="home-nav" aria-label="Điều hướng chính">
          <a href="#cach-tinh-diem">Cách tính điểm</a>
          <a href="#thu-mau">Xem thử</a>
          <button type="button" className="nav-link" onClick={onOpenGuide}>
            Cách dùng
          </button>
          <button type="button" className="nav-cta" onClick={onStart}>
            {navCtaLabel}
            <ArrowUpRight size={15} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </nav>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              La bàn chọn môn thi HSG
            </p>
            <h1 id="hero-title">
              Chọn môn thi <span className="hl">bằng dữ liệu,</span>
              <br />
              không bằng cảm giác.
            </h1>
            <p className="hero-lead">
              65 câu hỏi ngắn cho 13 môn. Trả lời 3–5 phút, nhận ngay môn hợp nhất, Top 3 lựa chọn và
              những góc nhìn thực tế về đề thi — tất cả chạy trên máy bạn.
            </p>

            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={onStart}>
                {primaryLabel}
                <ArrowRight size={19} strokeWidth={2.3} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-outline btn-lg"
                onClick={onQuickRandom}
                title="Điền ngẫu nhiên 65 câu để test thuật toán"
              >
                <Shuffle size={17} strokeWidth={2.2} aria-hidden="true" />
                Điền thử nhanh
              </button>
            </div>

            {hasProgress && (
              <div className={`saved-banner${isComplete ? ' is-complete' : ''}`} role="status">
                <span className="saved-banner-icon" aria-hidden="true">
                  <CheckCircle2 size={19} strokeWidth={2.2} />
                </span>
                <div className="saved-banner-copy">
                  <strong>
                    {isComplete
                      ? 'Bài làm & kết quả đã được lưu trên máy này.'
                      : `Đã lưu ${answeredCount}/65 câu trả lời.`}
                  </strong>
                  <span>
                    {isComplete
                      ? 'Quay lại lúc nào cũng xem được, không cần làm lại — chỉ “Làm lại” mới xóa.'
                      : 'Về trang chủ vẫn không mất; bấm “Tiếp tục làm bài” để làm tiếp đúng chỗ cũ.'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-restart btn-sm"
                  onClick={onRestart}
                  title="Xóa bài cũ và bắt đầu test mới"
                >
                  <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
                  Làm lại
                </button>
              </div>
            )}

            <ul className="hero-trust" aria-label="Thông tin nhanh">
              <li>
                <Clock3 size={15} aria-hidden="true" /> 3–5 phút
              </li>
              <li>
                <Layers3 size={15} aria-hidden="true" /> 13 môn · 65 câu
              </li>
              <li>
                <ShieldCheck size={15} aria-hidden="true" /> Không AI · không gửi dữ liệu
              </li>
            </ul>
          </div>

          <div className="hero-art" aria-label="Bản đồ 13 môn học">
            <div className="hero-poster">
              <div className="poster-top">
                <span>Phiếu khảo sát</span>
                <span>HSG · 2026</span>
              </div>
              <div className="poster-number">
                13<span>môn</span>
              </div>
              <p className="poster-sub">Mỗi môn 5 câu · thang đồng ý 1–5</p>

              <div className="poster-groups">
                {GROUPS.map((group) => (
                  <div className="poster-group" key={group.id}>
                    <span className={`group-dot group-${group.id}`} aria-hidden="true" />
                    <span className="poster-group-label">{group.label}</span>
                    <span className="poster-group-subjects">
                      {SUBJECTS.filter((subject) => subject.group === group.id)
                        .map((subject) => subject.name)
                        .join(' · ')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="poster-footer">
                <span>5 chiều đánh giá</span>
                <span>1 kết quả minh bạch</span>
              </div>

              <div className="hero-stamp" aria-hidden="true">
                <strong>3–5</strong>
                <span>phút là xong</span>
              </div>

              <div className="hero-note" aria-hidden="true">
                <span>“Đừng chọn vì môn trông oai.”</span>
                <small>Kiểm tra nhanh trước khi chốt ↓</small>
              </div>
            </div>
          </div>
        </section>

        <div className="method-band">
          <section className="method-section" id="cach-tinh-diem" aria-labelledby="method-title">
            <div className="method-copy">
            <p className="eyebrow">Minh bạch từ câu hỏi đến kết quả</p>
            <h2 id="method-title">
              Điểm không đến
              <br />
              từ cảm giác.
            </h2>
            <p className="section-lead">
              Mỗi môn có 5 câu, mỗi câu đo một chiều. Điểm thô được chuẩn hóa về thang 0–100 rồi mới
              xếp hạng. Không có mô hình ngôn ngữ nào can thiệp hay “đoán” thay bạn.
            </p>

            <div className="method-facts">
              <div className="method-fact">
                <span className="fact-index">01</span>
                <p>
                  <strong>Chấm theo trọng số cố định.</strong> Hứng thú và tư duy đặc thù nặng hơn; áp
                  lực, cách học và tự tin bổ sung góc nhìn.
                </p>
              </div>
              <div className="method-fact">
                <span className="fact-index">02</span>
                <p>
                  <strong>Hòa điểm mới dùng tie-breaker.</strong> Điểm cao hơn luôn xếp trên; nếu hai môn
                  bằng finalScore, ưu tiên áp lực/cày đề, rồi tự tin thực tế, cuối cùng mới đến thứ tự môn.
                </p>
              </div>
              <div className="method-fact">
                <span className="fact-index">03</span>
                <p>
                  <strong>Luôn kèm cảnh báo thực tế.</strong> Mỗi môn trong Top 3 có “hiểu lầm thường
                  gặp” và “đề thi thực tế” để bạn khỏi chọn nhầm vì thích phần vỏ.
                </p>
              </div>
            </div>
          </div>

          <div className="method-card" aria-label="Trọng số năm chiều đánh giá">
            <div className="weight-header">
              <span>Chiều đánh giá</span>
              <span>Trọng số</span>
            </div>
            {DIMENSIONS.map((dimension) => {
              const percent = Math.round(dimension.weight * 100);
              return (
                <div className="weight-row" key={dimension.key}>
                  <div className="weight-copy">
                    <strong>{dimension.label}</strong>
                    <small>{dimension.description}</small>
                  </div>
                  <div className="weight-value">
                    <span>{percent}%</span>
                    <div className="weight-track" aria-hidden="true">
                      <div style={{ width: `${percent * 4}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="weight-foot">
              <Scale size={16} aria-hidden="true" />
              <span>
                Điểm môn = trung bình có trọng số 5 câu, quy đổi tuyến tính: 1 → 0, 3 → 50, 5 → 100.
              </span>
            </div>
          </div>
          </section>
        </div>

        <section className="presets-section" id="thu-mau" aria-labelledby="presets-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Thử nhanh thuật toán</p>
              <h2 id="presets-title">Chưa muốn tự làm?</h2>
            </div>
            <p>
              Chọn một hồ sơ mẫu để điền sẵn 65 câu và xem ngay cách engine xếp hạng, xử lý tie-breaker
              và gắn cảnh báo.
            </p>
          </div>

          <div className="preset-grid">
            {DEMO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`preset-card preset-${preset.id}`}
                onClick={() => onPreset(preset.id)}
              >
                <span className="preset-top">
                  <span className="preset-tag">Hồ sơ mẫu</span>
                  <ArrowUpRight size={18} strokeWidth={2.2} aria-hidden="true" />
                </span>
                <strong>{preset.label}</strong>
                <p>{preset.description}</p>
                <span className="preset-cta">Điền 65 câu &amp; xem kết quả</span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <Brand />
          <p>La bàn tham khảo để bạn tự tin đứng trước lựa chọn môn thi HSG.</p>
        </div>
        <div className="footer-meta">
          <span>Không backend · Không AI/LLM · Không tốn token</span>
          <span>Dữ liệu bài làm chỉ nằm trong trình duyệt của bạn.</span>
          <button type="button" className="footer-link" onClick={onOpenGuide}>
            Cách dùng &amp; câu hỏi thường gặp
          </button>
        </div>
      </footer>
    </div>
  );
}
