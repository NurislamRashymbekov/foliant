export const direct =
  import.meta.env.VITE_HASH_ROUTER === 'true' ||
  location.protocol === 'file:' ||
  document.documentElement.dataset.demo === 'true';
export const currentPath = () =>
  direct ? (location.hash.slice(1) || '/').split('?')[0] : location.pathname;
export const href = (path) => (direct ? '#' + path : path);
export function navigate(path) {
  if (direct) {
    if (location.hash.slice(1) === path) {
      window.dispatchEvent(new Event('foliant-route'));
    } else location.hash = path;
  } else {
    history.pushState({}, '', path);
    window.dispatchEvent(new Event('foliant-route'));
  }
}
