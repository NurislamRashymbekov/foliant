import libraryPhoto from '../assets/library.webp';
import demoAccounts from '../mocks/accounts.json' with { type: 'json' };
import { library } from '../api/library.js';
import { useMocks } from '../api/client.js';
import { auth } from '../store/auth.js';
import { link, cover, bookCard, empty, options, field } from '../components/ui.js';
import { esc, safeUrl } from '../utils/helpers.js';
export const filters = { search: '', category: '', sort: 'new', format: '', page: 1 };
const bookForms = { one: 'книга', few: 'книги', many: 'книг', other: 'книг' };
const plural = new Intl.PluralRules('ru');
const bookNoun = (count) => bookForms[plural.select(count)];

export async function home() {
  const [result, cats, popular, editions] = await Promise.all([
    library.books({ size: 4 }),
    library.categories(),
    library.books({ size: 4, sort: 'popular' }),
    useMocks ? library.books({ size: 4, format: 'full', sort: 'title' }) : null,
  ]);
  function shelf(title, books, complete = false) {
    if (!books?.length) return '';
    return `<section class="section">
      <div class="section-head"><h2>${title}</h2>
        ${complete || (!editions?.items.length && books === result.items) ? link('/books', 'Весь каталог →', 'text-link all-books') : ''}
      </div>
      <div class="book-grid">${books.map((book) => bookCard(book, cats, complete)).join('')}</div>
    </section>`;
  }
  return `<section class="hero">
    <img class="library-photo" src="${libraryPhoto}" alt="" fetchpriority="high">
    <div class="hero-copy">
      <div class="hero-count">Электронная библиотека <span>·</span> <strong>${result.total}</strong> ${bookNoun(result.total)}</div>
      <h1>Что почитаем<br>сегодня?</h1>
      <form id="home-search" role="search">
        <span class="search-icon" aria-hidden="true"></span>
        <input name="query" type="search" aria-label="Поиск по названию или автору" placeholder="Название книги или автор">
        <button class="btn primary" type="submit">Найти</button>
      </form>
    </div>
  </section>
  ${shelf('Читать целиком', editions?.items, true)}
  ${shelf('Новые поступления', result.items)}
  ${shelf('Популярные книги', popular.items)}
  <section class="library-info">
    <h2>О библиотеке</h2>
    <div><strong>Адрес</strong><p>${esc(import.meta.env.VITE_LIBRARY_ADDRESS || 'Бишкек, ул. Библиотечная, 1 (демо)')}</p></div>
    <div><strong>Часы работы</strong><p>${esc(import.meta.env.VITE_LIBRARY_HOURS || 'Пн–пт, 09:00–18:00')}</p></div>
    <div><strong>Почта</strong><p>${esc(import.meta.env.VITE_LIBRARY_CONTACT || 'library@foliant.example')}</p></div>
  </section>`;
}
export async function catalogResults() {
  const params = { ...filters, size: 8 };
  if (!params.format || !useMocks) delete params.format;
  const [res, cats] = await Promise.all([library.books(params), library.categories()]);
  const pages = Math.max(1, Math.ceil(res.total / 8));
  return `<div class="result-line"><span>${filters.search ? 'Результаты поиска' : 'Книги в каталоге'}</span><strong>${res.total} ${bookNoun(res.total)}</strong></div><div class="book-grid">${res.items.map((b) => bookCard(b, cats)).join('')}</div>${res.items.length ? '' : empty()}<div class="pagination">${Array.from({ length: pages }, (_, i) => `<button class="btn ${filters.page === i + 1 ? 'primary' : 'outline'} small" data-action="page" data-id="${i + 1}">${i + 1}</button>`).join('')}</div>`;
}
export async function catalog() {
  const cats = await library.categories();
  return `<div class="page-heading"><h1>Каталог книг</h1></div><div class="filters"><label class="search"><span class="search-icon" aria-hidden="true"></span><input aria-label="Поиск по названию и автору" id="book-search" placeholder="Название или автор" value="${esc(filters.search)}"></label><label class="sr-only" for="book-category">Категория</label><select id="book-category">${options(cats, filters.category)}</select>${
    useMocks
      ? `<label class="sr-only" for="book-format">Формат чтения</label><select id="book-format">${[
          ['', 'Все форматы'],
          ['full', 'Читать целиком'],
          ['guide', 'Путеводители'],
          ['pdf', 'Загруженные PDF'],
        ]
          .map(
            ([v, label]) =>
              `<option value="${v}" ${v === filters.format ? 'selected' : ''}>${label}</option>`,
          )
          .join('')}</select>`
      : ''
  }<label class="sr-only" for="book-sort">Сортировка</label><select id="book-sort"><option value="new" ${filters.sort === 'new' ? 'selected' : ''}>Сначала новые</option><option value="title" ${filters.sort === 'title' ? 'selected' : ''}>По названию</option></select></div><div id="catalog-results">${await catalogResults()}</div>`;
}
export async function detail(id, qr = false) {
  const [b, cats] = await Promise.all([
    qr ? library.bookByCode(id) : library.book(id),
    library.categories(),
  ]);
  return `<div class="crumb">${link('/books', 'Каталог')} / ${esc(b.title)}</div><div class="detail-grid">${cover(b)}<section><span class="eyebrow">${esc(cats.find((c) => c.id === b.categoryId)?.name || 'Книга')}</span><h1>${esc(b.title)}</h1><p class="detail-author">${esc(b.author)}</p><div class="status ${b.available ? 'green' : 'red'}"><i></i>${b.available ? 'Доступно ' + b.available + ' из ' + b.copies + ' копий' : 'Нет свободных копий'}</div>${b.reading ? `<p class="detail-format">Для чтения · ${esc([b.reading.label, b.reading.language].filter(Boolean).join(' · '))}</p>` : ''}<h3>О книге</h3><p>${esc(b.description)}</p><div class="actions">${auth.user?.role === 'STUDENT' ? link('/books/' + b.id + '/read', 'Читать онлайн →', 'btn primary') : auth.user?.role === 'ADMIN' ? link('/admin/books', 'Управление книгами', 'btn primary') : link('/login', 'Войдите, чтобы читать онлайн', 'btn primary')}</div><small>Код книги: ${esc(b.code)}</small></section></div>`;
}
export async function reader(id) {
  const [b, pdf] = await Promise.all([library.book(id), library.reading(id)]);
  const guide = ['guide', 'edition'].includes(pdf?.kind) ? pdf : null;
  const url = safeUrl(pdf?.url || '');
  const label =
    guide?.kind === 'edition'
      ? [guide.label, guide.language].filter(Boolean).join(' · ')
      : guide
        ? 'Путеводитель по книге'
        : 'PDF';
  const sourceLinks = (guide?.sources || [])
    .map(
      (s) =>
        `<a href="${safeUrl(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ↗</a>`,
    )
    .join(' · ');
  const toc = guide?.chapters || guide?.pages.map(([title], i) => ({ title, page: i + 1 }));
  const html = `<div class="reader-heading">${link('/books/' + id, '← К книге', 'text-link')}<h1>${esc(b.title)}</h1><p>${esc(b.author)} <span>· ${esc(label)}</span></p></div>
    ${guide?.kind === 'guide' ? '<p class="guide-hint">Здесь можно прочитать обзор и вопросы для обсуждения произведения.</p>' : ''}
    ${
      guide || url
        ? `<section class="reader-shell ${guide ? 'text-edition' : ''}" data-pdf="${url}" data-title="${esc(b.title)}" data-book="${esc(id)}" aria-label="Чтение книги">
      <div class="reader-toolbar">
        ${toc ? `<label class="chapter-label">Оглавление<select class="reader-toc">${toc.map((c) => `<option value="${Number(c.page)}">${esc(c.title)}</option>`).join('')}</select></label>` : ''}
        <div class="reader-controls"><button type="button" class="btn outline small" data-reader="prev" aria-label="Предыдущая страница">←</button><label class="sr-only" for="reader-page">Номер страницы</label><input id="reader-page" class="reader-page-input" type="number" min="1" value="1"><span class="reader-count">—</span><button type="button" class="btn outline small" data-reader="next" aria-label="Следующая страница">→</button></div>
        <div class="reader-controls"><button type="button" class="btn outline small" data-reader="out" aria-label="Уменьшить масштаб">−</button><span class="reader-zoom">100%</span><button type="button" class="btn outline small" data-reader="in" aria-label="Увеличить масштаб">+</button><button type="button" class="btn outline small" data-reader="fit">По ширине</button></div>
      </div>
      <progress class="reader-progress" value="0" max="1" aria-label="Положение в книге"></progress><p class="reader-status" role="status" aria-live="polite">Загрузка страницы…</p>
      <div class="reader-viewport" tabindex="0" aria-label="Страница чтения"><div class="reader-paper"></div></div>
      <div class="reader-bottom"><button type="button" class="btn outline small" data-reader="back">← Назад</button><span class="bottom-count" aria-live="polite"></span><button type="button" class="btn outline small" data-reader="forward">Дальше →</button></div>
    </section>`
        : empty('Текст пока недоступен')
    }
    <div class="edition-links">${sourceLinks}${url ? `<a href="${url}" download="book.pdf" target="_blank" rel="noopener">Скачать PDF ↗</a>` : ''}</div>`;
  return { html, guide };
}
const authParams = () =>
  new URLSearchParams(location.hash.includes('?') ? location.hash.split('?')[1] : location.search);
