"use client";

import { useSession } from "next-auth/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { FormField } from "@/components/ui/FormField";
import { SelectField } from "@/components/ui/SelectField";
import { SHIPMENT_IMAGE_LIMITS } from "@/features/shipping/lib/options";
import { downscaleImage } from "@/lib/images/downscale";
import { buildWhatsAppUrl, supportWhatsAppDigits } from "@/lib/whatsapp";

type Photo = { file: File; preview: string };

type Result =
  | { kind: "idle" }
  | { kind: "error"; message: string; fields: Record<string, true> }
  | { kind: "done"; reference: string; title: string };

const TEXTAREA =
  "w-full rounded-md border px-3 py-2 text-sm focus:outline-none";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-zinc-400">{title}</legend>
      {children}
    </fieldset>
  );
}

export function ShipmentRequestForm() {
  const { dictionary } = useLocale();
  const t = dictionary.shipping;
  const { data: session } = useSession();
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result>({ kind: "idle" });

  // Free the preview URLs when the form goes away.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  const errorText: Record<string, string> = {
    images_required: t.errorImagesRequired,
    too_many_images: t.errorTooManyImages,
    image_type: t.errorImageType,
    image_too_large: t.errorImageTooLarge,
    images_too_large: t.errorImagesTooLarge,
    rate_limited: t.errorRateLimited,
    upload_unavailable: t.errorUploadUnavailable,
    upload_failed: t.errorUploadFailed,
    invalid: t.errorFields,
  };
  const fieldHint: Record<string, string> = {
    name: t.fieldName,
    phone: t.fieldPhone,
    email: t.fieldEmail,
    title: t.fieldTitle,
    specification: t.fieldSpecification,
    quantity: t.fieldQuantity,
    budgetAmount: t.fieldBudget,
    deliveryCity: t.fieldCity,
  };
  const fields = result.kind === "error" ? result.fields : {};
  const errorsFor = (name: string) => (fields[name] ? [fieldHint[name] ?? t.errorFields] : undefined);

  async function addPhotos(list: FileList | null) {
    if (!list?.length) return;
    const room = SHIPMENT_IMAGE_LIMITS.maxCount - photos.length;
    const picked = Array.from(list).slice(0, Math.max(0, room));
    if (list.length > room) {
      setResult({ kind: "error", message: t.errorTooManyImages, fields: {} });
    }
    setPreparing(true);
    try {
      const shrunk = await Promise.all(picked.map((file) => downscaleImage(file)));
      setPhotos((current) => [
        ...current,
        ...shrunk.map((file) => ({ file, preview: URL.createObjectURL(file) })),
      ]);
    } finally {
      setPreparing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removePhoto(index: number) {
    setPhotos((current) => {
      URL.revokeObjectURL(current[index].preview);
      return current.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (photos.length === 0) {
      setResult({ kind: "error", message: t.errorImagesRequired, fields: {} });
      return;
    }
    const body = new FormData(event.currentTarget);
    body.delete("images");
    photos.forEach((photo) => body.append("images", photo.file));

    setSubmitting(true);
    try {
      const response = await fetch("/api/shipment-requests", { method: "POST", body });
      const json = (await response.json().catch(() => ({}))) as {
        reference?: string;
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };
      if (response.ok && json.reference) {
        photos.forEach((p) => URL.revokeObjectURL(p.preview));
        setPhotos([]);
        setResult({ kind: "done", reference: json.reference, title: String(body.get("title") ?? "") });
        window.scrollTo({ top: (formRef.current?.offsetTop ?? 0) - 24, behavior: "smooth" });
        return;
      }
      const failed = Object.fromEntries(Object.keys(json.fieldErrors ?? {}).map((key) => [key, true as const]));
      setResult({ kind: "error", message: errorText[json.error ?? ""] ?? t.errorGeneric, fields: failed });
    } catch {
      setResult({ kind: "error", message: t.errorGeneric, fields: {} });
    } finally {
      setSubmitting(false);
    }
  }

  if (result.kind === "done") {
    const digits = supportWhatsAppDigits();
    const message = t.whatsappMessage.replace("{reference}", result.reference).replace("{title}", result.title);
    return (
      <div className="rounded-2xl border border-accent bg-orange-50 p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white">
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="mt-4 text-lg font-bold text-black">{t.successTitle}</p>
        <p className="mt-1 text-sm text-zinc-600">{t.successMessage}</p>
        <p className="mt-3 text-sm text-zinc-600">
          {t.reference}: <span className="font-mono font-semibold text-black">{result.reference}</span>
        </p>
        <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {digits && (
            <a
              href={buildWhatsAppUrl(digits, message)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-dark"
            >
              {t.continueWhatsApp}
            </a>
          )}
          <button
            type="button"
            onClick={() => setResult({ kind: "idle" })}
            className="rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-black hover:border-black"
          >
            {t.sendAnother}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
      {result.kind === "error" && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {result.message}
        </p>
      )}

      {/* Honeypot: hidden from people, filled in by bots. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Section title={t.sectionItem}>
        <SelectField label={t.category} name="category" defaultValue="vehicle">
          <option value="vehicle">{t.categoryVehicle}</option>
          <option value="spare_part">{t.categoryPart}</option>
          <option value="other">{t.categoryOther}</option>
        </SelectField>
        <FormField
          label={t.itemTitle}
          name="title"
          placeholder={t.itemTitlePlaceholder}
          maxLength={120}
          required
          errors={errorsFor("title")}
        />
        <div className="space-y-1">
          <label htmlFor="specification" className="block text-sm font-medium text-black">
            {t.specification}
          </label>
          <textarea
            id="specification"
            name="specification"
            rows={5}
            minLength={30}
            maxLength={3000}
            required
            placeholder={t.specificationPlaceholder}
            className={`${TEXTAREA} ${fields.specification ? "border-red-400 focus:border-red-500" : "border-zinc-300 focus:border-accent"}`}
          />
          <p className={`text-xs ${fields.specification ? "text-red-600" : "text-zinc-500"}`}>
            {fields.specification ? t.fieldSpecification : t.specificationHint}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-black">{t.photos}</p>
          <p className="text-xs text-zinc-500">{t.photosHint}</p>
          <div className="flex flex-wrap gap-3">
            {photos.map((photo, index) => (
              <div key={photo.preview} className="relative h-20 w-20 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.preview} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  aria-label={t.removePhoto}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                >
                  <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
            {photos.length < SHIPMENT_IMAGE_LIMITS.maxCount && (
              <label
                className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-center text-[11px] font-semibold transition-colors ${
                  preparing ? "border-zinc-200 text-zinc-300" : "border-accent/40 text-accent-dark hover:bg-orange-50"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                {preparing ? "…" : t.addPhotos}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={SHIPMENT_IMAGE_LIMITS.types.join(",")}
                  multiple
                  disabled={preparing}
                  onChange={(e) => addPhotos(e.target.files)}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        </div>
      </Section>

      <Section title={t.sectionShipping}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label={t.quantity}
            name="quantity"
            type="number"
            min={1}
            max={1000}
            defaultValue={1}
            required
            errors={errorsFor("quantity")}
          />
          <FormField
            label={t.deliveryCity}
            name="deliveryCity"
            placeholder={t.deliveryCityPlaceholder}
            defaultValue="Kigali"
            required
            errors={errorsFor("deliveryCity")}
          />
          <SelectField label={t.origin} name="origin" defaultValue="any">
            <option value="any">{t.originAny}</option>
            <option value="japan">{t.originJapan}</option>
            <option value="uae">{t.originUae}</option>
            <option value="china">{t.originChina}</option>
            <option value="usa">{t.originUsa}</option>
            <option value="europe">{t.originEurope}</option>
            <option value="other">{t.originOther}</option>
          </SelectField>
          <SelectField label={t.method} name="shippingMethod" defaultValue="advise">
            <option value="advise">{t.methodAdvise}</option>
            <option value="sea">{t.methodSea}</option>
            <option value="air">{t.methodAir}</option>
          </SelectField>
          <FormField
            label={t.budget}
            name="budgetAmount"
            inputMode="numeric"
            placeholder="0"
            errors={errorsFor("budgetAmount")}
          />
          <SelectField label={t.budgetCurrency} name="budgetCurrency" defaultValue="RWF">
            <option value="RWF">RWF</option>
            <option value="USD">USD</option>
          </SelectField>
        </div>
        <div className="space-y-1">
          <label htmlFor="notes" className="block text-sm font-medium text-black">
            {t.notes}
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            maxLength={1000}
            className={`${TEXTAREA} border-zinc-300 focus:border-accent`}
          />
        </div>
      </Section>

      <Section title={t.sectionContact}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label={dictionary.cart.fullName}
            name="name"
            defaultValue={session?.user?.name ?? undefined}
            autoComplete="name"
            required
            errors={errorsFor("name")}
          />
          <FormField
            label={dictionary.cart.phone}
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            errors={errorsFor("phone")}
          />
        </div>
        <FormField
          label={t.email}
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={session?.user?.email ?? undefined}
          errors={errorsFor("email")}
        />
      </Section>

      <button
        type="submit"
        disabled={submitting || preparing}
        className="w-full rounded-md bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
      >
        {submitting ? t.submitting : t.submit}
      </button>
    </form>
  );
}
