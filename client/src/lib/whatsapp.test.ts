import { afterEach, describe, expect, it } from "vitest";
import { buildWhatsAppUrl, pickBookingWhatsAppContact } from "./whatsapp";

describe("buildWhatsAppUrl", () => {
  it("builds a wa.me URL with the URL-encoded message", () => {
    const url = buildWhatsAppUrl("250788100001", "Hello there");
    expect(url).toBe("https://wa.me/250788100001?text=Hello%20there");
  });
});

describe("pickBookingWhatsAppContact", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns null when no booking number is configured at all", () => {
    delete process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_RWANDA;
    delete process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_DUBAI;
    delete process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;

    expect(pickBookingWhatsAppContact()).toBeNull();
  });

  it("falls back to the legacy single number, labelled 'default'", () => {
    delete process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_RWANDA;
    delete process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_DUBAI;
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP = "+971556277320";

    expect(pickBookingWhatsAppContact()).toEqual({
      destination: "default",
      digits: "971556277320",
    });
  });

  it("only picks a contact that is actually configured when just one is set", () => {
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_RWANDA = "+250788772370";
    delete process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_DUBAI;

    for (let i = 0; i < 10; i++) {
      expect(pickBookingWhatsAppContact()).toEqual({
        destination: "rwanda",
        digits: "250788772370",
      });
    }
  });

  it("randomizes across both numbers when both are configured", () => {
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_RWANDA = "+250788772370";
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_DUBAI = "+971556277320";

    const seen = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const contact = pickBookingWhatsAppContact();
      expect(contact).not.toBeNull();
      seen.add(contact!.destination);
    }

    // Overwhelmingly likely to hit both in 100 draws; guards against the
    // random pick silently always landing on the same one.
    expect(seen).toEqual(new Set(["rwanda", "dubai"]));
  });
});
