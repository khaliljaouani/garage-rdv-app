// Montants de synthèse floutés par défaut (écran visible par les clients au comptoir).
// La classe « montants-visibles » sur <html> les affiche ; le choix dure la session.
const KEY = "montants.visibles";
const CLASS = "montants-visibles";

export function montantsVisibles() {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setMontantsVisibles(visible) {
  document.documentElement.classList.toggle(CLASS, visible);
  try {
    sessionStorage.setItem(KEY, visible ? "1" : "0");
  } catch {
    /* stockage indisponible : le choix vaut jusqu'au rechargement */
  }
}

// Applique l'état mémorisé au chargement de l'appli
document.documentElement.classList.toggle(CLASS, montantsVisibles());
