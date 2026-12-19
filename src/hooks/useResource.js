import { useState, useEffect, useCallback, useRef } from 'react';
export function useResource(key, load) {
  const fetchData = useRef(load);
  fetchData.current = load;
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({});
  const stamp = JSON.stringify([key, version]);
  useEffect(() => {
    let active = true;
    const run = fetchData.current;
    Promise.resolve()
      .then(() => run())
      .then(
        (data) => {
          if (active) setState({ stamp, data });
        },
        (error) => {
          if (active) setState({ stamp, error });
        },
      );
    return () => {
      active = false;
    };
  }, [stamp]);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return { refresh, ...(stamp === state.stamp ? state : { loading: true }) };
}
export function useDebounce(value) {
  const [result, setResult] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setResult(value), 350);
    return () => clearTimeout(t);
  }, [value]);
  return result;
}
