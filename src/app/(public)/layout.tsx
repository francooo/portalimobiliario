import { Suspense } from "react";
import { HeaderAccount } from "@/components/portal/header-account";
import { DefaultAccount, SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader
        account={
          <Suspense fallback={<DefaultAccount />}>
            <HeaderAccount />
          </Suspense>
        }
      />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </>
  );
}