export function login() {
  const params = authParams();
  return `<section class="login-layout"><div class="login-intro"><span class="eyebrow">ВАШЕ ПРОСТРАНСТВО ЗНАНИЙ</span><h1>С возвращением<br><em>в Фолиант.</em></h1><p>Войдите, чтобы читать онлайн и управлять своими книгами.</p><img class="library-photo" src="${libraryPhoto}" alt=""></div><form id="login-form" class="panel form-panel"><span class="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span><h2>Вход в систему</h2><p class="muted">Введите данные, выданные библиотекой.</p>${field('Email', 'email', 'type="email" required autocomplete="username" placeholder="name@example.com"', params.get('email') || '')}${field('Пароль', 'password', 'type="password" required maxlength="128" autocomplete="current-password" placeholder="Ваш пароль"')}<div class="auth-options"><button class="text-link" type="button" data-action="toggle-password" aria-pressed="false">Показать пароль</button>${link('/forgot-password', 'Забыли пароль?', 'text-link')}</div><button class="btn primary" type="submit">Войти →</button><p class="muted auth-note">Нет аккаунта? Обратитесь к администратору библиотеки.</p><div class="form-message" role="alert"></div>${useMocks ? `<div class="demo-box"><strong>Демонстрационные аккаунты</strong><p>Войдите одним нажатием с исходными тестовыми данными. Если пароль изменён, введите новый вручную или сбросьте демоданные.</p><div class="actions"><button class="btn outline small" type="button" data-action="demo-student">Войти как студент</button><button class="btn outline small" type="button" data-action="demo-admin">Войти как администратор</button></div><button class="text-link" type="button" data-action="reset-demo">Сбросить демоданные</button></div>` : ''}</form></section>`;
}

