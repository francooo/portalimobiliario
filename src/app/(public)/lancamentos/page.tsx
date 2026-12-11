import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults, SearchSkeleton } from "@/components/portal/search-results";
import { parseSearch } from "@/lib/search-url";

export const metadata: Metadata = { title: "Lançamentos" };

async function Results({ searchParams }: PageProps<"/lancamentos">) {
  const filters = parseSearch(undefined, [], await searchParams);
  return <SearchResults filters={{ ...filters, launch: true }} basePath="/lancamentos" />;
}

export default function Page(props: PageProps<"/lancamentos">) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <Results {...props} />
    </Suspense>
  );
}
