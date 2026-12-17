import { describe, expect, it } from "vitest";
import { checkImages, sniffImageType } from "./imageCheck";

const jpeg = (size = 100) => {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff]);
  return { bytes };
};
const png = () => ({ bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]) });
const webp = () => ({ bytes: new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ") });
const html = () => ({ bytes: new TextEncoder().encode("<html><script>alert(1)</script>") });

describe("sniffImageType", () => {
  it("recognises JPEG, PNG and WebP by their bytes", () => {
    expect(sniffImageType(jpeg().bytes)).toBe("image/jpeg");
    expect(sniffImageType(png().bytes)).toBe("image/png");
    expect(sniffImageType(webp().bytes)).toBe("image/webp");
  });

  it("rejects anything else, whatever it claims to be", () => {
    expect(sniffImageType(html().bytes)).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe("checkImages", () => {
  it("needs one to five acceptable photos", () => {
    expect(checkImages([])).toBe("images_required");
    expect(checkImages([jpeg(), png(), webp()])).toBeNull();
    expect(checkImages(Array.from({ length: 6 }, () => jpeg()))).toBe("too_many_images");
  });

  it("rejects a file that isn't really an image", () => {
    expect(checkImages([jpeg(), html()])).toBe("image_type");
  });

  it("limits each photo and all photos together", () => {
    expect(checkImages([jpeg(2 * 1024 * 1024 + 1)])).toBe("image_too_large");
    const big = () => jpeg(1.5 * 1024 * 1024);
    expect(checkImages([big(), big(), big()])).toBe("images_too_large");
  });
});
