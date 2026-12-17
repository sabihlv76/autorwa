import { SHIPMENT_IMAGE_LIMITS } from "./options";

export type ImageProblem = "images_required" | "too_many_images" | "image_type" | "image_too_large" | "images_too_large";

/** What the file's first bytes say it is, whatever its name or declared type claims. */
export function sniffImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/** The first thing wrong with a set of photos, or null when they're all acceptable. */
export function checkImages(images: { bytes: Uint8Array }[]): ImageProblem | null {
  if (images.length < SHIPMENT_IMAGE_LIMITS.minCount) return "images_required";
  if (images.length > SHIPMENT_IMAGE_LIMITS.maxCount) return "too_many_images";
  let total = 0;
  for (const image of images) {
    if (!sniffImageType(image.bytes)) return "image_type";
    if (image.bytes.byteLength > SHIPMENT_IMAGE_LIMITS.maxBytes) return "image_too_large";
    total += image.bytes.byteLength;
  }
  if (total > SHIPMENT_IMAGE_LIMITS.maxTotalBytes) return "images_too_large";
  return null;
}
