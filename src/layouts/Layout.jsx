import { useState } from 'react';
import { Link } from '../components/UI';
import { useSession } from '../store/Session';
import { accounts } from '../api/library';
import { useMocks } from '../api/client';
const menu = [
  ['/admin', 'Обзор', '▦'],
  ['/admin/books', 'Книги', '▤'],
  ['/admin/categories', 'Категории', '◈'],
  ['/admin/students', 'Студенты', '♙'],
  ['/admin/loans', 'Выдачи и возвраты', '↔'],
  ...(useMocks ? [['/admin/recovery', 'Восстановление', '⟳']] : []),
];
function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="brand-icon" aria-hidden="true" />
      Фолиант
    </Link>
  );
}
export function Layout({ path, children }) {
  const { user, signOut, toast } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const admin = path.startsWith('/admin') && user?.role === 'ADMIN';
  async function logout() {
    setBusy(true);
    try {
      await accounts.logout();
      signOut();
      toast('Вы вышли из системы');
    } catch (e) {
      if (e.status !== 401) {
        signOut();
        toast('Локальная сессия завершена. Сервер недоступен.', true);
      }
    } finally {
      setBusy(false);
    }
  }
  function nav(to, label) {
    const active = path === to || (to !== '/' && path.startsWith(to + '/'));
    return (
      <Link to={to} className={active ? 'active' : ''} onClick={() => setOpen(false)}>
        {label}
      </Link>
    );
  }
  return (
    <>
      <header>
        <div className="header-inner">
          <Brand />
          <button
            className="mobile-menu btn outline small"
            data-action="menu"
            aria-label="Меню"
            aria-controls="top-nav"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
          <nav id="top-nav" className={open ? 'open' : ''}>
            {nav('/', 'Главная')}
            {nav('/books', 'Каталог')}
            {user?.role === 'STUDENT' && nav('/profile', 'Мои книги')}
            {user?.role === 'ADMIN' && nav('/admin', 'Управление')}
          </nav>
          <div className="account">
            {user ? (
              <>
                <span className="user-label">
                  {(user.name || user.email || 'Пользователь').split(' ')[0]}
                </span>
                <button
                  className="btn outline small"
                  data-action="logout"
                  disabled={busy}
                  onClick={logout}
                >
                  Выйти
                </button>
              </>
            ) : (
              <Link to="/login" className="btn primary">
                <span className="person-icon" aria-hidden="true" />
                Войти
              </Link>
            )}
          </div>
        </div>
      </header>
      {admin ? (
        <div className="admin-shell">
          <aside>
            <div className="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</div>
            {menu.map(([to, label, icon]) => (
              <Link key={to} to={to} className={'side' + (path === to ? ' active' : '')}>
                <span>{icon}</span> {label}
              </Link>
            ))}
            <div className="aside-note">Фолиант / Администратор</div>
          </aside>
          <main className="admin-main" id="main">
            {children}
          </main>
        </div>
      ) : (
        <main className="container" id="main">
          {children}
        </main>
      )}
      <footer>
        <div className="footer-inner">
          <div>
            <Brand />
          </div>
          <div>© {new Date().getFullYear()} Фолиант · Электронная библиотека</div>
        </div>
      </footer>
    </>
  );
}
