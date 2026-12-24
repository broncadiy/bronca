import { useSyncExternalStore } from 'react';
import { wakeStatus } from '../api/wake';

/** Explains the wait while the API wakes up. */
export default function ServerStatus() {
  const waking = useSyncExternalStore(wakeStatus.subscribe, wakeStatus.isWaking);
  if (!waking) return null;
  return <p className="muted small center" role="status">Despertant el servidor. Amb l'allotjament gratuït, pot trigar fins a un minut.</p>;
}
