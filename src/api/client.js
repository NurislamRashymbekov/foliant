import { storage } from '../utils/helpers.js';
export const useMocks = import.meta.env.VITE_USE_MOCKS !== 'false';
const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
export async function request(path, method = 'GET', body) {
  try {
    if (useMocks) {
      const { mockRequest } = await import('../mocks/db.js');
      return await mockRequest(path, method, body);
    }
    const token = storage.getItem('foliant-token');
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      let message = result?.message || `Ошибка ${response.status}`;
      if (path === '/auth/login' && response.status === 401) message = 'Неверный логин или пароль';
      if (path === '/auth/login' && response.status === 403)
        message = 'Ваш аккаунт заблокирован, обратитесь в библиотеку';
      throw Object.assign(new Error(message), { status: response.status });
    }
    return result;
  } catch (e) {
    if (
      e.status === 401 &&
      !['/auth/login', '/auth/forgot-password', '/auth/reset-password'].includes(path)
    ) {
      storage.removeItem('foliant-token');
      storage.removeItem('foliant-user');
      window.dispatchEvent(new Event('foliant-expired'));
    }
    throw e;
  }
}

export async function availableBooks() {
  const available = [];
  let count = 0;
  for (let page = 1; ; page += 1) {
    const result = await request('/books?' + new URLSearchParams({ page, size: 100 }));
    available.push(...result.items.filter((book) => book.available > 0));
    count += result.items.length;
    if (!result.items.length || count >= result.total) return available;
  }
}
