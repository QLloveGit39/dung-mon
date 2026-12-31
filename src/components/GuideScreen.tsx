import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Cookie,
  Database,
  Home,
  Info,
  Lightbulb,
  RotateCcw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { Brand } from './Brand';

interface GuideScreenProps {
  answeredCount: number;
  isComplete: boolean;
  hasProgress: boolean;
  onPrimary: () => void;
  onRestart: () => void;
  onHome: () => void;
}

const STEPS = [
  {
    id: 'lam-bai',
    icon: ClipboardList,
    title: 'Làm 65 câu trong 3–5 phút',
    body: 'Mỗi môn 5 câu, mỗi câu chọn mức đồng ý 1–5 theo phản xạ đầu tiên. Bạn có thể chọn chế độ Theo môn hoặc Trộn đều — đổi chế độ không mất câu trả lời. Mỗi câu vừa chọn được lưu ngay.',
  },
  {
    id: 'xem-ket-qua',
    icon: BarChart3,
    title: 'Xem kết quả ngay trên máy',
    body: 'Khi đủ 65 câu, bấm “Xem kết quả”. Rule engine chấm tức thì: Top 1, Top 3 kèm lý do, biểu đồ 13 môn và 2 môn nên cân nhắc lại. Không AI, không gửi dữ liệu đi đâu.',
  },
  {
    id: 'doc-ky',
    icon: SlidersHorizontal,
    title: 'Đọc kỹ Top 3 & điều chỉnh nhanh',
    body: 'Mỗi thẻ Top 3 có “Hiểu lầm thường gặp” và “Đề thi thực tế” để bạn khỏi chọn nhầm vì thích phần vỏ. Bật “Điều chỉnh nhanh” nếu muốn thêm ưu tiên — điểm, thứ hạng và tie-breaker tính lại ngay, câu trả lời giữ nguyên.',
  },
  {
    id: 'luu-chia-se',
    icon: Share2,
    title: 'Lưu lại & chia sẻ',
    body: 'Kết quả tự động lưu trong trình duyệt này (localStorage + cookie dự phòng). Bạn có thể chụp màn hình, bấm “Sao chép tóm tắt” hoặc “Xuất JSON” để gửi cho người khác — không cần làm lại bài.',
  },
  {
    id: 'lam-lai',
    icon: RotateCcw,
    title: 'Làm lại khi muốn test mới',
    body: 'Bấm nút “Làm lại” màu san hô ở góc phải màn hình kết quả (hoặc “Làm lại bài mới” ở trang chủ) rồi xác nhận. Bài làm cũ, kết quả, điều chỉnh và cookie sẽ bị xóa sạch để bạn bắt đầu từ câu 1.',
    highlight: true,
  },
] as const;

const FAQ = [
  {
    q: 'Tôi lỡ bấm về trang chủ, bài làm có mất không?',
    a: 'Không. Bài làm và kết quả vẫn được lưu. Ở trang chủ, bấm “Xem kết quả đã lưu” hoặc “Tiếp tục làm bài” để quay lại đúng chỗ cũ.',
  },
  {
    q: 'Vì sao mở lại web vẫn thấy kết quả cũ?',
    a: 'Vì Đúng Môn lưu kết quả trên chính máy bạn để bạn xem lại, chụp màn hình hoặc chia sẻ bất cứ lúc nào. Muốn làm bài mới, hãy bấm “Làm lại”.',
  },
  {
    q: 'Làm sao để làm một test khác?',
    a: 'Bấm nút “Làm lại” màu san hô trên màn hình kết quả (hoặc “Làm lại bài mới” ở trang chủ), rồi bấm “Xóa & làm lại” để xác nhận. Chỉ thao tác này mới xóa dữ liệu cũ.',
  },
  {
    q: 'Cookie dùng để làm gì? Có gửi dữ liệu đi đâu không?',
    a: 'Cookie dung-mon-progress chỉ là bản sao lưu rút gọn của bài làm, nằm trên trình duyệt của bạn để phòng khi localStorage bị chặn hoặc bị xóa. Không có máy chủ, không AI, không theo dõi và không gửi dữ liệu đi đâu.',
  },
  {
    q: 'Tôi muốn chia sẻ kết quả cho bạn bè thì làm sao?',
    a: 'Bạn có thể chụp màn hình trang kết quả, bấm “Sao chép tóm tắt” để dán vào tin nhắn/bài đăng, hoặc bấm “Xuất JSON” để lưu file kết quả. Kết quả đã lưu sẽ còn nguyên khi bạn quay lại.',
  },
  {
    q: 'Kết quả có thay thế tư vấn của giáo viên không?',
    a: 'Không. Đây chỉ là la bàn tham khảo từ chính câu trả lời của bạn. Hãy thử một đề HSG thật, hỏi giáo viên bộ môn và học thử vài tuần trước khi chốt.',
  },
];

