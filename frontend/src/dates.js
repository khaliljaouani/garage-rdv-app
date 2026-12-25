// Dates au format AAAA-MM-JJ, calculées en heure locale (et non en UTC :
// toISOString() donnait encore la veille entre minuit et 1-2 h du matin).
const pad = (n) => String(n).padStart(2, "0");

export function toLocalISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayLocal() {
  return toLocalISODate(new Date());
}

// Plage acceptée pour un rendez-vous : évite les fautes de frappe (ex. an 275760).
export const DATE_MIN = "2020-01-01";

export function dateMax() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 2);
  return toLocalISODate(d);
}

export function isValidRdvDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= DATE_MIN && value <= dateMax();
}
