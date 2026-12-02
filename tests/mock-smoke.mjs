import assert from 'node:assert/strict';
const data = new Map();
globalThis.localStorage = {
  getItem: (k) => data.get(k) ?? null,
  setItem: (k, v) => data.set(k, String(v)),
  removeItem: (k) => data.delete(k),
};
const { mockRequest: r } = await import('../src/mocks/db.js');
const login = async (email, password) => {
  const result = await r('/auth/login', 'POST', { email, password });
  localStorage.setItem('foliant-token', result.token);
  return result;
};
const admin = () => login('admin@foliant.demo', 'Admin123!');
await assert.rejects(r('/admin/stats'), { status: 401 });
await assert.rejects(r('/books/b1/read'), { status: 401 });
assert.ok(!(await r('/books/b1')).pdf);
assert.equal((await r('/books/qr/FOL-1001')).id, 'b1');
await admin();
await r('/categories', 'POST', { name: 'Test category' });
let c = (await r('/categories')).find((x) => x.name === 'Test category');
await r('/categories/' + c.id, 'PUT', { name: 'Edited' });
assert.equal((await r('/categories')).find((x) => x.id === c.id).name, 'Edited');
await r('/books', 'POST', {
  title: 'Test book',
  author: 'Author',
  categoryId: c.id,
  description: 'Test',
  copies: 2,
  pdf: 'demo-pdf',
});
const book = (await r('/books?search=Test%20book')).items[0];
await r('/books/' + book.id, 'PUT', { copies: 3, title: 'Edited book' });
assert.equal((await r('/books/' + book.id)).copies, 3);
await r('/students', 'POST', {
  name: 'Test User',
  email: 'test@example.com',
  group: 'IT',
  password: 'Test1234!',
});
const student = (await r('/students')).find((x) => x.email === 'test@example.com');
await assert.rejects(
  r('/students', 'POST', {
    name: 'Duplicate',
    email: 'TEST@example.com',
    group: 'IT',
    password: 'Test1234!',
  }),
  { status: 400 },
);
await r('/loans', 'POST', { studentId: student.id, bookId: book.id, days: 7 });
let loan = (await r('/loans')).find((x) => x.studentId === student.id);
assert.equal((await r('/books/' + book.id)).available, 2);
await assert.rejects(r('/books/' + book.id, 'DELETE'), { status: 400 });
await r('/loans/' + loan.id + '/return', 'PUT');
assert.equal((await r('/books/' + book.id)).available, 3);
const lateReturn = await r('/loans/l3/return', 'PUT');
assert.equal(lateReturn.fine, 30);
assert.equal(lateReturn.status, 'RETURNED');
await r('/loans/l3/pay', 'PUT');
assert.equal((await r('/loans')).find((x) => x.id === 'l3').paid, true);
await r('/students/' + student.id, 'PUT', { blocked: true });
await assert.rejects(login('test@example.com', 'Test1234!'), { status: 403 });
await r('/students/' + student.id, 'PUT', { blocked: false });
await login('test@example.com', 'Test1234!');
assert.equal((await r('/auth/me')).id, student.id);
assert.equal((await r('/books/' + book.id + '/read')).url, 'demo-pdf');
await assert.rejects(r('/admin/stats'), { status: 403 });
assert.equal((await r('/profile')).loans.length, 1);
await r('/auth/password', 'POST', { currentPassword: 'Test1234!', newPassword: 'Updated123!' });
await assert.rejects(r('/auth/me'), { status: 401 });
await assert.rejects(login('test@example.com', 'Test1234!'), { status: 401 });
await login('test@example.com', 'Updated123!');
await r('/auth/logout', 'POST');
await assert.rejects(r('/auth/me'), { status: 401 });
await admin();
await r('/books/' + book.id, 'DELETE');
await r('/categories/' + c.id, 'DELETE');
assert.equal((await r('/books?search=Edited%20book')).total, 0);
console.log(
  'PASS: public endpoints, access rules, CRUD, student block/unblock, loan/return/payment, profile, password change, logout',
);
// Recovery is a local simulation. Unknown/blocked accounts never create a ticket.
await r('/auth/logout', 'POST');
await assert.rejects(r('/auth/forgot-password', 'POST', { email: 'unknown@example.com' }), {
  status: 400,
});
await assert.rejects(r('/auth/forgot-password', 'POST', { email: 'alina@foliant.demo' }), {
  status: 400,
});
assert.equal(
  (await r('/auth/forgot-password', 'POST', { email: 'student@foliant.demo' })).status,
  'CREATED',
);
assert.equal(
  (await r('/auth/forgot-password', 'POST', { email: 'student@foliant.demo' })).status,
  'PENDING',
);
await assert.rejects(r('/admin/recovery'), { status: 401 });
await admin();
const ticket = (await r('/admin/recovery')).find((t) => t.email === 'student@foliant.demo');
await assert.rejects(r('/admin/recovery/' + ticket.id, 'POST', { identityVerified: false }), {
  status: 400,
});
const { code } = await r('/admin/recovery/' + ticket.id, 'POST', { identityVerified: true });
await r('/auth/logout', 'POST');
await assert.rejects(
  r('/auth/reset-password', 'POST', {
    email: ticket.email,
    code: 'wrong',
    newPassword: 'Reset1234!',
  }),
  { status: 400 },
);
await r('/auth/reset-password', 'POST', { email: ticket.email, code, newPassword: 'Reset1234!' });
await assert.rejects(login(ticket.email, 'Student123!'), { status: 401 });
await login(ticket.email, 'Reset1234!');
await assert.rejects(
  r('/auth/reset-password', 'POST', { email: ticket.email, code, newPassword: 'Other1234!' }),
  { status: 400 },
);
console.log(
  'PASS: unknown/blocked email, recovery deduplication, admin approval, bad code, password reset and code reuse',
);
