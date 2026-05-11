import { TopNav } from "@/components/top-nav";
import { CatalogScreen } from "@/components/catalog-screen";

export default function CatalogPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <CatalogScreen />
    </main>
  );
}
