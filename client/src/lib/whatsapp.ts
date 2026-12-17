export function buildWhatsAppUrl(phoneDigitsOnly: string, message: string): string {
  return `https://wa.me/${phoneDigitsOnly}?text=${encodeURIComponent(message)}`;
}

/**
 * Autorwa's own WhatsApp number (NEXT_PUBLIC_SUPPORT_WHATSAPP), digits only,
 * where every customer order is sent. Null while it isn't set.
 */
export function supportWhatsAppDigits(): string | null {
  const digits = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/\D/g, "");
  return digits ? digits : null;
}
