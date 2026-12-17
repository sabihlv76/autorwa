import type { Metadata } from "next";
import { ShippingView } from "@/components/shipping/ShippingView";

export const metadata: Metadata = {
  title: "Import & Shipping | Autorwa",
  description:
    "Tell us the car, spare part or accessory you need and send a few photos. Autorwa sources it abroad and ships it to Rwanda.",
};

export default function ShippingPage() {
  return <ShippingView />;
}