export function GuideScreen({
  answeredCount,
  isComplete,
  hasProgress,
  onPrimary,
  onRestart,
  onHome,
}: GuideScreenProps) {
  const primaryLabel = isComplete ? 'Xem kết quả đã lưu' : hasProgress ? 'Tiếp tục làm bài' : 'Bắt đầu làm bài';
  const navLabel = isComplete ? 'Xem kết quả' : hasProgress ? 'Tiếp tục' : 'Làm bài';

  return (
    <div className="home-page guide-page">
      <header className="site-header guide-header">
        <Brand onClick={onHome} />
        <nav className="home-nav guide-nav" aria-label="Điều hướng trang hướng dẫn">
          <button type="button" className="nav-link" onClick={onHome}>
            Trang chủ
          </button>
          <button type="button" className="nav-cta" onClick={onPrimary}>
            {navLabel}
            <ArrowUpRight size={15} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </nav>
      </header>

      <main className="guide-main">
        <section className="guide-hero" aria-labelledby="guide-title">
          <p className="eyebrow hero-eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            Hướng dẫn sử dụng
          </p>
          <h1 id="guide-title">
            Làm bài một lần,
            <br />
            <em>quay lại vẫn còn nguyên.</em>
          </h1>
          <p className="guide-lead">
            Đúng Môn tự lưu tiến độ và kết quả ngay trên trình duyệt của bạn. Về trang chủ hay đóng tab
            vẫn không mất — chỉ khi bấm <strong>“Làm lại”</strong> thì bài cũ mới bị xóa.
          </p>
        </section>

        <section className="guide-alert" aria-labelledby="guide-alert-title">
          <div className="guide-alert-head">
            <span className="guide-alert-icon" aria-hidden="true">
              <Lightbulb size={21} strokeWidth={2.1} />
            </span>
            <div>
              <p className="eyebrow">Đọc nhanh 3 điều</p>
              <h2 id="guide-alert-title">Phân biệt “về trang chủ” và “làm lại”</h2>
            </div>
          </div>

          <div className="guide-alert-grid">
            <article className="alert-card alert-keep">
              <span className="alert-tag">
                <CheckCircle2 size={14} aria-hidden="true" /> Giữ nguyên dữ liệu
              </span>
              <h3>Về trang chủ hoặc đóng tab</h3>
              <p>
                Bài làm, kết quả và điều chỉnh vẫn còn. Mở lại web sẽ thấy{' '}
                <strong>“Xem kết quả đã lưu”</strong> — bạn vẫn xem lại và chụp màn hình chia sẻ bình
                thường.
              </p>
            </article>

            <article className="alert-card alert-share">
              <span className="alert-tag">
                <Share2 size={14} aria-hidden="true" /> Xem lại &amp; chia sẻ
              </span>
              <h3>Không cần làm lại bài</h3>
              <p>
                Kết quả được giữ trên máy này. Bạn có thể quay lại bất cứ lúc nào để xem Top 3, bật
                điều chỉnh nhanh, sao chép tóm tắt hoặc xuất JSON.
              </p>
            </article>

            <article className="alert-card alert-reset">
              <span className="alert-tag">
                <Trash2 size={14} aria-hidden="true" /> Xóa dữ liệu cũ
              </span>
              <h3>Chỉ nút “Làm lại” mới xóa</h3>
              <p>
                Muốn làm test khác? Bấm nút <strong>“Làm lại”</strong> màu san hô rồi xác nhận. Bài cũ,
                kết quả, điều chỉnh và cookie sẽ bị xóa sạch để bắt đầu lại từ câu 1.
              </p>
            </article>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="guide-steps-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Từng bước một</p>
              <h2 id="guide-steps-title">Cách dùng trong 5 bước</h2>
            </div>
            <p>
              Toàn bộ quá trình diễn ra trên trình duyệt của bạn: không cần tài khoản, không có máy
              chủ, không AI.
            </p>
          </div>

          <ol className="guide-steps">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.id}
                  className={`guide-step${'highlight' in step && step.highlight ? ' is-highlight' : ''}`}
                >
                  <span className="guide-step-num" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="guide-step-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={2.1} />
                  </span>
                  <div className="guide-step-copy">
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="guide-share-preview">
            <div>
              <strong>Xem trước khi chia sẻ</strong>
              <span>
                Thẻ xem trước trên Zalo, Messenger, X, Telegram, Threads và thumbnail YouTube 1280×720.
              </span>
            </div>
            <a
              className="btn btn-outline btn-sm"
              href="./share-preview.html"
              target="_blank"
              rel="noopener"
            >
              Mở trang xem trước
              <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="guide-compare-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Bảng đối chiếu</p>
              <h2 id="guide-compare-title">Làm gì để không mất bài?</h2>
            </div>
            <p>
              Ba hành động dễ nhầm nhất — nhìn dòng nào cũng biết dữ liệu được giữ hay bị xóa.
            </p>
          </div>

          <div className="guide-table-wrap">
            <table className="guide-table">
              <thead>
                <tr>
                  <th scope="col">Hành động</th>
                  <th scope="col">Bài làm &amp; kết quả đã lưu</th>
                  <th scope="col">Khi nào dùng</th>
                </tr>
              </thead>
              <tbody>
                <tr className="row-keep">
                  <th scope="row">
                    <strong>Về trang chủ</strong>
                    <span>bấm logo hoặc “Trang chủ”</span>
                  </th>
                  <td>
                    <span className="table-badge keep">
                      <CheckCircle2 size={15} aria-hidden="true" /> Vẫn còn nguyên
                    </span>
                  </td>
                  <td>Xem cách tính điểm, đọc hướng dẫn, xem hồ sơ mẫu — không mất bài.</td>
                </tr>
                <tr className="row-keep">
                  <th scope="row">
                    <strong>Đóng tab hoặc tải lại trang</strong>
                    <span>tắt trình duyệt, hôm sau mở lại</span>
                  </th>
                  <td>
                    <span className="table-badge keep">
                      <CheckCircle2 size={15} aria-hidden="true" /> Vẫn còn nguyên
                    </span>
                  </td>
                  <td>Quay lại sau vẫn thấy kết quả cũ; tiếp tục làm dở đúng chỗ cũ.</td>
                </tr>
                <tr className="row-reset">
                  <th scope="row">
                    <strong>Bấm “Làm lại”</strong>
                    <span>nút màu san hô + xác nhận</span>
                  </th>
                  <td>
                    <span className="table-badge reset">
                      <Trash2 size={15} aria-hidden="true" /> Xóa sạch &amp; bắt đầu lại
                    </span>
                  </td>
                  <td>Khi muốn làm một test khác từ câu 1.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="guide-save-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Dữ liệu của bạn</p>
              <h2 id="guide-save-title">Lưu ở đâu, khi nào bị xóa?</h2>
            </div>
            <p>
              Mọi thứ nằm trên đúng trình duyệt và thiết bị bạn đang dùng. Không có tài khoản, không có
              máy chủ nào nhận dữ liệu.
            </p>
          </div>

          <div className="guide-save-grid">
            <article className="save-card">
              <span className="save-icon" aria-hidden="true">
                <Database size={20} strokeWidth={2.1} />
              </span>
              <h3>Được lưu tự động</h3>
              <ul>
                <li>Từng câu trả lời, ngay khi bạn chọn.</li>
                <li>Chế độ làm bài và trang đang làm dở.</li>
                <li>Kết quả đã chấm và các điều chỉnh nhanh.</li>
              </ul>
            </article>

            <article className="save-card">
              <span className="save-icon save-icon-coral" aria-hidden="true">
                <Cookie size={20} strokeWidth={2.1} />
              </span>
              <h3>Hai lớp lưu trên máy</h3>
              <ul>
                <li>
                  <strong>localStorage</strong> — bản đầy đủ của bài làm.
                </li>
                <li>
                  <strong>Cookie dự phòng</strong> — bản rút gọn, tự động cập nhật mỗi lần làm bài, sống
                  1 năm.
                </li>
                <li>Không gửi lên máy chủ, không theo dõi, không dùng cho quảng cáo.</li>
              </ul>
            </article>

            <article className="save-card">
              <span className="save-icon save-icon-ink" aria-hidden="true">
                <Trash2 size={20} strokeWidth={2.1} />
              </span>
              <h3>Chỉ bị xóa khi</h3>
              <ul>
                <li>
                  Bạn bấm <strong>“Làm lại”</strong> và xác nhận “Xóa &amp; làm lại”.
                </li>
                <li>
                  Hoặc bạn tự xóa dữ liệu trang web trong trình duyệt / dùng chế độ ẩn danh rồi đóng
                  cửa sổ.
                </li>
              </ul>
              <p className="save-card-note">Đổi trình duyệt hoặc thiết bị khác sẽ không thấy bài cũ.</p>
            </article>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="guide-faq-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Hỏi nhanh đáp gọn</p>
              <h2 id="guide-faq-title">Câu hỏi thường gặp</h2>
            </div>
            <p>Bấm vào từng câu để xem câu trả lời.</p>
          </div>

          <div className="guide-faq">
            {FAQ.map((item) => (
              <details className="faq-item" key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="result-cta guide-cta" aria-label="Bắt đầu sử dụng">
          <div>
            <p className="eyebrow">
              {isComplete ? 'Kết quả vẫn đang chờ bạn' : hasProgress ? 'Tiến độ vẫn đang chờ bạn' : 'Sẵn sàng chưa?'}
            </p>
            <h2>
              {isComplete
                ? 'Kết quả cũ vẫn còn nguyên.'
                : hasProgress
                  ? 'Làm tiếp đúng chỗ cũ nhé.'
                  : 'Làm bài một lần, quay lại vẫn còn nguyên.'}
            </h2>
            <p>
              {isComplete
                ? 'Bạn đã hoàn thành 65/65 câu. Bấm “Xem kết quả đã lưu” để xem lại, chụp màn hình hoặc chia sẻ — hoặc “Làm lại bài mới” nếu muốn làm test khác.'
                : hasProgress
                  ? `Bạn đã trả lời ${answeredCount}/65 câu. Tiến độ được lưu tự động trên máy này; quay lại lúc nào cũng làm tiếp được.`
                  : '65 câu hỏi ngắn cho 13 môn, khoảng 3–5 phút. Không cần tài khoản, không AI, dữ liệu ở lại trình duyệt của bạn.'}
            </p>
          </div>
          <div className="result-cta-actions guide-cta-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onPrimary}>
              {primaryLabel}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            {hasProgress && (
              <button type="button" className="btn btn-restart btn-lg" onClick={onRestart}>
                <RotateCcw size={17} aria-hidden="true" />
                Làm lại bài mới
              </button>
            )}
            <button type="button" className="btn btn-outline" onClick={onHome}>
              <Home size={16} aria-hidden="true" />
              Về trang chủ
            </button>
          </div>
        </section>

        <p className="guide-footnote">
          <Info size={14} aria-hidden="true" />
          <span>
            Kết quả chỉ mang tính tham khảo, không thay thế tư vấn của giáo viên. Đúng Môn không có
            backend, không AI/LLM và không gửi dữ liệu bài làm đi đâu.
          </span>
        </p>
      </main>

      <footer className="site-footer guide-footer">
        <div className="footer-brand">
          <Brand />
          <p>Chọn môn bằng dữ liệu, không bằng cảm giác.</p>
        </div>
        <div className="footer-meta">
          <span>
            <ShieldCheck size={13} aria-hidden="true" /> Không backend · Không AI · Dữ liệu chỉ lưu trên
            máy bạn
          </span>
          <span>Hướng dẫn sử dụng · Đúng Môn</span>
        </div>
      </footer>
    </div>
  );
}
