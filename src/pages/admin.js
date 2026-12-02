import { request, useMocks, availableBooks } from '../api/client.js';
import { heading, table, field, options, loanTable, link, cover } from '../components/ui.js';
import { esc, money } from '../utils/helpers.js';
export const adminFilters = { search: '', category: '', sort: 'new', page: 1 };
export const action = (name, id, label, cls = 'outline') =>
  `<button class="btn small ${cls}" data-action="${name}" data-id="${esc(id)}">${label}</button>`;
export async function dashboard() {
  const [s, loans] = await Promise.all([request('/admin/stats'), request('/loans')]);
  return `${heading('АДМИНИСТРИРОВАНИЕ', 'Обзор библиотеки', 'Основные показатели и последние выдачи.')}<div class="stats four">${[
    ['Всего книг', s.books, '▤'],
    ['Выдано сейчас', s.issued, '↔'],
    ['Должников', s.debtors, '!'],
    ['Неоплаченные штрафы', money(s.fines), 'сом'],
  ]
    .map(
      ([t, n, i]) =>
        `<div class="stat"><span class="stat-icon">${i}</span><small>${t}</small><strong>${n}</strong></div>`,
    )
    .join(
      '',
    )}</div><section class="panel"><div class="section-head"><h2>Активные выдачи</h2>${link('/admin/loans', 'Все выдачи →', 'text-link')}</div>${loanTable(loans.filter((l) => l.status !== 'RETURNED').slice(0, 5))}</section><section class="panel"><h2>Быстрые действия</h2><div class="actions">${link('/admin/books', 'Управлять книгами', 'btn primary')}${link('/admin/students', 'Управлять студентами', 'btn outline')}${link('/admin/loans', 'Выдать книгу', 'btn outline')}</div></section>`;
}
export async function adminBookResults() {
  const [r, cats] = await Promise.all([
    request('/books?' + new URLSearchParams({ ...adminFilters, size: 8 })),
    request('/categories'),
  ]);
  return (
    table(
      ['Книга', 'Категория', 'Копии', 'QR', 'Действия'],
      r.items.map((b) => [
        `<div class="table-book"><div class="mini-cover">${cover(b)}</div><div><strong>${esc(b.title)}</strong><small class="cell-sub">${esc(b.author)}</small></div></div>`,
        esc(cats.find((c) => c.id === b.categoryId)?.name),
        `${b.available} / ${b.copies}`,
        action('qr', b.id, 'QR-код'),
        `<div class="actions">${action('edit-book', b.id, 'Изменить')}${action('delete-book', b.id, 'Удалить', 'danger')}</div>`,
      ]),
    ) +
    `<div class="pagination">${Array.from({ length: Math.max(1, Math.ceil(r.total / 8)) }, (_, i) => action('admin-page', i + 1, i + 1, adminFilters.page === i + 1 ? 'primary' : 'outline')).join('')}</div>`
  );
}
export async function adminBooks() {
  const cats = await request('/categories');
  return `${heading('КАТАЛОГ', 'Управление книгами', 'Добавление, редактирование и QR-коды.')}<div class="filters"><label class="search"><span>⌕</span><input id="admin-search" aria-label="Поиск книг" placeholder="Поиск книг" value="${esc(adminFilters.search)}"></label><select id="admin-category" aria-label="Категория">${options(cats, adminFilters.category)}</select><select id="admin-sort" aria-label="Сортировка"><option value="new" ${adminFilters.sort === 'new' ? 'selected' : ''}>Сначала новые</option><option value="title" ${adminFilters.sort === 'title' ? 'selected' : ''}>По названию</option></select>${action('add-book', '', '+ Добавить книгу', 'primary')}</div><div class="panel" id="admin-book-results">${await adminBookResults()}</div>`;
}
export async function categories() {
  const cats = await request('/categories');
  return `${heading('КАТАЛОГ', 'Категории', 'Организация книжного фонда.')}<div class="section-head"><h2>Все категории</h2>${action('add-category', '', '+ Категория', 'primary')}</div><div class="panel">${table(
    ['Название', 'Действия'],
    cats.map((c) => [
      esc(c.name),
      `<div class="actions">${action('edit-category', c.id, 'Изменить')}${action('delete-category', c.id, 'Удалить', 'danger')}</div>`,
    ]),
  )}</div>`;
}
export async function students() {
  const s = await request('/students');
  return `${heading('ПОЛЬЗОВАТЕЛИ', 'Студенты', 'Управление аккаунтами и доступом.')}<div class="filters"><label class="search"><span>⌕</span><input id="student-search" aria-label="Поиск студентов" placeholder="ФИО, email или группа"></label>${action('add-student', '', '+ Добавить студента', 'primary')}${useMocks ? link('/admin/recovery', 'Восстановление доступа', 'btn outline') : ''}</div><section class="panel" id="student-results">${studentTable(s)}</section>`;
}
export const studentTable = (s) =>
  table(
    ['Студент', 'Email', 'Группа', 'Статус', 'Действия'],
    s.map((u) => [
      `<strong>${esc(u.name)}</strong>`,
      esc(u.email),
      esc(u.group),
      `<span class="status ${u.blocked ? 'red' : 'green'}"><i></i>${u.blocked ? 'Заблокирован' : 'Активен'}</span>`,
      `<div class="actions">${action('student-card', u.id, 'Карточка')}${action('block', u.id, u.blocked ? 'Разблокировать' : 'Блокировать', u.blocked ? 'outline' : 'danger')}</div>`,
    ]),
  );
