import { NextResponse } from "next/server";
import { checkImages, type ImageProblem } from "@/features/shipping/lib/imageCheck";
import { auth } from "@/lib/auth/auth";
import { isCloudinaryConfigured, uploadImageBuffer } from "@/lib/cloudinary";
import { checkRateLimit } from "@/lib/rateLimiter";
import { shipmentRequestSchema } from "@/lib/validation/shipment";
import * as shipmentRequestRepository from "@/repositories/shipmentRequestRepository";

// Guests can send a request, so this is the only public way to put an image
// on Autorwa's Cloudinary: photos are accepted only together with a valid
// request, checked by their actual bytes, and limited per visitor.

type ErrorCode = ImageProblem | "invalid" | "rate_limited" | "upload_unavailable" | "upload_failed";

function fail(code: ErrorCode, status: number, fieldErrors?: Record<string, string[] | undefined>) {
  return NextResponse.json({ error: code, fieldErrors }, { status });
}

const HOUR = 60 * 60 * 1000;

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return fail("invalid", 400);
  }

  // Honeypot: a field people never see. Bots that fill every input land here.
  if (formData.get("website")) return fail("invalid", 400);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(`shipment-request:ip:${ip}`, { maxAttempts: 5, windowMs: HOUR }).allowed) {
    return fail("rate_limited", 429);
  }

  const text: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") text[key] = value;
  }
  const parsed = shipmentRequestSchema.safeParse(text);
  if (!parsed.success) {
    return fail("invalid", 400, parsed.error.flatten().fieldErrors);
  }

  const files = formData.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);
  const images = await Promise.all(files.map(async (file) => ({ bytes: new Uint8Array(await file.arrayBuffer()) })));
  const problem = checkImages(images);
  if (problem) return fail(problem, 400);

  if (!checkRateLimit(`shipment-request:phone:${parsed.data.phone}`, { maxAttempts: 5, windowMs: HOUR }).allowed) {
    return fail("rate_limited", 429);
  }
  if (!isCloudinaryConfigured()) return fail("upload_unavailable", 503);

  let urls: string[];
  try {
    urls = await Promise.all(
      images.map(({ bytes }) =>
        uploadImageBuffer(Buffer.from(bytes), { folder: "autorwa/shipment-requests" }).then((r) => r.secureUrl),
      ),
    );
  } catch (error) {
    console.error("[shipment-requests] image upload failed", error);
    return fail("upload_failed", 502);
  }

  const session = await auth();
  const { name, ...details } = parsed.data;
  const { reference } = await shipmentRequestRepository.create({
    ...details,
    customerName: name,
    userId: session?.user?.id,
    images: urls,
  });

  return NextResponse.json({ reference });
}
