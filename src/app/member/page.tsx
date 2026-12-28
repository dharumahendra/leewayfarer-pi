import { memberOffer } from "@/server/payments";
import { MemberScreen } from "./member-screen";

// The price and whether payments are open can change without a new build.
export const dynamic = "force-dynamic";

export default function MemberPage() {
  return <MemberScreen offer={memberOffer()} />;
}
