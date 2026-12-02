import { storage } from '../utils/helpers.js';
export const auth = {
  user: null,
  set(result) {
    if (!result?.token || !['ADMIN', 'STUDENT'].includes(result?.user?.role))
      throw new Error('Некорректный ответ сервера');
    this.user = result.user;
    storage.setItem('foliant-token', result.token);
    storage.setItem('foliant-user', JSON.stringify(result.user));
  },
  clear() {
    this.user = null;
    storage.removeItem('foliant-token');
    storage.removeItem('foliant-user');
  },
};
