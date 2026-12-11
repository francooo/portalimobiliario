import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults, SearchSkeleton } from "@/components/portal/search-results";
import { parseSearch } from "@/lib/search-url";

export const metadata: Metadata = { title: "Buscar imóveis" };

async function Results({ searchParams }: PageProps<"/busca">) {
  return <SearchResults filters={parseSearch(undefined, [], await searchParams)} basePath="/busca" />;
}

export default function Page(props: PageProps<"/busca">) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <Results {...props} />
    </Suspense>
  );
}
