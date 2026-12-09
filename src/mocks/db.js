import demoAccounts from './accounts.json' with { type: 'json' };
import { daysFromNow, uid, today, storage } from '../utils/helpers.js';
import { samplePdf } from './sample.js';
import { readingGuide } from './reading.js';
import { editionInfo, fullEdition } from './editions.js';
const KEY = 'foliant-db-v1';
const seed = () => ({
  collectionVersion: 3,
  categories: [
    { id: 'c1', name: 'Художественная литература' },
    { id: 'c2', name: 'Наука и технологии' },
    { id: 'c3', name: 'История' },
    { id: 'c4', name: 'Саморазвитие' },
  ],
  books: [
    [
      'b1',
      'Маленький принц',
      'Антуан де Сент-Экзюпери',
      'c1',
      'История о путешествии, дружбе и ответственности.',
      'sand',
      6,
      5,
    ],
    [
      'b2',
      'Атомные привычки',
      'Джеймс Клир',
      'c4',
      'О небольших изменениях и устойчивых привычках.',
      'rust',
      4,
      3,
    ],
    [
      'b3',
      'Чистый код',
      'Роберт Мартин',
      'c2',
      'Принципы понятного и поддерживаемого программного кода.',
      'forest',
      5,
      4,
    ],
    [
      'b4',
      'Белый пароход',
      'Чингиз Айтматов',
      'c1',
      'Повесть о мире ребёнка и силе воображения.',
      'blue',
      3,
      3,
    ],
    [
      'b5',
      'Краткая история времени',
      'Стивен Хокинг',
      'c2',
      'Введение в вопросы устройства Вселенной.',
      'navy',
      3,
      2,
    ],
    [
      'b6',
      'Джамиля',
      'Чингиз Айтматов',
      'c1',
      'Повесть о свободе выбора и человеческих чувствах.',
      'rose',
      5,
      5,
    ],
    [
      'b7',
      'История Кыргызстана',
      'Учебное издание',
      'c3',
      'Обзор исторических периодов Кыргызстана.',
      'ochre',
      4,
      4,
    ],
    [
      'b8',
      'Введение в JavaScript',
      'Учебное издание',
      'c2',
      'Основы языка и программирования для начинающих.',
      'teal',
      5,
      5,
    ],
    [
      'b9',
      'Гордость и предубеждение',
      'Джейн Остин',
      'c1',
      'Классический роман о взаимоотношениях и обществе.',
      'plum',
      2,
      2,
    ],
    [
      'b10',
      'Дюна',
      'Фрэнк Герберт',
      'c1',
      'Научно-фантастический роман о планете Арракис, власти и природе.',
      'ochre',
      5,
      5,
    ],
    [
      'b11',
      'Мастер и Маргарита',
      'Михаил Булгаков',
      'c1',
      'Роман, соединяющий сатиру, фантастику и размышления о свободе.',
      'plum',
      4,
      4,
    ],
    [
      'b12',
      '1984',
      'Джордж Оруэлл',
      'c1',
      'Антиутопия о контроле общества, языке и свободе мысли.',
      'rust',
      3,
      3,
    ],
    [
      'b13',
      'Хоббит',
      'Дж. Р. Р. Толкин',
      'c1',
      'Приключения Бильбо Бэггинса в мире Средиземья.',
      'forest',
      5,
      5,
    ],
    [
      'b14',
      'Думай медленно… решай быстро',
      'Даниэль Канеман',
      'c4',
      'О двух способах мышления и том, как люди принимают решения.',
      'blue',
      4,
      4,
    ],
    [
      'b15',
      'Космос',
      'Карл Саган',
      'c2',
      'Путешествие по истории науки, звёздам и планетам.',
      'navy',
      4,
      4,
    ],
    [
      'b16',
      'Sapiens. Краткая история человечества',
      'Юваль Ной Харари',
      'c3',
      'Обзор развития человеческих обществ и культуры.',
      'sand',
      5,
      5,
    ],
    [
      'b17',
      'Грокаем алгоритмы',
      'Адитья Бхаргава',
      'c2',
      'Иллюстрированное введение в алгоритмы и структуры данных.',
      'teal',
      6,
      6,
    ],
    [
      'b18',
      'Первый учитель',
      'Чингиз Айтматов',
      'c1',
      'Повесть о силе образования, надежде и переменах.',
      'rose',
      5,
      5,
    ],
    [
      'b19',
      'Вокруг света за 80 дней',
      'Жюль Верн',
      'c1',
      'Приключенческий роман о необычном кругосветном путешествии.',
      'navy',
      4,
      4,
    ],
    [
      'b20',
      'Пиковая дама',
      'Александр Пушкин',
      'c1',
      'Три карты, один секрет и игрок, уверенный, что сумел обмануть случай. Повесть в шести главах с заключением.',
      'rust',
      4,
      4,
    ],
  ].map(([id, title, author, categoryId, description, color, copies, available], i) => ({
    id,
    title,
    author,
    categoryId,
    description,
    color,
    copies,
    available,
    code: 'FOL-' + (1001 + i),
    createdAt: daysFromNow(i < 9 ? -i - 10 : 9 - i),
    pdf: samplePdf,
  })),
  students: [
    {
      id: 's1',
      name: 'Айдана Токтосунова',
      email: demoAccounts.student.email,
      group: 'ИТ-21',
      password: demoAccounts.student.password,
      role: 'STUDENT',
      blocked: false,
    },
    {
      id: 's2',
      name: 'Бекжан Асанов',
      email: 'bekjan@foliant.demo',
      group: 'ИТ-22',
      password: demoAccounts.student.password,
      role: 'STUDENT',
      blocked: false,
    },
    {
      id: 's3',
      name: 'Алина Осмонова',
      email: 'alina@foliant.demo',
      group: 'ЭК-11',
      password: demoAccounts.student.password,
      role: 'STUDENT',
      blocked: true,
    },
  ],
  loans: [
    {
      id: 'l1',
      studentId: 's1',
      bookId: 'b1',
      issuedAt: daysFromNow(-8),
      dueAt: daysFromNow(6),
      status: 'ACTIVE',
      fine: 0,
      paid: false,
    },
    {
      id: 'l2',
      studentId: 's1',
      bookId: 'b3',
      issuedAt: daysFromNow(-12),
      dueAt: daysFromNow(2),
      status: 'DUE_SOON',
      fine: 0,
      paid: false,
    },
    {
      id: 'l3',
      studentId: 's2',
      bookId: 'b2',
      issuedAt: daysFromNow(-17),
      dueAt: daysFromNow(-3),
      status: 'OVERDUE',
      fine: 30,
      paid: false,
    },
    {
      id: 'l4',
      studentId: 's2',
      bookId: 'b5',
      issuedAt: daysFromNow(-2),
      dueAt: daysFromNow(12),
      status: 'ACTIVE',
      fine: 0,
      paid: false,
    },
    {
      id: 'l5',
      studentId: 's1',
      bookId: 'b6',
      issuedAt: daysFromNow(-30),
      dueAt: daysFromNow(-16),
      returnedAt: daysFromNow(-18),
      status: 'RETURNED',
      fine: 0,
      paid: true,
    },
  ],
});
let db;
try {
  db = JSON.parse(storage.getItem(KEY)) || seed();
} catch {
  db = seed();
}
const save = () => storage.setItem(KEY, JSON.stringify(db));
// Upgrade older local catalogs once, without resetting passwords, loans or edits.
function upgradeCollection() {
  if (db.collectionVersion >= 3) return;
  const fresh = seed();
  for (const b of fresh.books.slice(db.collectionVersion === 2 ? 19 : 9)) {
    if (!db.books.some((old) => old.id === b.id || old.code === b.code)) {
      if (!db.categories.some((c) => c.id === b.categoryId)) {
        const c = fresh.categories.find((c) => c.id === b.categoryId);
        db.categories.push(c);
      }
      db.books.push(b);
    }
  }
  db.collectionVersion = 3;
  save();
}
upgradeCollection();
export function resetDemo() {
  db = seed();
  db.sessions = {};
  db.recovery = [];
  db.loginAttempts = {};
  save();
}
const error = (message, status = 400) => {
  throw Object.assign(new Error(message), { status });
};
const find = (arr, id) => arr.find((x) => x.id === id) || error('Запись не найдена', 404);
function readingInfo(b) {
  if (b.pdf && b.pdf !== samplePdf) return { format: 'pdf', label: 'PDF' };
  return (
    editionInfo(b.id) || (readingGuide(b.id) ? { format: 'guide', label: 'Путеводитель' } : null)
  );
}
const publicBook = ({ pdf, ...b }) => ({ ...b, reading: readingInfo({ ...b, pdf }) });
const publicStudent = ({ password: _password, ...s }) => s;
db.sessions ||= {};
db.recovery ||= [];
db.loginAttempts ||= {};
const admin = {
  id: 'admin',
  name: 'Администратор',
  email: demoAccounts.admin.email,
  role: 'ADMIN',
};
const emailOf = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase();
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validPassword = (value) =>
  typeof value === 'string' && value.length >= 8 && value.length <= 128 && /\S/.test(value);
