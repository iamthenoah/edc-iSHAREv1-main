import { TopNav } from "@/components/top-nav";
import { OfferDetailScreen } from "@/components/offer-detail-screen";

type Params = Promise<{
  id: string;
}>;

export default async function OfferDetailPage({ params }: { params: Params }) {
  const resolved = await params;
  const datasetId = decodeURIComponent(resolved.id);

  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <OfferDetailScreen datasetId={datasetId} />
    </main>
  );
}

