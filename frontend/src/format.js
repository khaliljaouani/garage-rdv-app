// Numéro français : 0X XX XX XX XX ou +33 X XX XX XX XX (espaces, points ou tirets acceptés)
export const PHONE_PATTERN = String.raw`(\+33\s?|0)[1-9]([\s.\-]?\d{2}){4}`;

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
