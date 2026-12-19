import { useState, useEffect } from 'react';
import { library } from '../api/library';
import { useMocks } from '../api/client';
import { useDebounce, useResource } from '../hooks/useResource';
import { Cover, Link, Heading, Resource, Empty, Options } from '../components/UI';
const bookForms = { one: 'книга', few: 'книги', many: 'книг', other: 'книг' };
const plural = new Intl.PluralRules('ru');
export const bookNoun = (count) => bookForms[plural.select(count)];
export function BookGrid({ books, categories, complete = false }) {
  if (!books.length) return <Empty />;
  return (
    <div className="book-grid">
      {books.map((book) => {
        const path = '/books/' + book.id;
        const format = book.reading
          ? [book.reading.label, book.reading.language].filter(Boolean).join(' · ')
          : categories.find((c) => c.id === book.categoryId)?.name;
        return (
          <article key={book.id} className="book-card">
            <Link
              to={path}
              className={complete ? 'cover-link shelf-book' : 'cover-link'}
              aria-label={'Открыть книгу «' + book.title + '»'}
            >
              <div className="cover-stage">
                <Cover book={book} />
              </div>
            </Link>
            <div className="book-info">
              <Link className="book-title" to={path}>
                {book.title}
              </Link>
              <p>{book.author}</p>
              <div className="card-bottom">
                <span className="format-tag">{format || 'Книга'}</span>
                <span className={'status ' + (book.available ? 'green' : 'red')}>
                  <i />
                  {book.available ? 'В наличии · ' + book.available : 'Нет в наличии'}
                </span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
export function Catalog({ query = '', admin = false, add, renderRows, version = 0 }) {
  const [input, setInput] = useState(query);
  const search = useDebounce(input.trim());
  const [category, setCategory] = useState('');
  const [format, setFormat] = useState('');
  const [sort, setSort] = useState('new');
  const filterKey = JSON.stringify([category, format, sort, search]);
  const [position, setPosition] = useState({ key: filterKey, page: 1 });
  const page = position.key === filterKey ? position.page : 1;
  const categories = useResource('categories', library.categories);
  const filters = { search, category, sort, page, size: 8 };
  if (format && useMocks) filters.format = format;
  const results = useResource([filters, version], () => library.books(filters));
  const pages = Math.max(1, Math.ceil((results.data?.total || 0) / 8));
  useEffect(() => {
    if (results.data && page > pages) setPosition({ key: filterKey, page: pages });
  }, [page, pages, filterKey, results.data]);
  const prefix = admin ? 'admin' : 'book';
  return (
    <>
      {admin ? (
        <Heading tag="КАТАЛОГ" title="Управление книгами">
          Добавление, редактирование и QR-коды.
        </Heading>
      ) : (
        <Heading title="Каталог книг" />
      )}
      <div className="filters">
        <label className="search">
          <span className="search-icon" aria-hidden="true" />
          <input
            type="search"
            id={prefix + '-search'}
            aria-label={admin ? 'Поиск книг' : 'Поиск по названию и автору'}
            placeholder="Название или автор"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <select
          aria-label="Категория"
          id={prefix + '-category'}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <Options items={categories.data || []} />
        </select>
        {!admin && useMocks && (
          <select
            aria-label="Формат чтения"
            id="book-format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="">Все форматы</option>
            <option value="full">Читать целиком</option>
            <option value="guide">Путеводители</option>
            <option value="pdf">Загруженные PDF</option>
          </select>
        )}
        <select
          aria-label="Сортировка"
          id={prefix + '-sort'}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="new">Сначала новые</option>
          <option value="title">По названию</option>
        </select>
        {admin && (
          <button
            className="btn small primary"
            data-action="add-book"
            onClick={() => add(categories.data)}
            disabled={!categories.data}
          >
            + Добавить книгу
          </button>
        )}
      </div>
      <div className={admin ? 'panel' : ''} id={admin ? 'admin-book-results' : 'catalog-results'}>
        <Resource state={categories}>
          {(cats) => (
            <Resource state={results}>
              {(data) => (
                <>
                  {admin ? (
                    renderRows(data.items, cats)
                  ) : (
                    <>
                      <div className="result-line">
                        <span>{search ? 'Результаты поиска' : 'Книги в каталоге'}</span>
                        <strong>
                          {data.total} {bookNoun(data.total)}
                        </strong>
                      </div>
                      <BookGrid books={data.items} categories={cats} />
                    </>
                  )}
                  <div className="pagination">
                    {Array.from({ length: pages }, (_, i) => i + 1).map((number) => (
                      <button
                        key={number}
                        className={'btn small ' + (page === number ? 'primary' : 'outline')}
                        data-action={admin ? 'admin-page' : 'page'}
                        data-id={number}
                        aria-current={page === number ? 'page' : undefined}
                        onClick={() => setPosition({ key: filterKey, page: number })}
                      >
                        {number}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </Resource>
          )}
        </Resource>
      </div>
    </>
  );
}