const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('');
function account(email) {
  return email === admin.email ? admin : db.students.find((s) => emailOf(s.email) === email);
}
function user() {
  const token = storage.getItem('foliant-token') || '',
    session = Object.hasOwn(db.sessions, token) ? db.sessions[token] : null;
  if (!session || session.expires <= Date.now()) return null;
  return session.id === admin.id
    ? admin
    : db.students.find((s) => s.id === session.id && !s.blocked);
}
function revoke(id) {
  for (const [token, s] of Object.entries(db.sessions)) if (s.id === id) delete db.sessions[token];
}
function startSession(u) {
  const token = 'demo-' + randomCode();
  db.sessions[token] = { id: u.id, expires: Date.now() + 8 * 3600000 };
  save();
  return { token, user: u.role === 'ADMIN' ? admin : publicStudent(u) };
}
function requireRole(role) {
  const u = user();
  if (!u) error('Сессия истекла', 401);
  if (role && u.role !== role) error('Нет доступа', 403);
  return u;
}
// This module simulates server-side business rules, not UI calculations.
function refresh() {
  for (const l of db.loans) {
    if (l.status === 'RETURNED') continue;
    const days = Math.round((new Date(l.dueAt) - new Date(today())) / 86400000);
    l.status = days < 0 ? 'OVERDUE' : days <= 3 ? 'DUE_SOON' : 'ACTIVE';
    l.fine = Math.max(0, -days) * 10;
  }
}
const expand = (l) => ({
  ...l,
  bookTitle: db.books.find((b) => b.id === l.bookId)?.title || 'Удалённая книга',
  studentName: db.students.find((s) => s.id === l.studentId)?.name || 'Студент',
});
export async function mockRequest(path, method = 'GET', body = {}) {
  await new Promise((r) => setTimeout(r, 110));
  try {
    const latest = JSON.parse(storage.getItem(KEY));
    if (latest) {
      db = latest;
      upgradeCollection();
      db.sessions ||= {};
      db.recovery ||= [];
      db.loginAttempts ||= {};
    }
  } catch {}
  refresh();
  const [route, query = ''] = path.split('?'),
    p = route.split('/').filter(Boolean),
    id = p[1],
    q = new URLSearchParams(query);
  if (route === '/auth/login' && method === 'POST') {
    const email = emailOf(body.email),
      password = body.password;
    if (!validEmail(email) || typeof password !== 'string' || !password || password.length > 128)
      error('Введите корректный email и пароль');
    const key = 'email:' + email,
      now = Date.now();
    let attempt = Object.hasOwn(db.loginAttempts, key) ? db.loginAttempts[key] : null;
    if (attempt?.until > now && attempt.count >= 5)
      error('Слишком много попыток. Повторите через 5 минут.', 429);
    if (!attempt || attempt.until <= now) attempt = { count: 0, until: now + 300000 };
    const u = account(email);
    if (!u || password !== (u.role === 'ADMIN' ? demoAccounts.admin.password : u.password)) {
      attempt.count++;
      db.loginAttempts[key] = attempt;
      save();
      error('Неверный логин или пароль', 401);
    }
    if (u.blocked) error('Ваш аккаунт заблокирован, обратитесь в библиотеку', 403);
    delete db.loginAttempts[key];
    return startSession(u);
  }
  if (route === '/auth/logout' && method === 'POST') {
    delete db.sessions[storage.getItem('foliant-token')];
    save();
    return {};
  }
  if (route === '/auth/forgot-password' && method === 'POST') {
    const email = emailOf(body.email);
    if (!validEmail(email)) error('Введите корректный email');
    const u = account(email);
    // Explicit status is for the local demo only; production must not disclose account existence.
    if (!u)
      error(
        'В демобазе нет такого аккаунта. Используйте тестовый email или попросите администратора добавить студента.',
      );
    if (u.role === 'ADMIN') error('Для администратора восстановление выполняет владелец системы.');
    if (u.blocked) error('Аккаунт заблокирован. Обратитесь к библиотекарю.');
    const existing = db.recovery.find(
      (x) =>
        x.userId === u.id && ['PENDING', 'APPROVED'].includes(x.status) && x.expires > Date.now(),
    );
    if (existing) return { status: existing.status };
    db.recovery.push({
      id: uid(),
      userId: u.id,
      status: 'PENDING',
      expires: Date.now() + 86400000,
      attempts: 0,
    });
    save();
    return { status: 'CREATED' };
  }
  if (route === '/auth/reset-password' && method === 'POST') {
    const email = emailOf(body.email),
      code = String(body.code ?? '').trim();
    if (!validEmail(email) || !validPassword(body.newPassword) || !code || code.length > 256)
      error('Проверьте email, код и новый пароль');
    const u = account(email),
      ticket =
        u?.role === 'STUDENT' && !u.blocked
          ? db.recovery.find(
              (x) => x.userId === u.id && x.status === 'APPROVED' && x.expires > Date.now(),
            )
          : null;
    if (!ticket) error('Код неверен, истёк или уже использован');
    if (ticket.code !== code) {
      ticket.attempts++;
      if (ticket.attempts >= 5) {
        ticket.status = 'CANCELLED';
        delete ticket.code;
      }
      save();
      error('Код неверен, истёк или уже использован');
    }
    u.password = body.newPassword;
    ticket.status = 'USED';
    delete ticket.code;
    revoke(u.id);
    delete db.loginAttempts['email:' + email];
    save();
    return {};
  }
  if (route === '/admin/recovery' && method === 'GET') {
    requireRole('ADMIN');
    return db.recovery
      .filter((x) => ['PENDING', 'APPROVED'].includes(x.status) && x.expires > Date.now())
      .map((x) => {
        const u = db.students.find((s) => s.id === x.userId);
        return { ...x, name: u?.name, email: u?.email, blocked: u?.blocked };
      });
  }
  if (p[0] === 'admin' && p[1] === 'recovery' && p[2] && method === 'POST') {
    requireRole('ADMIN');
    const t = find(db.recovery, p[2]),
      u = find(db.students, t.userId);
    if (t.status !== 'PENDING' || t.expires <= Date.now() || u.blocked) error('Заявка недоступна');
    if (body.identityVerified !== true) error('Сначала подтвердите личность студента');
    t.status = 'APPROVED';
    t.code = randomCode();
    t.expires = Date.now() + 15 * 60000;
    save();
    return { code: t.code };
  }
  if (route === '/auth/me') {
    const u = requireRole();
    return u.role === 'ADMIN' ? u : publicStudent(u);
  }
  if (route === '/auth/password' && method === 'POST') {
    const u = requireRole('STUDENT');
    if (u.password !== body.currentPassword) error('Неверный текущий пароль');
    if (!validPassword(body.newPassword)) error('Пароль должен содержать от 8 до 128 символов');
    u.password = body.newPassword;
    for (const t of db.recovery)
      if (t.userId === u.id && ['PENDING', 'APPROVED'].includes(t.status)) {
        t.status = 'CANCELLED';
        delete t.code;
      }
    revoke(u.id);
    save();
    return {};
  }
  if (p[0] === 'books' && method === 'GET') {
    if (id === 'qr') {
      const b = db.books.find((b) => b.code === p[2]);
      if (!b) error('Книга не найдена', 404);
      return publicBook(b);
    }
    if (id) {
      const b = find(db.books, id);
      if (p[2] === 'read') {
        requireRole('STUDENT');
        if ((!b.pdf || b.pdf === samplePdf) && editionInfo(b.id)) return fullEdition(b.id);
        return ((b.pdf === samplePdf || !b.pdf) && readingGuide(b.id)) || { url: b.pdf };
      }
      return publicBook(b);
    }
    let items = [...db.books];
    const term = (q.get('search') || '').toLowerCase();
    items = items.filter(
      (b) =>
        (b.title + ' ' + b.author).toLowerCase().includes(term) &&
        (!q.get('category') || b.categoryId === q.get('category')),
    );
    if (q.get('format')) items = items.filter((b) => readingInfo(b)?.format === q.get('format'));
    if (q.get('sort') === 'popular')
      items.sort(
        (a, b) =>
          db.loans.filter((l) => l.bookId === b.id).length -
          db.loans.filter((l) => l.bookId === a.id).length,
      );
    else if (q.get('sort') === 'title') items.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    else items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const page = Number(q.get('page') || 1),
      size = Number(q.get('size') || 8);
    return {
      items: items.slice((page - 1) * size, page * size).map(publicBook),
      total: items.length,
    };
  }
  if (route === '/categories' && method === 'GET') return db.categories;
  if (route === '/profile') {
    const u = requireRole('STUDENT');
    const loans = db.loans.filter((l) => l.studentId === u.id).map(expand);
    return {
      user: publicStudent(u),
      loans,
      fines: loans.filter((l) => !l.paid).reduce((a, l) => a + l.fine, 0),
    };
  }
  requireRole('ADMIN');
  if (route === '/admin/stats') {
    return {
      books: db.books.length,
      issued: db.loans.filter((l) => l.status !== 'RETURNED').length,
      debtors: new Set(
        db.loans
          .filter((l) => l.status === 'OVERDUE' || (l.fine && !l.paid))
          .map((l) => l.studentId),
      ).size,
      fines: db.loans.filter((l) => !l.paid).reduce((a, l) => a + l.fine, 0),
    };
  }
  if (p[0] === 'books') {
    if (method === 'POST') {
      db.books.push({
        ...body,
        id: uid(),
        code: 'FOL-' + uid().slice(0, 8),
        available: body.copies,
        createdAt: today(),
      });
      save();
      return {};
    }
    const b = find(db.books, id);
    if (method === 'PUT') {
      const used = b.copies - b.available;
      if (body.copies < used) error('Количество копий меньше числа выданных');
      Object.assign(b, body, { available: body.copies - used });
    }
    if (method === 'DELETE') {
      if (db.loans.some((l) => l.bookId === id && l.status !== 'RETURNED'))
        error('У книги есть активные выдачи');
      db.books = db.books.filter((x) => x.id !== id);
    }
    save();
    return {};
  }
  if (p[0] === 'categories') {
    if (method === 'POST') db.categories.push({ id: uid(), ...body });
    if (method === 'PUT') Object.assign(find(db.categories, id), body);
    if (method === 'DELETE') {
      if (db.books.some((b) => b.categoryId === id)) error('Категория содержит книги');
      db.categories = db.categories.filter((x) => x.id !== id);
    }
    save();
    return {};
  }
  if (p[0] === 'students') {
    if (method === 'GET') {
      if (id)
        return {
          user: publicStudent(find(db.students, id)),
          loans: db.loans.filter((l) => l.studentId === id).map(expand),
        };
      return db.students.map(publicStudent);
    }
    if (method === 'POST') {
      const email = emailOf(body.email);
      if (
        !validEmail(email) ||
        !validPassword(body.password) ||
        !String(body.name || '').trim() ||
        !String(body.group || '').trim()
      )
        error('Проверьте данные студента');
      if (account(email)) error('Email уже зарегистрирован');
      db.students.push({
        name: body.name,
        email,
        group: body.group,
        password: body.password,
        id: uid(),
        role: 'STUDENT',
        blocked: false,
      });
    }
    if (method === 'PUT') {
      const s = find(db.students, id);
      if (typeof body.blocked !== 'boolean') error('Некорректный статус');
      s.blocked = body.blocked;
      if (s.blocked) {
        revoke(s.id);
        for (const t of db.recovery)
          if (t.userId === s.id) {
            t.status = 'CANCELLED';
            delete t.code;
          }
      }
    }
    save();
    return {};
  }
  if (p[0] === 'loans') {
    if (method === 'GET') return db.loans.map(expand);
    if (method === 'POST') {
      const s = find(db.students, body.studentId),
        b = find(db.books, body.bookId);
      if (s.blocked) error('Студент заблокирован');
      if (b.available < 1) error('Книга уже выдана');
      if (
        db.loans.some((l) => l.bookId === b.id && l.studentId === s.id && l.status !== 'RETURNED')
      )
        error('Книга уже выдана этому студенту');
      b.available--;
      db.loans.push({
        id: uid(),
        studentId: s.id,
        bookId: b.id,
        issuedAt: today(),
        dueAt: daysFromNow(body.days),
        status: 'ACTIVE',
        fine: 0,
        paid: false,
      });
    }
    if (method === 'PUT') {
      const l = find(db.loans, id);
      if (p[2] === 'return' && l.status !== 'RETURNED') {
        l.status = 'RETURNED';
        l.returnedAt = today();
        find(db.books, l.bookId).available++;
        save();
        return expand(l);
      }
      if (p[2] === 'pay') l.paid = true;
    }
    save();
    return {};
  }
  error('Эндпоинт не найден', 404);
}