export async function loans() {
  const [l, s, b] = await Promise.all([request('/loans'), request('/students'), availableBooks()]);
  return `${heading('ОПЕРАЦИИ', 'Выдачи и возвраты', 'Управляйте выдачами, возвратами и штрафами.')}<form id="issue-form" class="panel"><h2>Выдать книгу</h2><div class="issue-grid"><label class="field">Студент<input name="studentName" list="student-list" placeholder="Введите имя" required autocomplete="off"><datalist id="student-list">${s
    .filter((x) => !x.blocked)
    .map((x) => `<option value="${esc(x.name + ' · ' + x.email)}" data-id="${esc(x.id)}"></option>`)
    .join(
      '',
    )}</datalist><span class="error" data-error="studentName"></span></label><label class="field">Книга<select name="bookId" required>${options(
    b,
    '',
    'Выберите книгу',
  )}</select><span class="error" data-error="bookId"></span></label>${field('Срок в днях', 'days', 'type="number" min="1" required', '14')}<button class="btn primary" type="submit">Выдать</button></div><div class="form-message"></div></form><section class="panel"><h2>Активные выдачи</h2>${loanTable(
    l.filter((x) => x.status !== 'RETURNED'),
    false,
    true,
  )}</section><section class="panel"><h2>Должники и штрафы</h2>${loanTable(
    l.filter((x) => x.status === 'OVERDUE' || (x.fine > 0 && !x.paid)),
    false,
    true,
    'Должников нет',
  )}</section><section class="panel"><h2>История возвратов</h2>${loanTable(
    l.filter((x) => x.status === 'RETURNED'),
    false,
    true,
  )}</section>`;
}
export async function bookForm(id) {
  const cats = await request('/categories'),
    b = id ? await request('/books/' + id) : {};
  return `<form id="book-form" data-id="${esc(id || '')}">${field('Название', 'title', 'required', b.title)}${field('Автор', 'author', 'required', b.author)}<label class="field">Категория<select name="categoryId" required>${options(cats, b.categoryId, 'Выберите категорию')}</select><span class="error" data-error="categoryId"></span></label><label class="field">Описание<textarea name="description" required rows="3">${esc(b.description)}</textarea><span class="error" data-error="description"></span></label>${field('Количество копий', 'copies', 'type="number" min="1" required', b.copies || 1)}<label class="field">Обложка ${id ? '(необязательно)' : ''}<input type="file" name="cover" accept="image/png,image/jpeg,image/webp,image/gif" ${id ? '' : 'required'}><span class="error" data-error="cover"></span></label><label class="field">PDF ${id ? '(необязательно)' : ''}<input type="file" name="pdf" accept="application/pdf,.pdf" ${id ? '' : 'required'}><span class="error" data-error="pdf"></span></label><div class="form-message"></div><button class="btn primary" type="submit">Сохранить книгу</button></form>`;
}

export async function recoveryAdmin() {
  const tickets = await request('/admin/recovery');
  return `${heading('БЕЗОПАСНОСТЬ', 'Восстановление доступа', 'Демонстрационные заявки студентов. Перед выдачей кода проверьте личность студента лично.')}<section class="panel">${table(
    ['Студент', 'Email', 'Статус', 'Действия'],
    tickets.map((t) => [
      esc(t.name),
      esc(t.email),
      t.blocked ? 'Заблокирован' : t.status === 'PENDING' ? 'Ожидает проверки' : 'Код выдан',
      t.blocked
        ? '—'
        : t.status === 'PENDING'
          ? action('approve-recovery', t.id, 'Проверить личность')
          : action('show-recovery', t.id, 'Показать код'),
    ]),
    'Нет активных заявок',
  )}</section>`;
}
