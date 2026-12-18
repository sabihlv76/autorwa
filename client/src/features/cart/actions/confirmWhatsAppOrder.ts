"use server";

import { auth } from "@/lib/auth/auth";
import { getOrCreateCartOwnerKey } from "@/lib/cart/cartCookie";
import { convert } from "@/lib/currency";
import { confirmOrderSchema } from "@/lib/validation/cart";
import { buildWhatsAppUrl, pickBookingWhatsAppContact } from "@/lib/whatsapp";
import { buildOrderMessage } from "@/features/cart/lib/orderMessage";
import * as cartRepository from "@/repositories/cartRepository";
import * as whatsappOrderRepository from "@/repositories/whatsappOrderRepository";

export interface ConfirmOrderResult {
  success: boolean;
  error?: string;
  whatsappUrl?: string;
  orderReference?: string;
}

export async function confirmWhatsAppOrderAction(
  _prevState: ConfirmOrderResult,
  formData: FormData,
): Promise<ConfirmOrderResult> {
  const parsed = confirmOrderSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return { success: false, error: "Please check the form and try again." };
  }

  const { name, phone, notes } = parsed.data;

  // Every order goes to one of Autorwa's WhatsApp contacts, picked at
  // random (Rwanda or Dubai) so bookings split across both instead of
  // piling on one number. Checked before anything is saved, so a missing
  // number never leaves an order with nowhere to go.
  const contact = pickBookingWhatsAppContact();
  if (!contact) {
    return {
      success: false,
      error: "Ordering on WhatsApp isn't available right now. Please contact us instead.",
    };
  }

  const owner = await getOrCreateCartOwnerKey();
  const cart = await cartRepository.getRehydratedCart(owner);

  const groupItems = cart.items.filter((item) => item.product);

  if (groupItems.length === 0) {
    return { success: false, error: "Your cart is empty." };
  }

  const hasIssues = groupItems.some((item) => item.unavailable || item.priceChanged);
  if (hasIssues) {
    return {
      success: false,
      error:
        "Some items changed since you added them (price or availability). Please review your cart and try again.",
    };
  }

  const targetCurrency = groupItems[0].currencySnapshot;
  const totalAmount = groupItems.reduce(
    (sum, item) =>
      sum + convert(item.priceSnapshot, item.currencySnapshot, targetCurrency) * item.quantity,
    0,
  );

  const session = await auth();

  const { id: orderId, orderReference } = await whatsappOrderRepository.create({
    userId: session?.user?.id,
    customerName: name,
    customerPhone: phone,
    customerNotes: notes || undefined,
    items: groupItems.map((item) => ({
      productId: item.productId,
      title: item.product!.title,
      quantity: item.quantity,
      priceSnapshot: item.priceSnapshot,
      currencySnapshot: item.currencySnapshot,
      isRental: item.isRental,
      rentalStartDate: item.rentalStartDate,
      rentalEndDate: item.rentalEndDate,
      rentalDays: item.rentalDays,
    })),
    totalAmount,
    currency: targetCurrency,
    routedTo: contact.destination,
  });

  await cartRepository.removeItems(
    owner,
    groupItems.map((item) => item.productId),
  );

  const message = buildOrderMessage({
    orderReference,
    customerName: name,
    customerPhone: phone,
    items: groupItems.map((item) => ({
      title: item.product!.title,
      quantity: item.quantity,
      priceSnapshot: item.priceSnapshot,
      isRental: item.isRental,
      rentalStartDate: item.rentalStartDate,
      rentalEndDate: item.rentalEndDate,
      rentalDays: item.rentalDays,
    })),
    totalAmount,
    currency: targetCurrency,
    notes: notes || undefined,
  });

  const whatsappUrl = buildWhatsAppUrl(contact.digits, message);

  await whatsappOrderRepository.appendStatus(orderId, "whatsapp_opened");

  return { success: true, whatsappUrl, orderReference };
}
