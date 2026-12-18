export function buildWhatsAppUrl(phoneDigitsOnly: string, message: string): string {
  return `https://wa.me/${phoneDigitsOnly}?text=${encodeURIComponent(message)}`;
}

/**
 * Autorwa's own WhatsApp number (NEXT_PUBLIC_SUPPORT_WHATSAPP), digits only,
 * used for general contact (the floating widget, footer, shipping requests).
 * Null while it isn't set.
 */
export function supportWhatsAppDigits(): string | null {
  const digits = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/\D/g, "");
  return digits ? digits : null;
}

/** One of the WhatsApp numbers a product booking can be routed to. */
export type BookingDestination = "rwanda" | "dubai" | "default";

export interface BookingWhatsAppContact {
  destination: BookingDestination;
  digits: string;
}

function toDigits(value: string | undefined): string | null {
  const digits = value?.replace(/\D/g, "");
  return digits ? digits : null;
}

/**
 * The booking numbers currently configured: Autorwa's Rwanda and Dubai
 * WhatsApp contacts (NEXT_PUBLIC_SUPPORT_WHATSAPP_RWANDA /
 * NEXT_PUBLIC_SUPPORT_WHATSAPP_DUBAI). Falls back to the single legacy
 * NEXT_PUBLIC_SUPPORT_WHATSAPP number (labelled "default") when neither of
 * those is set, so existing single-number setups keep working unchanged.
 */
function bookingContacts(): BookingWhatsAppContact[] {
  const rwanda = toDigits(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_RWANDA);
  const dubai = toDigits(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_DUBAI);

  const contacts: BookingWhatsAppContact[] = [];
  if (rwanda) contacts.push({ destination: "rwanda", digits: rwanda });
  if (dubai) contacts.push({ destination: "dubai", digits: dubai });
  if (contacts.length > 0) return contacts;

  const legacy = supportWhatsAppDigits();
  return legacy ? [{ destination: "default", digits: legacy }] : [];
}

/**
 * Picks one of Autorwa's booking WhatsApp contacts at random, so a product
 * booking lands on the Rwanda or Dubai number roughly evenly instead of
 * always the same one. Null while no booking number is configured at all.
 */
export function pickBookingWhatsAppContact(): BookingWhatsAppContact | null {
  const contacts = bookingContacts();
  if (contacts.length === 0) return null;
  return contacts[Math.floor(Math.random() * contacts.length)];
}
