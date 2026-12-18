import type { Metadata } from "next";
import { Suspense } from "react";
import { GuardianConsentScreen } from "@/arena/pages/GuardianConsentPage";

export const metadata: Metadata = { title: "Phụ huynh xác nhận" };
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <GuardianConsentScreen />
    </Suspense>
  );
}
