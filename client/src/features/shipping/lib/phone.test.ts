import { describe, expect, it } from "vitest";
import { toWhatsAppDigits } from "./phone";

describe("toWhatsAppDigits", () => {
  it("adds Rwanda's code to a local 07 number", () => {
    expect(toWhatsAppDigits("0788 123 456")).toBe("250788123456");
  });

  it("keeps an international number as typed", () => {
    expect(toWhatsAppDigits("+250 788-123-456")).toBe("250788123456");
    expect(toWhatsAppDigits("+254 712 345 678")).toBe("254712345678");
  });
});