export function recovery(reset = false) {
  const params = authParams();
  return `<section class="login-layout"><div class="login-intro"><span class="eyebrow">БЕЗОПАСНОСТЬ АККАУНТА</span><h1>Верните<br><em>доступ.</em></h1><p>Восстановление не позволяет войти без подтверждения личности.</p><img class="library-photo" src="${libraryPhoto}" alt=""></div><form id="${reset ? 'reset-form' : 'forgot-form'}" class="panel form-panel"><span class="eyebrow">ВОССТАНОВЛЕНИЕ ДОСТУПА</span><h2>${reset ? 'Новый пароль' : 'Забыли пароль?'}</h2><p class="muted">${reset ? 'Введите полученный одноразовый код и придумайте новый пароль.' : useMocks ? 'Используйте email студента, зарегистрированного в библиотеке. В локальной демоверсии письма не отправляются: код выдаёт администратор.' : 'Введите email, привязанный к вашему аккаунту. Если восстановление доступно, на него придут инструкции.'}</p>${field('Email', 'email', 'type="email" required autocomplete="email" maxlength="254"', params.get('email') || '')}${useMocks && !reset ? `<div class="demo-box recovery-help"><strong>Проверить на тестовом аккаунте</strong><p>${esc(demoAccounts.student.email)}</p><button type="button" class="btn outline small" data-action="demo-recovery">Использовать тестовый email</button><small>Для своего email сначала создайте аккаунт в разделе «Студенты» под администратором.</small></div>` : ''}${reset ? field('Одноразовый код', 'code', 'required maxlength="256" autocomplete="one-time-code"', params.get('token') || '') + field('Новый пароль', 'newPassword', 'type="password" required minlength="8" maxlength="128" autocomplete="new-password"') + field('Повторите пароль', 'confirmPassword', 'type="password" required minlength="8" maxlength="128" autocomplete="new-password"') : ''}<button class="btn primary" type="submit">${reset ? 'Сохранить новый пароль' : 'Запросить восстановление'}</button><div class="form-message" role="alert"></div><div class="recovery-next" hidden></div>${!reset ? link('/reset-password', 'У меня уже есть код', 'text-link') : ''}${link('/login', '← Вернуться ко входу', 'text-link')}</form></section>`;
}
