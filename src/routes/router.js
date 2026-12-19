export const direct =
  import.meta.env.VITE_HASH_ROUTER === 'true' ||
  location.protocol === 'file:' ||
  document.documentElement.dataset.demo === 'true';
export const getRoute = () =>
  direct ? location.hash.slice(1) || '/' : location.pathname + location.search;
export const href = (path) => (direct ? '#' + path : path);
export function navigate(path) {
  if (direct) location.hash = path;
  else history.pushState({}, '', path);
  window.dispatchEvent(new Event('foliant-route'));
}
