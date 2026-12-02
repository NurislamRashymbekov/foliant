import { request } from '../api/client.js';
import { heading, loanTable, field } from '../components/ui.js';
import { esc, money } from '../utils/helpers.js';
export async function profile() {
  const p = await request('/profile');
  return `${heading('ЛИЧНЫЙ КАБИНЕТ', 'Мои книги', 'Здравствуйте, ' + esc(p.user.name) + '!')}<div class="stats"><div class="stat"><span class="stat-icon">▤</span><small>Книги на руках</small><strong>${p.loans.filter((l) => l.status !== 'RETURNED').length}</strong></div><div class="stat"><span class="stat-icon">◈</span><small>Текущие штрафы</small><strong>${money(p.fines)}</strong></div><div class="stat"><span class="stat-icon">✓</span><small>Прочитано / возвращено</small><strong>${p.loans.filter((l) => l.status === 'RETURNED').length}</strong></div></div><section class="panel"><h2>Активные выдачи</h2>${loanTable(
    p.loans.filter((l) => l.status !== 'RETURNED'),
    true,
    false,
    'У вас пока нет книг',
  )}</section><section class="panel"><h2>История выдач</h2>${loanTable(
    p.loans.filter((l) => l.status === 'RETURNED'),
    true,
  )}</section><section class="profile-grid"><div class="panel"><h2>Мой профиль</h2><p><strong>${esc(p.user.name)}</strong></p><p>${esc(p.user.email)}</p><p>Группа: ${esc(p.user.group)}</p></div><form id="password-form" class="panel"><h2>Смена пароля</h2>${field('Текущий пароль', 'currentPassword', 'type="password" required minlength="8"')}${field('Новый пароль', 'newPassword', 'type="password" required minlength="8"')}${field('Повторите пароль', 'confirmPassword', 'type="password" required minlength="8"')}<button class="btn primary" type="submit">Сохранить пароль</button><div class="form-message"></div></form></section>`;
}
