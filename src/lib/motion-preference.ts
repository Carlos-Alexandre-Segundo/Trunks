// Safari antigo expõe addListener em vez do EventTarget da MediaQueryList.
export function observeMotionPreference(query: MediaQueryList, listener: () => void) {
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }
  query.addListener(listener);
  return () => query.removeListener(listener);
}

const choiceKey = 'trunks-scroll-effects';
const choiceEvent = 'trunks-scroll-effects-change';
let enabled: boolean | undefined;

export const shouldReduceScrollMotion = (systemReduced: boolean, optedIn: boolean) =>
  systemReduced && !optedIn;

function optedIn() {
  if (enabled === undefined) {
    try {
      enabled = window.sessionStorage.getItem(choiceKey) === 'enabled';
    } catch {
      enabled = false;
    }
  }
  return enabled;
}

export function setScrollEffectsEnabled(value: boolean) {
  enabled = value;
  try {
    window.sessionStorage.setItem(choiceKey, value ? 'enabled' : 'disabled');
  } catch {
    /* A escolha continua funcionando nesta página sem armazenamento. */
  }
  window.dispatchEvent(new Event(choiceEvent));
}

export function scrollMotionPreference() {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  return {
    get systemReduced() {
      return query.matches;
    },
    get matches() {
      return shouldReduceScrollMotion(query.matches, optedIn());
    },
    subscribe(listener: () => void) {
      const stop = observeMotionPreference(query, listener);
      window.addEventListener(choiceEvent, listener);
      return () => {
        stop();
        window.removeEventListener(choiceEvent, listener);
      };
    },
  };
}
