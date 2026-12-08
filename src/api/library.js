import { request } from './client.js';

export const library = {
  books: (filters) => request('/books?' + new URLSearchParams(filters)),
  book: (id) => request('/books/' + id),
  bookByCode: (code) => request('/books/qr/' + code),
  reading: (id) => request('/books/' + id + '/read'),
  saveBook: (id, data) =>
    id ? request('/books/' + id, 'PUT', data) : request('/books', 'POST', data),
  deleteBook: (id) => request('/books/' + id, 'DELETE'),
  categories: () => request('/categories'),
  saveCategory: (id, data) =>
    id ? request('/categories/' + id, 'PUT', data) : request('/categories', 'POST', data),
  deleteCategory: (id) => request('/categories/' + id, 'DELETE'),
  students: () => request('/students'),
  student: (id) => request('/students/' + id),
  createStudent: (data) => request('/students', 'POST', data),
  setBlocked: (id, blocked) => request('/students/' + id, 'PUT', { blocked }),
  stats: () => request('/admin/stats'),
  loans: () => request('/loans'),
  issue: (data) => request('/loans', 'POST', data),
  returnLoan: (id) => request('/loans/' + id + '/return', 'PUT'),
  payFine: (id) => request('/loans/' + id + '/pay', 'PUT'),
  profile: () => request('/profile'),
};

export const accounts = {
  me: () => request('/auth/me'),
  login: (data) => request('/auth/login', 'POST', data),
  logout: () => request('/auth/logout', 'POST'),
  changePassword: (data) => request('/auth/password', 'POST', data),
  forgotPassword: (data) => request('/auth/forgot-password', 'POST', data),
  resetPassword: (data) => request('/auth/reset-password', 'POST', data),
  recoveryRequests: () => request('/admin/recovery'),
  approveRecovery: (id, data) => request('/admin/recovery/' + id, 'POST', data),
};
