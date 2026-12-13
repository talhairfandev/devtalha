import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ClientSideEffects from "@/components/ui/ClientSideEffects";
import SmoothScroll from "@/components/SmoothScroll";
import PageTransition from "@/components/PageTransition";
import { getFooter } from "@/lib/queries";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const footerData = await getFooter();

  return (
    <SmoothScroll>
      <PageTransition>
        <div className="w-full isolate">
          <ClientSideEffects />
          <Navbar />
          <main className="min-h-screen w-full flex flex-col bg-background">
            {children}
          </main>
          <Footer data={footerData} />
        </div>
      </PageTransition>
    </SmoothScroll>
  );
}

