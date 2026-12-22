import { useSyncExternalStore } from 'react';

const query = '(max-width: 639px)';
function subscribe(callback) {
  const media = window.matchMedia(query);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const snapshot = () => typeof window !== 'undefined' && window.matchMedia(query).matches;
export default function useSmallScreen() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
