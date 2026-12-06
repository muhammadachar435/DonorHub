import { useContext } from 'react';
import { LocaleContext } from '../context/LocaleContext.jsx';

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: 'en',
      isRtl: false,
      setLocale: () => {},
      toggleLocale: () => {},
      t: (_key, fallback) => fallback || _key
    };
  }
  return ctx;
}

export default useLocale;
