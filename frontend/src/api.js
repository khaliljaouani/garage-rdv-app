// Accès à l'API : une seule adresse pour toute l'appli (VITE_API_URL, sinon le backend local).
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Appel JSON qui lève une erreur lisible si le serveur répond mal ou ne répond pas.
export async function api(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Serveur injoignable. Vérifiez la connexion internet.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || `Erreur du serveur (${res.status}).`);
  }
  return data;
}

// Le bouton ↻ de la barre du haut envoie cet événement ; les pages rechargent leurs données.
export const REFRESH_EVENT = "rdv:refresh";
