import { useCallback, useRef, useState } from "react";

// Exécute une action à la fois : un 2e clic pendant l'envoi est ignoré.
// Le verrou est un ref (immédiat) : l'état `pending` seul arrive trop tard,
// après le rendu, et laissait passer un double-clic rapide.
export function useSingleFlight() {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);

  const run = useCallback(async (action) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      await action();
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, []);

  return [pending, run];
}
