import { CheckoutClient } from "@/components/billing/CheckoutClient";
import { isCheckoutPlanId } from "@/lib/subscription/plans";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ paket?: string }>;
}) {
  const { paket } = await searchParams;
  return <CheckoutClient planId={isCheckoutPlanId(paket) ? paket : null} />;
}
