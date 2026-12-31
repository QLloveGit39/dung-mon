import { ArrowLeft, ArrowRight, BookOpen, Check, Info, Shuffle } from 'lucide-react';
import { DIMENSIONS, DIMENSION_BY_KEY, SUBJECT_BY_ID } from '../data/subjects';
import type { QuizMode, QuizPage } from '../engine/quiz';
import { countPageAnswered } from '../engine/quiz';
import type { AnswerValue, Answers } from '../engine/recommend';
import { Brand } from './Brand';
import { LikertScale } from './LikertScale';

interface QuizScreenProps {
  pages: QuizPage[];
  pageIndex: number;
  answers: Answers;
  mode: QuizMode;
  answeredCount: number;
  onSelectAnswer: (questionId: string, value: AnswerValue) => void;
  onNavigate: (pageIndex: number) => void;
  onToggleMode: (mode: QuizMode) => void;
  onQuickFill: () => void;
  onFinish: () => void;
  onExit: () => void;
  onOpenGuide: () => void;
}

const TOTAL = 65;

export function QuizScreen({
  pages,
  pageIndex,
  answers,
  mode,
  answeredCount,
  onSelectAnswer,
  onNavigate,
  onToggleMode,
  onQuickFill,
  onFinish,
  onExit,
  onOpenGuide,
}: QuizScreenProps) {
  const safeIndex = Math.min(Math.max(pageIndex, 0), pages.length - 1);
  const page = pages[safeIndex];
  const pageAnswered = countPageAnswered(page, answers);
  const pageComplete = pageAnswered === page.questions.length;
  const allAnswered = answeredCount === TOTAL;
  const isLastPage = safeIndex === pages.length - 1;
  const remainingTotal = TOTAL - answeredCount;
  const firstIncompleteIndex = pages.findIndex((item) =>
    item.questions.some((question) => typeof answers[question.id] !== 'number'),
  );

  return (
    <div className="quiz-page">
      <header className="site-header quiz-header">
        <Brand onClick={onExit} />
        <div className="quiz-controls">
          <div className="mode-switch" role="group" aria-label="Chế độ hiển thị câu hỏi">
            {(['grouped', 'mixed'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={mode === item ? 'is-active' : ''}
                aria-pressed={mode === item}
                onClick={() => onToggleMode(item)}
                title={
                  item === 'grouped'
                    ? 'Mỗi trang trọn 5 câu của một môn'
                    : 'Mỗi trang 5 câu từ 5 môn khác nhau'
                }
              >
                {item === 'grouped' ? 'Theo môn' : 'Trộn đều'}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm quiz-guide-btn"
            onClick={onOpenGuide}
            title="Cách dùng: về trang chủ vẫn giữ tiến độ, chỉ Làm lại mới xóa"
          >
            <BookOpen size={15} strokeWidth={2.1} aria-hidden="true" />
            Cách dùng
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm quiz-fill-btn"
            onClick={onQuickFill}
            title="Điền ngẫu nhiên 65 câu và mở kết quả ngay"
          >
            <Shuffle size={15} strokeWidth={2.2} aria-hidden="true" />
            Điền thử nhanh
          </button>
        </div>
      </header>

      <div className="quiz-progress">
        <div className="quiz-progress-inner">
          <div className="progress-copy">
            <span>Tiến độ</span>
            <strong>
              {answeredCount}
              <small>/65 câu</small>
            </strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={TOTAL}
            aria-valuenow={answeredCount}
            aria-label="Tiến độ trả lời 65 câu"
          >
            <div className="progress-fill" style={{ width: `${(answeredCount / TOTAL) * 100}%` }} />
          </div>
          <span className="progress-page">
            Trang <strong>{safeIndex + 1}</strong>/13
          </span>
        </div>
      </div>

      <main className="quiz-main">
        <section className="quiz-sheet" key={page.id} aria-labelledby="quiz-page-title">
          <header className="sheet-head">
            <div>
              <p className="eyebrow">{page.kicker}</p>
              <h1 id="quiz-page-title">{page.title}</h1>
              <p className="sheet-sub">
                {page.subjectId
                  ? '5 câu cho môn này · chọn mức đúng nhất với bạn'
                  : 'Mỗi câu đến từ một môn khác nhau · trả lời theo đúng môn ghi trên câu'}
              </p>
            </div>
            <div className="sheet-count" aria-hidden="true">
              <strong>{String(safeIndex + 1).padStart(2, '0')}</strong>
              <span>/13</span>
            </div>
          </header>

          <div className="question-list">
            {page.questions.map((question, index) => {
              const subject = SUBJECT_BY_ID[question.subjectId];
              const dimension = DIMENSION_BY_KEY[question.dimension];
              const value = answers[question.id];

              return (
                <article
                  className={`question-card${value ? ' is-answered' : ''}`}
                  key={question.id}
                  aria-labelledby={`q-${question.id}`}
                >
                  <div className="question-meta">
                    <span className="question-index">{String(index + 1).padStart(2, '0')}</span>
                    {!page.subjectId && (
                      <span className={`question-subject group-${subject.group}`}>
                        <span className="subject-mark xs">{subject.mark}</span>
                        {subject.fullName}
                      </span>
                    )}
                    <span className={`dim-chip dim-${dimension.key}`}>
                      {dimension.shortLabel}
                      <b>{Math.round(dimension.weight * 100)}%</b>
                    </span>
                    {value && (
                      <span className="answered-check" aria-label="Đã trả lời">
                        <Check size={13} strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  <p className="question-text" id={`q-${question.id}`}>
                    {question.text}
                  </p>

                  <LikertScale
                    value={value}
                    onChange={(nextValue) => onSelectAnswer(question.id, nextValue)}
                    subjectName={subject.fullName}
                    questionId={question.id}
                  />
                </article>
              );
            })}
          </div>

          {!pageComplete && (
            <p className="sheet-hint">
              {isLastPage ? (
                <>
                  Còn <strong>{page.questions.length - pageAnswered}</strong> câu ở trang này. Hoàn tất
                  đủ 65 câu để xem kết quả, hoặc dùng “Điền thử nhanh” để xem ngay.
                </>
              ) : (
                <>
                  Còn <strong>{page.questions.length - pageAnswered}</strong> câu ở trang này. Trả lời
                  đủ để đi tiếp, hoặc dùng “Điền thử nhanh” để xem kết quả ngay.
                </>
              )}
            </p>
          )}

          <footer className="sheet-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onNavigate(safeIndex - 1)}
              disabled={safeIndex === 0}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              Câu trước
            </button>

            <nav className="page-dots" aria-label="Chuyển nhanh giữa các trang">
              {pages.map((item, index) => {
                const count = countPageAnswered(item, answers);
                const stateClass =
                  count === 5 ? ' is-done' : count > 0 ? ' is-partial' : ' is-empty';
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`page-dot${index === safeIndex ? ' is-current' : ''}${stateClass}`}
                    onClick={() => onNavigate(index)}
                    aria-label={`Trang ${index + 1}${
                      count === 5 ? ', đã xong' : count > 0 ? `, đã trả lời ${count}/5 câu` : ''
                    }`}
                    aria-current={index === safeIndex ? 'page' : undefined}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </nav>

            {isLastPage ? (
              allAnswered ? (
                <button type="button" className="btn btn-primary" onClick={onFinish}>
                  Xem kết quả
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate(firstIncompleteIndex === -1 ? 0 : firstIncompleteIndex)}
                  title="Chuyển tới trang còn câu hỏi chưa trả lời"
                >
                  Điền tiếp {remainingTotal} câu
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              )
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate(safeIndex + 1)}
                disabled={!pageComplete}
              >
                {pageComplete ? 'Câu tiếp' : `Còn ${5 - pageAnswered} câu`}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            )}
          </footer>
        </section>

        <aside className="quiz-aside" aria-label="Gợi ý làm bài">
          <p className="eyebrow">Gợi ý nhanh</p>
          <h2>Đừng “làm đẹp” hồ sơ.</h2>
          <p className="aside-lead">
            Chọn theo phản xạ đầu tiên. Mỗi môn chỉ 5 câu, mỗi câu đo một góc khác nhau; bạn có thể quay
            lại trang trước để sửa bất cứ lúc nào.
          </p>

          <div className="aside-weights" aria-label="Trọng số từng chiều">
            {DIMENSIONS.map((dimension) => (
              <div className="aside-weight" key={dimension.key}>
                <span>{dimension.shortLabel}</span>
                <span className="aside-weight-dots" aria-hidden="true">
                  {[0, 1, 2, 3].map((step) => (
                    <i
                      key={step}
                      className={step < Math.round(dimension.weight * 20) ? 'on' : ''}
                    />
                  ))}
                </span>
                <strong>{Math.round(dimension.weight * 100)}%</strong>
              </div>
            ))}
          </div>

          <div className="aside-tip">
            <Info size={17} aria-hidden="true" />
            <p>
              <strong>Chế độ Trộn đều</strong> xếp 5 câu từ 5 môn khác nhau vào mỗi trang. Câu trả lời
              được giữ nguyên khi đổi chế độ.
            </p>
          </div>

          <div className="aside-tip aside-tip-coral">
            <Shuffle size={17} aria-hidden="true" />
            <p>
              <strong>Điền thử nhanh</strong> điền ngẫu nhiên 65 câu để bạn kiểm tra thuật toán và màn
              hình kết quả trong một nốt nhạc.
            </p>
          </div>
        </aside>
      </main>

      <footer className="quiz-footnote">
        <span>Đúng Môn · engine rule-v1 · Tiến độ tự lưu trên máy</span>
        <span>Về trang chủ vẫn giữ bài · chỉ “Làm lại” mới xóa</span>
      </footer>
    </div>
  );
}
