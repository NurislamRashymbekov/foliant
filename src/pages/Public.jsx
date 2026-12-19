import { library } from '../api/library';
import { useMocks } from '../api/client';
import { useResource } from '../hooks/useResource';
import { useSession } from '../store/Session';
import { navigate } from '../routes/router';
import { Link, Resource, Cover } from '../components/UI';
import { BookGrid, bookNoun } from './Catalog';
import libraryPhoto from '../assets/library.webp';
export function Home() {
  const state = useResource('home', () =>
    Promise.all([
      library.books({ size: 4 }),
      library.categories(),
      library.books({ size: 4, sort: 'popular' }),
      useMocks ? library.books({ size: 4, format: 'full', sort: 'title' }) : null,
    ]),
  );
  function search(e) {
    e.preventDefault();
    const q = e.currentTarget.elements.query.value.trim();
    navigate(q ? '/books?search=' + encodeURIComponent(q) : '/books');
  }
  return (
    <Resource state={state}>
      {([recent, categories, popular, editions]) => (
        <>
          <section className="hero">
            <img className="library-photo" src={libraryPhoto} alt="" />
            <div className="hero-copy">
              <div className="hero-count">
                Электронная библиотека <span>·</span> <strong>{recent.total}</strong>{' '}
                {bookNoun(recent.total)}
              </div>
              <h1>
                Что почитаем
                <br />
                сегодня?
              </h1>
              <form id="home-search" role="search" onSubmit={search}>
                <span className="search-icon" aria-hidden="true" />
                <input
                  name="query"
                  type="search"
                  aria-label="Поиск по названию или автору"
                  placeholder="Название книги или автор"
                />
                <button className="btn primary" type="submit">
                  Найти
                </button>
              </form>
            </div>
          </section>
          {[
            ['Читать целиком', editions],
            ['Новые поступления', recent],
            ['Популярные книги', popular],
          ]
            .filter(([, value]) => value?.items.length)
            .map(([title, value], index) => (
              <section className="section" key={title}>
                <div className="section-head">
                  <h2>{title}</h2>
                  {index === 0 && (
                    <Link to="/books" className="text-link all-books">
                      Весь каталог
                    </Link>
                  )}
                </div>
                <BookGrid
                  books={value.items}
                  categories={categories}
                  complete={value === editions}
                />
              </section>
            ))}
          <section className="library-info">
            <h2>О библиотеке</h2>
            <div>
              <strong>Адрес</strong>
              <p>{import.meta.env.VITE_LIBRARY_ADDRESS || 'Бишкек, ул. Библиотечная, 1 (демо)'}</p>
            </div>
            <div>
              <strong>Часы работы</strong>
              <p>{import.meta.env.VITE_LIBRARY_HOURS || 'Пн–пт, 09:00–18:00'}</p>
            </div>
            <div>
              <strong>Почта</strong>
              <p>{import.meta.env.VITE_LIBRARY_CONTACT || 'library@foliant.example'}</p>
            </div>
          </section>
        </>
      )}
    </Resource>
  );
}
export function Detail({ id, qr = false }) {
  const { user } = useSession();
  const state = useResource([id, qr], () =>
    Promise.all([qr ? library.bookByCode(id) : library.book(id), library.categories()]),
  );
  return (
    <Resource state={state}>
      {([b, cats]) => (
        <>
          <div className="crumb">
            <Link to="/books">Каталог</Link> / {b.title}
          </div>
          <div className="detail-grid">
            <Cover book={b} />
            <section>
              <span className="eyebrow">
                {cats.find((c) => c.id === b.categoryId)?.name || 'Книга'}
              </span>
              <h1>{b.title}</h1>
              <p className="detail-author">{b.author}</p>
              <div className={'status ' + (b.available ? 'green' : 'red')}>
                <i />
                {b.available
                  ? 'Доступно ' + b.available + ' из ' + b.copies + ' копий'
                  : 'Нет свободных копий'}
              </div>
              {b.reading && (
                <p className="detail-format">
                  Для чтения · {[b.reading.label, b.reading.language].filter(Boolean).join(' · ')}
                </p>
              )}
              <h3>О книге</h3>
              <p>{b.description}</p>
              <div className="actions">
                {user?.role === 'STUDENT' ? (
                  <Link to={'/books/' + b.id + '/read'} className="btn primary">
                    Читать онлайн
                  </Link>
                ) : user?.role === 'ADMIN' ? (
                  <Link to="/admin/books" className="btn primary">
                    Управление книгами
                  </Link>
                ) : (
                  <Link to="/login" className="btn primary">
                    Войдите, чтобы читать онлайн
                  </Link>
                )}
              </div>
              <small>Код книги: {b.code}</small>
            </section>
          </div>
        </>
      )}
    </Resource>
  );
}
