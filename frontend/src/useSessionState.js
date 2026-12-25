import { useEffect, useState } from "react";

// useState mémorisé pour la session : la liste retrouve sa recherche et ses filtres
// en revenant d'une fiche client / véhicule. Sans stockage disponible, se comporte
// comme un useState normal.
export function useSessionState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved !== null) return JSON.parse(saved);
    } catch {
      /* stockage indisponible : valeur par défaut */
    }
    return typeof initialValue === "function" ? initialValue() : initialValue;
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* stockage indisponible : rien à faire */
    }
  }, [key, value]);

  return [value, setValue];
}
