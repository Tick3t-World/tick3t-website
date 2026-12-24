import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";

export default function UsernameMarketplace() {
  return <div className="min-h-screen bg-background">
    <Header />
    <main className="container mx-auto space-y-4 px-4 py-12">
      <h1 className="text-3xl font-bold">Username marketplace</h1>
      <p className="text-muted-foreground">Username trading is currently unavailable.</p>
      <Button asChild variant="outline"><Link to="/marketplace">Browse ticket listings</Link></Button>
    </main>
    <Footer />
  </div>;
}
