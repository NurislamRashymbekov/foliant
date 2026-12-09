import demoAccounts from './mocks/accounts.json' with { type: 'json' };
import { library, accounts } from './api/library.js';
import { mountReader } from './components/reader.js';
import { storage } from './utils/helpers.js';
import { useMocks } from './api/client.js';
import { auth } from './store/auth.js';
import { currentPath, navigate, href } from './routes/router.js';
import { layout } from './layouts/layout.js';
import { link, field, loanTable } from './components/ui.js';
import {
  home,
  catalog,
  detail,
  reader,
  login,
  recovery,
  filters,
  catalogResults,
} from './pages/public.js';
import { profile } from './pages/student.js';
import {
  dashboard,
  adminBooks,
  adminBookResults,
  adminFilters,
  categories,
  students,
  studentTable,
  loans,
  bookForm,
  recoveryAdmin,
} from './pages/admin.js';
import { esc, readFile, money } from './utils/helpers.js';
import { QRCode } from './vendor/qr.js';
const app = document.querySelector('#app'),
  modal = document.querySelector('#modal');
let disposeReader = () => {},
  renderId = 0,
  searchTimer,
  toastTimer,
  resultId = 0;
function toast(message, error = false) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.className = 'show ' + (error ? 'error-toast' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = ''), 4000);
}
function errorPage(code) {
  return `<section class="error-page"><span class="eyebrow">ФОЛИАНТ / ${code}</span><h1>${code}</h1><h2>${code === 403 ? 'Нет доступа' : 'Страница не найдена'}</h2><p>Проверьте адрес или вернитесь на главную.</p>${link('/', 'На главную', 'btn primary')}</section>`;
}
async function render() {
  disposeReader();
  disposeReader = () => {};
  const id = ++renderId,
    path = currentPath(),
    u = auth.user;
  clearTimeout(searchTimer);
  modal.close();
  if ((path.startsWith('/admin') || path === '/profile' || /\/read$/.test(path)) && !u) {
    navigate('/login');
    return;
  }
  if (['/login', '/forgot-password', '/reset-password'].includes(path) && u) {
    navigate(u.role === 'ADMIN' ? '/admin' : '/profile');
    return;
  }
  app.innerHTML = layout('<div class="loading"><span></span> Загружаем…</div>', path);
  let html, guide;
  try {
    if (
      (path.startsWith('/admin') && u.role !== 'ADMIN') ||
      ((path === '/profile' || /\/read$/.test(path)) && u?.role !== 'STUDENT')
    )
      html = errorPage(403);
    else if (path === '/403') html = errorPage(403);
    else if (path === '/') html = await home();
    else if (path === '/books') html = await catalog();
    else if (path === '/login') html = login();
    else if (path === '/forgot-password') html = recovery();
    else if (path === '/reset-password') html = recovery(true);
    else if (path === '/profile') html = await profile();
    else if (path === '/admin') html = await dashboard();
    else if (path === '/admin/books') html = await adminBooks();
    else if (path === '/admin/categories') html = await categories();
    else if (path === '/admin/students') html = await students();
    else if (path === '/admin/recovery' && useMocks) html = await recoveryAdmin();
    else if (path === '/admin/loans') html = await loans();
    else if (/^\/books\/qr\/[^/]+$/.test(path)) html = await detail(path.split('/')[3], true);
    else if (/^\/books\/[^/]+\/read$/.test(path))
      ({ html, guide } = await reader(path.split('/')[2]));
    else if (/^\/books\/[^/]+$/.test(path)) html = await detail(path.split('/')[2]);
    else html = errorPage(404);
  } catch (e) {
    html =
      e.status === 404 || e.status === 403
        ? errorPage(e.status)
        : `<section class="panel"><h2>Не удалось загрузить страницу</h2><p>${esc(e.message)}</p><button class="btn primary" data-action="retry">Повторить</button></section>`;
  }
  if (id === renderId) {
    app.innerHTML = layout(html, path);
    disposeReader = mountReader(app.querySelector('.reader-shell'), guide);
    window.scrollTo(0, 0);
  }
}
window.addEventListener('foliant-route', render);
window.addEventListener('popstate', render);
window.addEventListener('hashchange', render);
window.addEventListener('foliant-expired', () => {
  auth.clear();
  navigate('/login');
  toast('Сессия истекла', true);
});
function openModal(title, body) {
  modal.innerHTML = `<div class="modal-head"><h2>${title}</h2><button class="icon-button" data-action="close" aria-label="Закрыть">×</button></div>${body}`;
  if (!modal.open) modal.showModal();
}
function showRecoveryCode(code) {
  openModal(
    'Одноразовый код',
    `<p>Передайте его проверенному студенту. Код можно использовать только один раз, в течение 15 минут.</p><code class="reset-code">${esc(code)}</code><p class="muted">Студент вводит код на странице восстановления.</p><button class="btn outline" data-action="close" type="button">Закрыть</button>`,
  );
}
function confirmAction(title, text, fn) {
  openModal(
    title,
    `<p>${esc(text)}</p><div class="actions"><button class="btn outline" data-action="close">Отмена</button><button class="btn primary" id="confirm-action">Подтвердить</button></div><div class="form-message"></div>`,
  );
  document.querySelector('#confirm-action').onclick = async (e) => {
    e.target.disabled = true;
    try {
      const message = await fn();
      modal.close();
      toast(typeof message === 'string' ? message : 'Изменения сохранены');
      await render();
    } catch (err) {
      modal.querySelector('.form-message').textContent = err.message;
      e.target.disabled = false;
    }
  };
}
async function updateResults(kind) {
  const token = ++resultId,
    path = currentPath(),
    selector =
      kind === 'catalog'
        ? '#catalog-results'
        : kind === 'admin'
          ? '#admin-book-results'
          : '#student-results';
  try {
    let html;
    if (kind === 'catalog') html = await catalogResults();
    else if (kind === 'admin') html = await adminBookResults();
    else {
      const q = document.querySelector('#student-search').value.toLowerCase();
      html = studentTable(
        (await library.students()).filter((s) =>
          (s.name + ' ' + s.email + ' ' + s.group).toLowerCase().includes(q),
        ),
      );
    }
    if (token === resultId && path === currentPath() && document.querySelector(selector))
      document.querySelector(selector).innerHTML = html;
  } catch (e) {
    toast(e.message, true);
  }
}
function qrSvg(value) {
  const qr = new QRCode(-1, 1);
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount(),
    size = n + 8;
  let d = '';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="240" height="240" role="img" aria-label="QR-код книги" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="white"/><path d="${d}" fill="black"/></svg>`;
}
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-route]');
  if (a && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    if (a.classList.contains('all-books'))
      Object.assign(filters, { search: '', category: '', format: '', page: 1 });
    navigate(a.dataset.route);
    return;
  }
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const { action, id } = b.dataset;
  try {
    switch (action) {
      case 'menu':
        b.setAttribute(
          'aria-expanded',
          document.querySelector('#top-nav').classList.toggle('open'),
        );
        break;
      case 'logout':
        try {
          if (useMocks) await accounts.logout();
        } finally {
          auth.clear();
        }
        navigate('/');
        toast('Вы вышли из системы');
        break;
      case 'toggle-password': {
        const input = document.querySelector('#login-form [name="password"]');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        b.textContent = show ? 'Скрыть пароль' : 'Показать пароль';
        b.setAttribute('aria-pressed', String(show));
        break;
      }
      case 'approve-recovery': {
        openModal(
          'Проверка личности',
          `<p>Убедитесь лично, что заявку подал владелец аккаунта. Передайте код только ему. Код действует 15 минут.</p><form id="approve-recovery-form" data-id="${esc(id)}"><label class="verify-check"><input type="checkbox" name="verified" required> Я проверил личность студента</label><button class="btn primary" type="submit">Выдать одноразовый код</button><div class="form-message" role="alert"></div></form>`,
        );
        break;
      }
      case 'show-recovery': {
        const t = (await accounts.recoveryRequests()).find((t) => t.id === id);
        if (!t?.code || t.blocked) throw new Error('Код недоступен');
        showRecoveryCode(t.code);
        break;
      }
      case 'close':
        modal.close();
        break;
      case 'retry':
        render();
        break;
      case 'demo-recovery': {
        const form = document.querySelector('#forgot-form');
        form.elements.email.value = demoAccounts.student.email;
        form.querySelector('.form-message').textContent = '';
        form.querySelector('.recovery-next').hidden = true;
        break;
      }
      case 'demo-student':
      case 'demo-admin': {
        if (!useMocks) break;
        const form = document.querySelector('#login-form');
        if (pendingForms.has(form)) break;
        const demo = action === 'demo-admin' ? demoAccounts.admin : demoAccounts.student;
        form.elements.email.value = demo.email;
        form.elements.password.value = demo.password;
        await submitForm(form);
        break;
      }
      case 'reset-demo':
        if (useMocks)
          confirmAction(
            'Сбросить демоданные?',
            'Все изменения книг, студентов, выдач и паролей в локальной демоверсии будут удалены. Исходные тестовые аккаунты будут восстановлены.',
            async () => {
              const { resetDemo } = await import('./mocks/db.js');
              auth.clear();
              resetDemo();
            },
          );
        break;
      case 'page':
        filters.page = Number(id);
        updateResults('catalog');
        break;
      case 'admin-page':
        adminFilters.page = Number(id);
        updateResults('admin');
        break;
      case 'add-book':
      case 'edit-book':
        openModal(id ? 'Редактировать книгу' : 'Новая книга', await bookForm(id));
        break;
      case 'delete-book':
        confirmAction('Удалить книгу?', 'Это действие нельзя отменить.', () =>
          library.deleteBook(id),
        );
        break;
      case 'add-category':
      case 'edit-category': {
        const cat = id ? (await library.categories()).find((x) => x.id === id) : {};
        openModal(
          id ? 'Редактировать категорию' : 'Новая категория',
          `<form id="category-form" data-id="${esc(id)}">${field('Название', 'name', 'required', cat.name)}<button class="btn primary">Сохранить</button><div class="form-message"></div></form>`,
        );
        break;
      }
      case 'delete-category':
        confirmAction('Удалить категорию?', 'Категория будет удалена, если в ней нет книг.', () =>
          library.deleteCategory(id),
        );
        break;
      case 'add-student':
        openModal(
          'Новый студент',
          `<form id="student-form">${field('ФИО', 'name', 'required')}${field('Email', 'email', 'type="email" required')}${field('Группа', 'group', 'required')}${field('Временный пароль', 'password', 'type="password" required minlength="8"')}<button class="btn primary">Создать</button><div class="form-message"></div></form>`,
        );
        break;
      case 'block': {
        const s = (await library.students()).find((x) => x.id === id);
        confirmAction(
          s.blocked ? 'Разблокировать студента?' : 'Заблокировать студента?',
          s.name,
          () => library.setBlocked(id, !s.blocked),
        );
        break;
      }
      case 'student-card': {
        const s = await library.student(id);
        openModal(
          esc(s.user.name),
          `<p>${esc(s.user.email)} · ${esc(s.user.group)}</p><h3>Книги на руках</h3>${loanTable(
            s.loans.filter((x) => x.status !== 'RETURNED'),
            true,
          )}<h3>История</h3>${loanTable(
            s.loans.filter((x) => x.status === 'RETURNED'),
            true,
          )}`,
        );
        break;
      }
      case 'return':
        confirmAction(
          'Принять возврат?',
          'Книга будет отмечена как возвращённая. Штраф рассчитает сервер.',
          async () => {
            const returned = await library.returnLoan(id);
            return returned?.fine != null
              ? 'Книга возвращена. Штраф: ' + money(returned.fine)
              : 'Книга возвращена. Сумма штрафа указана в истории возвратов.';
          },
        );
        break;
      case 'pay':
        confirmAction('Подтвердить оплату?', 'Штраф будет отмечен как оплаченный.', () =>
          library.payFine(id),
        );
        break;
      case 'qr': {
        const book = await library.book(id),
          url = new URL(href('/books/qr/' + book.code), location.href).href,
          svg = qrSvg(url);
        openModal(
          'QR-код книги',
          `<div class="qr-wrap">${svg}<strong>${esc(book.title)}</strong><small>${esc(book.code)}</small><p class="muted">${location.protocol === 'file:' ? 'Локальный адрес; для QR с телефона нужен опубликованный сайт.' : 'QR ведёт на публичную страницу книги.'}</p></div><div class="actions"><button class="btn primary" id="download-qr">Скачать SVG</button><button class="btn outline" id="print-qr">Печать</button>${link('/books/qr/' + book.code, 'Открыть страницу', 'btn outline')}</div>`,
        );
        document.querySelector('#download-qr').onclick = () =>
          download(book.code + '.svg', svg, 'image/svg+xml');
        document.querySelector('#print-qr').onclick = () => window.print();
        break;
      }
    }
  } catch (err) {
    toast(err.message, true);
  }
});
document.addEventListener('input', (e) => {
  let kind;
  switch (e.target.id) {
    case 'book-search':
      filters.search = e.target.value;
      filters.page = 1;
      kind = 'catalog';
      break;
    case 'admin-search':
      adminFilters.search = e.target.value;
      adminFilters.page = 1;
      kind = 'admin';
      break;
    case 'student-search':
      kind = 'students';
      break;
  }
  if (kind) {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => updateResults(kind), 350);
  }
  if (e.target.name) {
    const err = e.target.closest('form')?.querySelector(`[data-error="${e.target.name}"]`);
    if (err) err.textContent = '';
  }
});
document.addEventListener('change', (e) => {
  const map = {
    'book-category': [filters, 'category', 'catalog'],
    'book-format': [filters, 'format', 'catalog'],
    'book-sort': [filters, 'sort', 'catalog'],
    'admin-category': [adminFilters, 'category', 'admin'],
    'admin-sort': [adminFilters, 'sort', 'admin'],
  };
  const m = map[e.target.id];
  if (m) {
    m[0][m[1]] = e.target.value;
    m[0].page = 1;
    updateResults(m[2]);
  }
});
function fieldError(form, name, message) {
  const el = form.querySelector(`[data-error="${name}"]`);
  if (el) el.textContent = message;
  throw new Error(message);
}
document.addEventListener(
  'invalid',
  (e) => {
    const err = e.target.closest('form')?.querySelector(`[data-error="${e.target.name}"]`);
    if (err) err.textContent = e.target.validationMessage;
  },
  true,
);
// Explicit in-page dispatch works even when a preview iframe denies native form submission.
const pendingForms = new WeakSet();
document.addEventListener('click', (e) => {
  const b = e.target.closest('button,input[type=submit]');
  if (!b || b.type !== 'submit' || !b.form?.id) return;
  e.preventDefault();
  if (!b.disabled) void submitForm(b.form);
});
document.addEventListener('keydown', (e) => {
  if (
    e.key !== 'Enter' ||
    e.isComposing ||
    e.defaultPrevented ||
    !(e.target instanceof HTMLInputElement) ||
    !e.target.form?.id ||
    ['button', 'submit', 'checkbox', 'radio', 'file'].includes(e.target.type)
  )
    return;
  e.preventDefault();
  void submitForm(e.target.form);
});
document.addEventListener('submit', (e) => {
  if (!e.target.id) return;
  e.preventDefault();
  void submitForm(e.target);
});
async function submitForm(form) {
  if (pendingForms.has(form) || !form.reportValidity()) return;
  if (form.id === 'home-search') {
    Object.assign(filters, {
      search: form.elements.query.value.trim(),
      category: '',
      format: '',
      page: 1,
    });
    navigate('/books');
    return;
  }
  pendingForms.add(form);
  const button = form.querySelector('[type="submit"],button:not([type])'),
    message = form.querySelector('.form-message'),
    data = Object.fromEntries(new FormData(form));
  if (button) button.disabled = true;
  if (message) {
    message.textContent = '';
    message.classList.remove('success-message');
  }
  try {
    for (const [k, v] of Object.entries(data))
      if (typeof v === 'string' && form.elements[k]?.type !== 'password' && k !== 'password') {
        data[k] = v.trim();
        if (form.elements[k]?.required && !data[k]) fieldError(form, k, 'Заполните поле');
      }
    if (form.id === 'forgot-form') {
      const next = form.querySelector('.recovery-next');
      next.hidden = true;
      const result = await accounts.forgotPassword({ email: data.email });
      message.textContent = useMocks
        ? result.status === 'CREATED'
          ? 'Заявка создана.'
          : result.status === 'APPROVED'
            ? 'Код уже выдан администратором.'
            : 'Заявка уже ожидает проверки.'
        : 'Если аккаунт существует, инструкции будут отправлены на email.';
      message.classList.add('success-message');
      if (useMocks) {
        const email = encodeURIComponent(data.email);
        next.innerHTML = `<strong>Что дальше?</strong><p>1. Войдите как администратор в этой же вкладке, откройте заявку и получите код после проверки личности.</p>${link('/login?email=' + encodeURIComponent(demoAccounts.admin.email) + '&next=recovery', 'Перейти к администратору', 'btn outline small')}<p>2. Выйдите из аккаунта администратора и вернитесь сюда с кодом.</p>${link('/reset-password?email=' + email, 'Ввести полученный код', 'btn outline small')}`;
        next.hidden = false;
      }
      return;
    }
    if (form.id === 'reset-form') {
      if (data.newPassword !== data.confirmPassword)
        fieldError(form, 'confirmPassword', 'Пароли не совпадают');
      await accounts.resetPassword({
        email: data.email,
        code: data.code,
        newPassword: data.newPassword,
      });
      auth.clear();
      navigate('/login?email=' + encodeURIComponent(data.email));
      toast('Пароль обновлён. Войдите с новым паролем.');
      return;
    }
    if (form.id === 'approve-recovery-form') {
      const result = await accounts.approveRecovery(form.dataset.id, {
        identityVerified: form.elements.verified.checked,
      });
      await render();
      showRecoveryCode(result.code);
      return;
    }
    if (form.id === 'login-form') {
      const res = await accounts.login(data);
      auth.set(res);
      toast('Вход выполнен');
      const params = new URLSearchParams(
        location.hash.includes('?') ? location.hash.split('?')[1] : location.search,
      );
      navigate(
        res.user.role === 'ADMIN'
          ? useMocks && params.get('next') === 'recovery'
            ? '/admin/recovery'
            : '/admin'
          : '/profile',
      );
      return;
    }
    if (form.id === 'password-form') {
      if (data.newPassword !== data.confirmPassword)
        fieldError(form, 'confirmPassword', 'Пароли не совпадают');
      await accounts.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      auth.clear();
      navigate('/login');
      toast('Пароль изменён. Войдите заново.');
      return;
    }
    if (form.id === 'book-form') {
      const id = form.dataset.id;
      data.copies = Number(data.copies);
      const cover = data.cover,
        pdf = data.pdf;
      if (cover.size && !/^image\/(png|jpeg|webp|gif)$/.test(cover.type))
        fieldError(form, 'cover', 'Выберите изображение PNG, JPEG, WebP или GIF');
      if (pdf.size && pdf.type !== 'application/pdf') fieldError(form, 'pdf', 'Выберите PDF-файл');
      if (useMocks) {
        if (cover.size) data.cover = await readFile(cover);
        else delete data.cover;
        if (pdf.size) data.pdf = await readFile(pdf);
        else delete data.pdf;
        await library.saveBook(id, data);
      } else {
        const body = new FormData(form);
        if (!cover.size) body.delete('cover');
        if (!pdf.size) body.delete('pdf');
        await library.saveBook(id, body);
      }
      toast(id ? 'Книга обновлена' : 'Книга успешно добавлена');
    }
    if (form.id === 'category-form') await library.saveCategory(form.dataset.id, data);
    if (form.id === 'student-form') await library.createStudent(data);
    if (form.id === 'issue-form') {
      const option = [...document.querySelectorAll('#student-list option')].find(
        (x) => x.value === data.studentName,
      );
      if (!option) fieldError(form, 'studentName', 'Выберите студента из списка');
      await library.issue({
        studentId: option.dataset.id,
        bookId: data.bookId,
        days: Number(data.days),
      });
      toast('Книга выдана');
    }
    modal.close();
    if (form.id !== 'book-form' && form.id !== 'issue-form') toast('Изменения сохранены');
    await render();
  } catch (err) {
    if (message) message.textContent = err.message;
    toast(err.message, true);
  } finally {
    pendingForms.delete(form);
    if (button) button.disabled = false;
  }
}
(async () => {
  if (storage.getItem('foliant-token')) {
    try {
      auth.user = await accounts.me();
    } catch {
      auth.clear();
    }
  }
  await render();
})();
