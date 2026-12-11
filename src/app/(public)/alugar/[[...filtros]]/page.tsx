import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults, SearchSkeleton } from "@/components/portal/search-results";
import { parseSearch } from "@/lib/search-url";

export const metadata: Metadata = { title: "Imóveis para alugar" };

async function Results({ params, searchParams }: PageProps<"/alugar/[[...filtros]]">) {
  const [{ filtros }, sp] = await Promise.all([params, searchParams]);
  return <SearchResults filters={parseSearch("aluguel", filtros, sp)} basePath="/alugar" />;
}

export default function Page(props: PageProps<"/alugar/[[...filtros]]">) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <Results {...props} />
    </Suspense>
  );
}
