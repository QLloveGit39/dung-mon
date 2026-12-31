import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  GraduationCap,
  Layers3,
  MapPin,
  RotateCcw,
  Scale,
  School,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Target,
} from 'lucide-react';
import { DIMENSIONS, GROUPS, SUBJECTS } from '../data/subjects';
import { DEMO_PRESETS, type DemoPresetId } from '../engine/presets';
import { Brand } from './Brand';

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18.92-.26 1.9-.39 2.88-.39.98 0 1.96.13 2.88.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.026 1.792-4.697 4.533-4.697 1.313 0 2.686.235 2.686.235v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.265h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
    </svg>
  );
}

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
          <a href="#about">About</a>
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

        <section className="about-section" id="about" aria-labelledby="about-title">
          <div className="about-card">
            <div className="about-portrait">
              <div className="about-photo-wrap">
                <img
                  className="about-photo"
                  src="./creator-avatar.png"
                  width="400"
                  height="400"
                  alt="Ảnh đại diện của Lê Anh Quân"
                />
                <div className="about-agent-stamp" aria-label="Tem Made with AI coding Agent">
                  <Sparkles size={15} strokeWidth={2.2} aria-hidden="true" />
                  <span>Made with</span>
                  <strong>AI coding Agent</strong>
                </div>
              </div>
              <ul className="about-facts" aria-label="Thông tin cơ bản">
                <li>
                  <CalendarDays size={14} aria-hidden="true" /> 2012
                </li>
                <li>
                  <GraduationCap size={14} aria-hidden="true" /> Lớp 9A1
                </li>
                <li>
                  <School size={14} aria-hidden="true" /> THCS Bảo Yên
                </li>
                <li>
                  <MapPin size={14} aria-hidden="true" /> Lào Cai
                </li>
              </ul>
            </div>

            <div className="about-copy">
              <p className="eyebrow">About · Người tạo ra Đúng Môn</p>
              <h2 id="about-title">
                Mình là <em>Lê Anh Quân.</em>
              </h2>
              <p className="about-lead">
                Sinh năm 2012, học sinh lớp 9A1, Trường THCS Bảo Yên, tỉnh Lào Cai. Mình làm Đúng Môn
                với mong muốn giúp các bạn chọn môn thi HSG bằng dữ liệu thay vì đoán theo cảm giác.
              </p>

              <blockquote className="about-purpose">
                <Target size={20} strokeWidth={2.1} aria-hidden="true" />
                <div>
                  <span>Mục đích làm Đúng Môn</span>
                  <p>“Không muốn ai cũng bị bước nhầm như mình.”</p>
                </div>
              </blockquote>

              <div className="about-agent-note">
                <Sparkles size={16} strokeWidth={2.1} aria-hidden="true" />
                <p>
                  <strong>Tem “Made with AI coding Agent”:</strong> ý tưởng, nội dung, câu hỏi và kiểm
                  tra cuối do mình phụ trách; AI coding Agent hỗ trợ viết mã, dựng giao diện và chạy
                  kiểm thử.
                </p>
              </div>

              <div className="about-links" aria-label="Liên kết của người tạo">
                <a
                  className="about-link"
                  href="https://github.com/QLloveGit39"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="about-link-icon about-link-github">
                    <GithubMark />
                  </span>
                  <span className="about-link-copy">
                    <small>GitHub</small>
                    <strong>github.com/QLloveGit39</strong>
                  </span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
                <a
                  className="about-link"
                  href="https://www.facebook.com/quaanlee212"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="about-link-icon about-link-facebook">
                    <FacebookMark />
                  </span>
                  <span className="about-link-copy">
                    <small>Facebook</small>
                    <strong>facebook.com/quaanlee212</strong>
                  </span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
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
          <div className="footer-links">
            <a className="footer-link" href="#about">
              About người làm
            </a>
            <button type="button" className="footer-link" onClick={onOpenGuide}>
              Cách dùng &amp; câu hỏi thường gặp
            </button>
            <span className="footer-stamp">
              <Sparkles size={12} strokeWidth={2.2} aria-hidden="true" />
              Made with AI coding Agent
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
