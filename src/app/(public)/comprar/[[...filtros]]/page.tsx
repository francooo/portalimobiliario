import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults, SearchSkeleton } from "@/components/portal/search-results";
import { parseSearch } from "@/lib/search-url";

export const metadata: Metadata = { title: "Imóveis à venda" };

async function Results({ params, searchParams }: PageProps<"/comprar/[[...filtros]]">) {
  const [{ filtros }, sp] = await Promise.all([params, searchParams]);
  return <SearchResults filters={parseSearch("venda", filtros, sp)} basePath="/comprar" />;
}

export default function Page(props: PageProps<"/comprar/[[...filtros]]">) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <Results {...props} />
    </Suspense>
  );
}
