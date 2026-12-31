import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

export type Mark = { law: string; section: string; title: string };
type State = { marks: Mark[]; recent: Mark[]; fontSize: number };
const initial: State = { marks: [], recent: [], fontSize: 17 };
const KEY = 'zemelne-pravo-v1';
const same = (a: Mark, b: Mark) => a.law === b.law && a.section === b.section;

type Store = State & {
  isMarked: (m: Mark) => boolean;
  toggleMark: (m: Mark) => void;
  visit: (m: Mark) => void;
  setFontSize: (n: number) => void;
};
const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);
  const loaded = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((s) => { if (s) setState({ ...initial, ...JSON.parse(s) }); })
      .catch(() => {})
      .finally(() => { loaded.current = true; setReady(true); });
  }, []);
  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  if (!ready) return null;
  return (
    <Ctx.Provider
      value={{
        ...state,
        isMarked: (m) => state.marks.some((x) => same(x, m)),
        toggleMark: (m) =>
          setState((s) => ({
            ...s,
            marks: s.marks.some((x) => same(x, m)) ? s.marks.filter((x) => !same(x, m)) : [m, ...s.marks],
          })),
        visit: (m) => setState((s) => ({ ...s, recent: [m, ...s.recent.filter((x) => !same(x, m))].slice(0, 5) })),
        setFontSize: (n) => setState((s) => ({ ...s, fontSize: Math.min(26, Math.max(14, n)) })),
      }}>
      {children}
    </Ctx.Provider>
  );
}
