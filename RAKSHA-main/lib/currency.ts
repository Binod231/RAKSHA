/** True when a currency label written in a contract means Nepali rupees (English, Nepali, Arabic, Malay forms). */
export function isNpr(label?: string | null): boolean {
  if (!label || !label.trim()) return true; // fees with no currency are NPR by convention in Nepali contracts
  const c = label.trim().toLowerCase();
  if (/(^|[^a-z])(inr|indian)/.test(c)) return false;
  return /npr|nrs|nepal|^rs\.?$|^रु\.?$|रुपैयाँ|रुपैया|روبية نيبالية|rupee nepal|ringgit nepal/.test(c) || /^(रु|रू)/.test(c);
}
