import { useEffect, useRef, useState } from 'react';
import { useResource } from '../hooks/useResource';
import { library } from '../api/library';
import { useSession } from '../store/Session';
import { samplePdf } from '../mocks/sample';
import { samplePages } from '../mocks/sample-pages';
import { loadPdfDocument } from '../vendor/pdf-engine';
import { safeUrl, storage } from '../utils/helpers';
import { Resource, Link, Empty } from '../components/UI';
function TextPage({ guide, page, title, zoom }) {
  const [heading, ...lines] = guide.pages[page - 1];
  const quotes = lines.filter((t) => t.startsWith('epigraph:'));
  return (
    <article
      className="reader-text"
      lang={guide.language === 'English' ? 'en' : 'ru'}
      style={{ '--reading-zoom': zoom / 100 }}
    >
      <div className="reader-kicker">
        Страница {page} / {guide.pages.length}
      </div>
      <h2>{heading}</h2>
      {quotes.length > 0 && (
        <details className="reader-epigraph">
          <summary>Эпиграф</summary>
          {quotes.map((quote, i) => (
            <blockquote key={i}>{quote.slice(9)}</blockquote>
          ))}
        </details>
      )}
      {lines
        .filter((t) => !t.startsWith('epigraph:'))
        .map((text, i) =>
          text.startsWith('code:') ? <pre key={i}>{text.slice(5)}</pre> : <p key={i}>{text}</p>,
        )}
      <footer>{title} · Фолиант</footer>
    </article>
  );
}
function PdfCanvas({ pdf, page, width }) {
  const canvas = useRef();
  const [message, setMessage] = useState('Загрузка страницы…');
  useEffect(() => {
    let live = true,
      task;
    setMessage('Загрузка страницы…');
    pdf
      .getPage(page)
      .then(async (p) => {
        if (!live) return;
        const base = p.getViewport({ scale: 1 });
        const scale = Math.max(
          1,
          Math.min(3, (width / base.width) * (window.devicePixelRatio || 1)),
        );
        const viewport = p.getViewport({ scale });
        const el = canvas.current;
        el.width = Math.ceil(viewport.width);
        el.height = Math.ceil(viewport.height);
        task = p.render({ canvasContext: el.getContext('2d'), viewport });
        await task.promise;
        if (live) setMessage('');
      })
      .catch(() => {
        if (live)
          setMessage(
            'Не удалось отобразить страницу. Попробуйте другую страницу или откройте PDF отдельно.',
          );
      });
    return () => {
      live = false;
      task?.cancel();
    };
  }, [pdf, page, width]);
  return (
    <>
      {message && (
        <p role="status" className="reader-status">
          {message}
        </p>
      )}
      <canvas
        className="reader-image"
        ref={canvas}
        aria-label={'Страница ' + page + ' из ' + pdf.numPages}
      />
    </>
  );
}
function PdfFile({ url, book }) {
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true,
      doc;
    loadPdfDocument(url)
      .then((value) => {
        if (!live) {
          void value.destroy();
          return;
        }
        doc = value;
        setPdf(value);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
      if (doc) void doc.destroy();
    };
  }, [url]);
  if (error) return <Empty>Не удалось загрузить PDF. Проверьте файл или скачайте его.</Empty>;
  if (!pdf)
    return (
      <div className="loading" role="status">
        Загрузка PDF…
      </div>
    );
  return <Viewer book={book} pdf={pdf} />;
}
function Viewer({ book, guide, pdf }) {
  const { user } = useSession();
  const total = guide?.pages.length || pdf?.numPages || samplePages.length;
  const key = 'foliant-reading:' + user.id + ':' + book.id;
  const clamp = (n) => Math.min(total, Math.max(1, Math.round(Number(n) || 1)));
  const [page, setPage] = useState(() => clamp(storage.getItem(key)));
  const [value, setValue] = useState(String(page));
  const [zoom, setZoom] = useState(100);
  const [width, setWidth] = useState(640);
  const root = useRef(),
    view = useRef();
  useEffect(() => {
    storage.setItem(key, String(page));
  }, [key, page]);
  useEffect(() => {
    if (guide) return;
    const el = view.current;
    const resize = () => setWidth(Math.min(760, Math.max(220, el.clientWidth - 32)));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [guide]);
  const toc = guide?.chapters || guide?.pages.map(([title], i) => ({ title, page: i + 1 }));
  const current = toc?.findLast((c) => Number(c.page) <= page)?.page;
  function go(number) {
    const next = clamp(number);
    setPage(next);
    setValue(String(next));
    view.current.scrollTop = 0;
    if (root.current.getBoundingClientRect().top < 0)
      root.current.scrollIntoView({ block: 'start' });
  }
  function control(name, label, text, disabled, action) {
    return (
      <button
        type="button"
        className="btn outline small"
        data-reader={name}
        aria-label={label}
        disabled={disabled}
        onClick={action}
      >
        {text}
      </button>
    );
  }
  const paperWidth = Math.round((width * zoom) / 100);
  return (
    <section
      className={'reader-shell' + (guide ? ' text-edition' : '')}
      ref={root}
      data-book={book.id}
      aria-label="Чтение книги"
    >
      <div className="reader-toolbar">
        {toc && (
          <label className="chapter-label">
            Оглавление
            <select className="reader-toc" value={current} onChange={(e) => go(e.target.value)}>
              {toc.map((c, i) => (
                <option key={i} value={c.page}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="reader-controls">
          {control('prev', 'Предыдущая страница', '←', page === 1, () => go(page - 1))}
          <label className="sr-only" htmlFor="reader-page">
            Номер страницы
          </label>
          <input
            id="reader-page"
            className="reader-page-input"
            type="number"
            min="1"
            max={total}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => go(value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                go(value);
              }
            }}
          />
          <span className="reader-count">из {total}</span>
          {control('next', 'Следующая страница', '→', page === total, () => go(page + 1))}
        </div>
        <div className="reader-controls">
          {control('out', 'Уменьшить масштаб', '−', zoom <= 50, () => setZoom(zoom - 25))}
          <span className="reader-zoom">{zoom}%</span>
          {control('in', 'Увеличить масштаб', '+', zoom >= 200, () => setZoom(zoom + 25))}
          {control('fit', 'По ширине', 'По ширине', false, () => setZoom(100))}
        </div>
      </div>
      <progress
        className="reader-progress"
        value={page}
        max={total}
        aria-label="Положение в книге"
      />
      <div
        className="reader-viewport"
        ref={view}
        tabIndex={0}
        aria-label="Страница чтения"
        onKeyDown={(e) => {
          if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            go(page + (e.key === 'ArrowLeft' ? -1 : 1));
          }
        }}
      >
        <div className="reader-paper" style={guide ? undefined : { width: paperWidth }}>
          {guide ? (
            <TextPage guide={guide} page={page} title={book.title} zoom={zoom} />
          ) : pdf ? (
            <PdfCanvas pdf={pdf} page={page} width={paperWidth} />
          ) : (
            <img
              src={samplePages[page - 1]}
              alt={'Образец PDF — страница ' + page + ' из ' + total}
              className="reader-image"
            />
          )}
        </div>
      </div>
      <div className="reader-bottom">
        {control('back', 'Назад', 'Назад', page === 1, () => go(page - 1))}
        <span className="bottom-count" aria-live="polite">
          {page} / {total}
        </span>
        {control('forward', 'Дальше', 'Дальше', page === total, () => go(page + 1))}
      </div>
    </section>
  );
}
export function Reader({ id }) {
  const state = useResource(id, () => Promise.all([library.book(id), library.reading(id)]));
  return (
    <Resource state={state}>
      {([book, data]) => {
        const guide = ['guide', 'edition'].includes(data?.kind) ? data : null;
        const url = safeUrl(data?.url || '');
        const label =
          guide?.kind === 'edition'
            ? [guide.label, guide.language].filter(Boolean).join(' · ')
            : guide
              ? 'Путеводитель по книге'
              : 'PDF';
        return (
          <>
            <div className="reader-heading">
              <Link to={'/books/' + id} className="text-link">
                К книге
              </Link>
              <h1>{book.title}</h1>
              <p>
                {book.author} <span>· {label}</span>
              </p>
            </div>
            {guide?.kind === 'guide' && (
              <p className="guide-hint">
                Здесь можно прочитать обзор и вопросы для обсуждения произведения.
              </p>
            )}
            {guide || url === samplePdf ? (
              <Viewer book={book} guide={guide} />
            ) : url ? (
              <PdfFile book={book} url={url} />
            ) : (
              <Empty>Текст пока недоступен</Empty>
            )}
            <div className="edition-links">
              {guide?.sources?.map((s) => (
                <a key={s.url} href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer">
                  {s.label}{' '}
                </a>
              ))}
              {url && (
                <a href={url} download="book.pdf" target="_blank" rel="noopener">
                  Скачать PDF
                </a>
              )}
            </div>
          </>
        );
      }}
    </Resource>
  );
}
