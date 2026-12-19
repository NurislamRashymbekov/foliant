import { useEffect, useLayoutEffect, useState } from 'react';
import { SessionProvider, useSession } from './store/Session';
import { getRoute, navigate } from './routes/router';
import { Layout } from './layouts/Layout';
import { ErrorPage } from './components/UI';
import { Home, Detail } from './pages/Public';
import { Catalog } from './pages/Catalog';
import { Login, Recovery } from './pages/Auth';
import { Profile } from './pages/Profile';
import { Reader } from './pages/Reader';
import { Books } from './pages/admin/Books';
import { Students, RecoveryAdmin } from './pages/admin/People';
import { Dashboard, Categories, Loans } from './pages/admin/Management';
import { useMocks } from './api/client';
const routes = {
  '/': Home,
  '/profile': Profile,
  '/admin': Dashboard,
  '/admin/books': Books,
  '/admin/categories': Categories,
  '/admin/students': Students,
  '/admin/loans': Loans,
  ...(useMocks ? { '/admin/recovery': RecoveryAdmin } : {}),
};
const authPages = ['/login', '/forgot-password', '/reset-password'];
function listen(notify) {
  const events = ['foliant-route', 'popstate', 'hashchange'];
  events.forEach((name) => window.addEventListener(name, notify));
  return () => events.forEach((name) => window.removeEventListener(name, notify));
}
function Redirect({ to }) {
  useEffect(() => navigate(to), [to]);
  return null;
}
function Route({ path, params }) {
  const { user } = useSession();
  const admin = path === '/admin' || path.startsWith('/admin/');
  const read = path.match(/^\/books\/([^/]+)\/read$/);
  const student = path === '/profile' || Boolean(read);
  if ((admin || student) && !user) return <Redirect to="/login" />;
  if ((admin && user.role !== 'ADMIN') || (student && user.role !== 'STUDENT') || path === '/403')
    return <ErrorPage code={403} />;
  if (authPages.includes(path)) {
    if (user) {
      const adminPath = useMocks && params.get('next') === 'recovery' ? '/admin/recovery' : '/admin';
      return <Redirect to={user.role === 'ADMIN' ? adminPath : '/profile'} />;
    }
    return path === '/login' ? (
      <Login params={params} />
    ) : (
      <Recovery reset={path === '/reset-password'} params={params} />
    );
  }
  if (path === '/books') return <Catalog query={params.get('search') || ''} />;
  const qr = path.match(/^\/books\/qr\/([^/]+)$/);
  if (qr) return <Detail id={qr[1]} qr />;
  if (read) return <Reader id={read[1]} />;
  const detail = path.match(/^\/books\/([^/]+)$/);
  if (detail) return <Detail id={detail[1]} />;
  const Page = routes[path] || ErrorPage;
  return <Page />;
}
function Router() {
  const [url, setUrl] = useState(getRoute);
  // Subscribe before a protected page can redirect in its first effect.
  useLayoutEffect(() => listen(() => setUrl(getRoute())), []);
  const [path, search] = url.split('?');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [url]);
  return (
    <Layout key={url} path={path}>
      <Route path={path} params={new URLSearchParams(search)} />
    </Layout>
  );
}
export function App() {
  return (
    <SessionProvider>
      <Router />
    </SessionProvider>
  );
}
