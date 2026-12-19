import { createContext, useContext, useEffect, useCallback, useState } from 'react';
import { accounts } from '../api/library';
import { auth } from './auth';
import { storage } from '../utils/helpers';
import { navigate } from '../routes/router';
const Context = createContext(null);
export const useSession = () => useContext(Context);
export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!storage.getItem('foliant-token'));
  const [notice, setNotice] = useState(null);
  const toast = useCallback((message, error = false) => setNotice({ message, error }), []);
  const signOut = useCallback((path = '/') => {
    auth.clear();
    setUser(null);
    navigate(path);
  }, []);
  function signIn(result, path) {
    auth.set(result);
    setUser(result.user);
    navigate(path);
    toast('Вход выполнен');
  }
  useEffect(() => {
    let live = true;
    const expire = () => {
      signOut('/login');
      toast('Сессия истекла', true);
    };
    window.addEventListener('foliant-expired', expire);
    if (storage.getItem('foliant-token'))
      accounts
        .me()
        .then((person) => {
          if (live) {
            auth.user = person;
            setUser(person);
          }
        })
        .catch((error) => {
          if (live && error.status !== 401) {
            auth.clear();
            toast(error.message, true);
          }
        })
        .finally(() => {
          if (live) setReady(true);
        });
    return () => {
      live = false;
      window.removeEventListener('foliant-expired', expire);
    };
  }, [signOut, toast]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(null), 4500);
      return () => clearTimeout(t);
    }
  }, [notice]);
  return (
    <Context.Provider value={{ user, signIn, signOut, toast }}>
      {ready ? (
        children
      ) : (
        <div className="loading" role="status">
          Загружаем…
        </div>
      )}
      <div
        id="toast"
        className={notice ? 'show ' + (notice.error ? 'error-toast' : '') : ''}
        role="status"
        aria-live="polite"
      >
        {notice?.message}
      </div>
    </Context.Provider>
  );
}
