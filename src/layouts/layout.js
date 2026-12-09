import { useMocks } from '../api/client.js';
import { auth } from '../store/auth.js';
import { link } from '../components/ui.js';
import { esc } from '../utils/helpers.js';
const menu = [
  ['/admin', 'Обзор', '▦'],
  ['/admin/books', 'Книги', '▤'],
  ['/admin/categories', 'Категории', '◈'],
  ['/admin/students', 'Студенты', '♙'],
  ['/admin/loans', 'Выдачи и возвраты', '↔'],
  ...(useMocks ? [['/admin/recovery', 'Восстановление', '⟳']] : []),
];
export function layout(content, path) {
  const u = auth.user,
    admin = path.startsWith('/admin') && u?.role === 'ADMIN';
  const nav = (p, t) =>
    link(p, t, path === p || (p === '/books' && path.startsWith('/books/')) ? 'active' : '');
  const brand = link('/', '<span class="brand-icon" aria-hidden="true"></span>Фолиант', 'brand');
  return `<header><div class="header-inner">${brand}<button class="mobile-menu btn outline small" data-action="menu" aria-label="Меню" aria-controls="top-nav" aria-expanded="false">☰</button><nav id="top-nav">${nav('/', 'Главная')}${nav('/books', 'Каталог')}${u?.role === 'STUDENT' ? nav('/profile', 'Мои книги') : ''}${u?.role === 'ADMIN' ? nav('/admin', 'Управление') : ''}</nav><div class="account">${u ? `<span class="user-label">${esc(String(u.name || u.email || 'Пользователь').split(' ')[0])}</span><button class="btn outline small" data-action="logout">Выйти</button>` : link('/login', '<span class="person-icon" aria-hidden="true"></span>Войти', 'btn primary')}</div></div></header>${admin ? `<div class="admin-shell"><aside><div class="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</div>${menu.map(([p, t, i]) => link(p, `<span>${i}</span> ${t}`, path === p ? 'side active' : 'side')).join('')}<div class="aside-note">Фолиант / Администратор</div></aside><main class="admin-main" id="main">${content}</main></div>` : `<main class="container" id="main">${content}</main>`}<footer><div class="footer-inner"><div>${brand}</div><div>© ${new Date().getFullYear()} Фолиант · Электронная библиотека</div></div></footer>`;
}
