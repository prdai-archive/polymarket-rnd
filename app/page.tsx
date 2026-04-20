import { AnalyzerView } from "@/components/analyzer-view";
import { Header } from "@/components/header";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-6xl">
        <AnalyzerView />
      </main>
      <footer className="border-t py-6">
        <div className="container mx-auto px-4 max-w-6xl text-xs text-muted-foreground">
          Built on Polymarket&apos;s public <code>closed-positions</code> endpoint. Not
          investment advice.
        </div>
      </footer>
    </div>
  );
}
