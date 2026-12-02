import assert from 'node:assert/strict';
import { build } from 'vite';

const result = await build({
  logLevel: 'silent',
  configFile: false,
  define: {
    'import.meta.env.VITE_USE_MOCKS': '"false"',
    'import.meta.env.VITE_API_URL': '"/test-api/"',
  },
  build: { write: false, rollupOptions: { output: { inlineDynamicImports: true } }, lib: { entry: 'src/api/client.js', formats: ['es'] } },
});
const { output } = Array.isArray(result) ? result[0] : result;
const source = output.find(file => file.isEntry).code;
const { request } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const values = new Map([['foliant-token', 'test-token']]);
globalThis.localStorage = {
  getItem: key => values.get(key),
  setItem: (key, value) => values.set(key, value),
  removeItem: key => values.delete(key),
};
globalThis.window = new EventTarget();
let expired = 0;
window.addEventListener('foliant-expired', () => { expired++; });
let status = 200;
let lastRequest;
globalThis.fetch = async (url, init) => {
  lastRequest = { url, ...init };
  return Response.json({message: 'test'}, {status});
};
await request('/auth/password', 'POST', { newPassword: 'example' });
assert.equal(lastRequest.url, '/test-api/auth/password');
assert.equal(lastRequest.headers.Authorization, 'Bearer test-token');
assert.deepEqual(JSON.parse(lastRequest.body), { newPassword: 'example' });
const upload = new FormData();
upload.set('title', 'Sample');
await request('/books', 'POST', upload);
assert.equal(lastRequest.body, upload);
assert.equal(lastRequest.headers['Content-Type'], undefined);
status = 401;
await assert.rejects(request('/auth/login', 'POST', {}), /Неверный логин или пароль/);
assert.equal(expired, 0);
await assert.rejects(request('/profile'), { status: 401 });
assert.equal(expired, 1);
assert.equal(values.has('foliant-token'), false);
status = 403;
await assert.rejects(request('/auth/login', 'POST', {}), /аккаунт заблокирован/);
console.log('PASS: HTTP URL, bearer, JSON and multipart, blocked account, 401 expiry');
