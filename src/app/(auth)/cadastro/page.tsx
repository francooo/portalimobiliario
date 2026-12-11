import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/ui/misc";
import { getRegionOptions } from "@/server/regions";
import { BrokerSignupWizard } from "./wizard";

export const metadata: Metadata = { title: "Cadastro do corretor" };

async function WizardWithRegions() {
  const regions = await getRegionOptions();
  return <BrokerSignupWizard regions={regions} />;
}

export default function BrokerSignupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center bg-paper px-6 py-10">
      <Logo />
      <Suspense fallback={<div className="card mt-8 h-[600px] w-full max-w-[800px]" />}>
        <WizardWithRegions />
      </Suspense>
    </main>
  );
}
