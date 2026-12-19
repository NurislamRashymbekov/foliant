import { href, navigate } from '../routes/router';
import { safeUrl, date, money } from '../utils/helpers';
import { motifs } from './Motifs';
const artwork = import.meta.glob('../assets/b*.webp', { eager: true, import: 'default' });
export function Link({ to, children, onClick, ...props }) {
  function follow(e) {
    onClick?.(e);
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    navigate(to);
  }
  return (
    <a {...props} href={href(to)} data-route={to} onClick={follow}>
      {children}
    </a>
  );
}
export function Cover({ book }) {
  const { color = 'forest', id, title, author } = book;
  const upload = book.cover && safeUrl(book.cover);
  const photo = artwork['../assets/' + id + '.webp'];
  const index = Math.max(0, Number(String(id).replace(/^b/, '')) - 1) || 0;
  if (upload)
    return (
      <div className={'book-cover ' + color}>
        <img src={upload} alt={'Обложка ' + title} />
      </div>
    );
  return (
    <div className={'book-cover ' + color + (photo ? ' illustrated' : '')} data-cover={id}>
      <span className="cover-author">{author}</span>
      <span className="cover-title">{title}</span>
      {photo ? (
        <img className="cover-photo" alt="" src={photo} loading="lazy" />
      ) : (
        <svg
          className="cover-art"
          viewBox="0 0 120 120"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {motifs[index % motifs.length]}
        </svg>
      )}
    </div>
  );
}
export function Empty({ children = 'По вашему запросу ничего не найдено' }) {
  return (
    <div className="empty">
      <span>◇</span>
      <p>{children}</p>
    </div>
  );
}
export function ErrorPage({ code = 404 }) {
  return (
    <section className="error-page">
      <span className="eyebrow">ФОЛИАНТ / {code}</span>
      <h1>{code}</h1>
      <h2>{code === 403 ? 'Нет доступа' : 'Страница не найдена'}</h2>
      <p>Проверьте адрес или вернитесь на главную.</p>
      <Link to="/" className="btn primary">
        На главную
      </Link>
    </section>
  );
}
export function Resource({ state, children }) {
  const { loading, data, error, refresh } = state;
  if (loading)
    return (
      <div className="loading" role="status">
        <span /> Загружаем…
      </div>
    );
  if (error) {
    if ([403, 404].includes(error.status)) return <ErrorPage code={error.status} />;
    return (
      <section className="panel" role="alert">
        <h2>Не удалось загрузить страницу</h2>
        <p>{error.message}</p>
        <button className="btn primary" data-action="retry" onClick={refresh}>
          Повторить
        </button>
      </section>
    );
  }
  return children(data);
}
export function Heading({ tag, title, children }) {
  return (
    <div className="page-heading">
      {tag && <span className="eyebrow">{tag}</span>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Stats({ items }) {
  return (
    <div className={'stats' + (items.length === 4 ? ' four' : '')}>
      {items.map(([label, value, icon]) => (
        <div key={label} className="stat">
          <span className="stat-icon">{icon}</span>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
export function Table({ columns, rows, empty }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="table-scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columns.map(([name]) => (
              <th scope="col" key={name}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map(([name, render]) => (
                <td key={name}>{render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const statuses = {
  ACTIVE: ['green', 'В срок'],
  DUE_SOON: ['amber', 'Скоро возврат'],
  OVERDUE: ['red', 'Просрочено'],
  RETURNED: ['gray', 'Возвращена'],
};
function LoanStatus({ status }) {
  const [color, text] = statuses[status] || ['gray', status];
  return (
    <span className={'status ' + color}>
      <i />
      {text}
    </span>
  );
}
export function LoanTable({ loans, student = false, actions, empty = 'Пока нет выдач' }) {
  const cols = [
    ['Книга', (l) => <strong>{l.bookTitle}</strong>],
    ['Выдана', (l) => date(l.issuedAt)],
    ['Возврат', (l) => date(l.returnedAt || l.dueAt)],
    ['Статус', (l) => <LoanStatus status={l.status} />],
    ['Штраф', (l) => (l.paid ? 'Оплачен' : money(l.fine))],
  ];
  if (!student) cols.unshift(['Студент', (l) => l.studentName]);
  if (actions) cols.push(['Действия', actions]);
  return <Table columns={cols} rows={loans} empty={empty} />;
}
export function Options({ items, placeholder = 'Все категории' }) {
  return (
    <>
      <option value="">{placeholder}</option>
      {items.map((i) => (
        <option key={i.id} value={i.id}>
          {i.name || i.title}
        </option>
      ))}
    </>
  );
}
