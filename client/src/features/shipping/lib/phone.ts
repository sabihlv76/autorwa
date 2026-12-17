/**
 * A phone number as wa.me wants it: digits only, with the country code.
 * Local Rwandan numbers (07XXXXXXXX) get +250; anything else is used as typed.
 */
export function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("07")) return `250${digits.slice(1)}`;
  return digits;
}
