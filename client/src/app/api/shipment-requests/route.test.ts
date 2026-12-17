import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { connectToDatabase } from "@/lib/db/connect";
import { ShipmentRequestModel } from "@/models/ShipmentRequest";
import { clearCollections, startTestDatabase, stopTestDatabase } from "@/test/mongoTestServer";

let signedInUserId: string | undefined;
vi.mock("@/lib/auth/auth", () => ({
  auth: async () => (signedInUserId ? { user: { id: signedInUserId } } : null),
}));
const upload = vi.fn(async () => ({ secureUrl: `https://res.cloudinary.com/demo/${Math.random()}.jpg` }));
let cloudinaryReady = true;
vi.mock("@/lib/cloudinary", () => ({
  isCloudinaryConfigured: () => cloudinaryReady,
  uploadImageBuffer: (...args: unknown[]) => upload(...(args as [])),
}));

const { POST } = await import("./route");

beforeAll(async () => {
  await startTestDatabase();
  await connectToDatabase();
}, 180000);
afterAll(stopTestDatabase, 30000);
afterEach(clearCollections);
beforeEach(() => {
  signedInUserId = undefined;
  cloudinaryReady = true;
  upload.mockClear();
});

let ipCounter = 0;
function jpegFile(name = "car.jpg", size = 200) {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff]);
  return new File([bytes], name, { type: "image/jpeg" });
}

function request(fields: Record<string, string> = {}, files: File[] = [jpegFile()], ip?: string) {
  const body = new FormData();
  const values = {
    name: "Aline Uwimana",
    phone: `+250 788 ${String(100000 + ipCounter).slice(-6)}`,
    category: "spare_part",
    title: "Front bumper",
    specification: "Front bumper for a 2016 Toyota Corolla, black, new or very good used.",
    quantity: "2",
    origin: "uae",
    shippingMethod: "air",
    deliveryCity: "Musanze",
    ...fields,
  };
  for (const [key, value] of Object.entries(values)) body.set(key, value);
  for (const file of files) body.append("images", file);
  ipCounter += 1;
  return new Request("http://localhost/api/shipment-requests", {
    method: "POST",
    body,
    headers: { "x-forwarded-for": ip ?? `10.0.0.${ipCounter}` },
  });
}

describe("POST /api/shipment-requests", () => {
  it("stores a guest's request with its uploaded photos", async () => {
    const response = await POST(request({}, [jpegFile("a.jpg"), jpegFile("b.jpg")]));
    expect(response.status).toBe(200);
    const { reference } = await response.json();
    expect(reference).toMatch(/^SR-\d{8}-[A-Z0-9]{6}$/);

    const saved = await ShipmentRequestModel.findOne({ reference }).lean<Record<string, unknown>>();
    expect(saved).toMatchObject({
      customerName: "Aline Uwimana",
      category: "spare_part",
      quantity: 2,
      origin: "uae",
      shippingMethod: "air",
      deliveryCity: "Musanze",
      status: "received",
    });
    expect(saved?.images).toHaveLength(2);
    expect(saved?.userId).toBeUndefined();
    expect(upload).toHaveBeenCalledTimes(2);
  });

  it("links the request to the signed-in customer", async () => {
    signedInUserId = "64b000000000000000000001";
    const response = await POST(request());
    const { reference } = await response.json();
    const saved = await ShipmentRequestModel.findOne({ reference }).lean<{ userId?: unknown }>();
    expect(String(saved?.userId)).toBe(signedInUserId);
  });

  it("needs at least one photo, and only real images", async () => {
    let response = await POST(request({}, []));
    expect(await response.json()).toMatchObject({ error: "images_required" });

    const fake = new File([new TextEncoder().encode("<script>")], "x.jpg", { type: "image/jpeg" });
    response = await POST(request({}, [fake]));
    expect(await response.json()).toMatchObject({ error: "image_type" });
    expect(upload).not.toHaveBeenCalled();
  });

  it("returns which fields are wrong", async () => {
    const response = await POST(request({ specification: "too short", phone: "nope" }));
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error).toBe("invalid");
    expect(Object.keys(json.fieldErrors)).toEqual(expect.arrayContaining(["specification", "phone"]));
  });

  it("drops requests that fill the hidden honeypot field", async () => {
    const response = await POST(request({ website: "http://spam.example" }));
    expect(response.status).toBe(400);
    expect(await ShipmentRequestModel.countDocuments()).toBe(0);
  });

  it("says so when photo upload isn't configured", async () => {
    cloudinaryReady = false;
    const response = await POST(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: "upload_unavailable" });
  });

  it("limits how often one visitor can send requests", async () => {
    const sameVisitor = () => request({}, [jpegFile()], "192.168.1.1");
    for (let i = 0; i < 5; i++) expect((await POST(sameVisitor())).status).toBe(200);
    const sixth = await POST(sameVisitor());
    expect(sixth.status).toBe(429);
  });
});
