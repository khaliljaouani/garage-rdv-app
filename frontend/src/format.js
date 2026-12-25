// Numéro français : 0X XX XX XX XX ou +33 X XX XX XX XX (espaces, points ou tirets acceptés)
export const PHONE_PATTERN = String.raw`(\+33\s?|0)[1-9]([\s.\-]?\d{2}){4}`;

// Libellés des moyens de paiement (valeurs stockées en base -> affichage)
export const PAIEMENT_LABEL = { "espèces": "Espèces", "carte bleue": "Carte bancaire" };

const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

// 637 -> « 637,00 € » ; vide -> « — »
export function formatEuro(value) {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  return Number.isNaN(n) ? "—" : euro.format(n);
}

// 0625720444 -> « 06 25 72 04 44 » (laisse tel quel un numéro non standard)
export function formatPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length === 10 ? digits.replace(/(\d{2})(?=\d)/g, "$1 ") : value || "";
}

// « 2026-12-24 » -> Date locale (sans décalage UTC) ; null si la date est invalide
function parseDay(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// « Mercredi 24 décembre 2026 »
export function formatDayLong(iso) {
  const d = parseDay(iso);
  if (!d) return iso ? `Date invalide (${iso})` : "Sans date";
  const s = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// « mer. 24 déc. 2026 »
export function formatDayShort(iso) {
  const d = parseDay(iso);
  return d
    ? d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : iso || "—";
}

// Format AA-123-AA (SIV) à partir de la saisie libre
export function formatImmatriculation(raw) {
  let value = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (value.length > 2 && value.length <= 5) {
    value = value.slice(0, 2) + "-" + value.slice(2);
  } else if (value.length > 5) {
    value = value.slice(0, 2) + "-" + value.slice(2, 5) + "-" + value.slice(5, 7);
  }
  return value;
}
