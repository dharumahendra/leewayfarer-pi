import { notFound } from "next/navigation";
import { TestPayment } from "./test-payment";

// APP_ENV is read per request, so Production answers 404.
export const dynamic = "force-dynamic";

export default function TestPaymentPage() {
  if (process.env.APP_ENV !== "staging") notFound();
  return <TestPayment />;
}
