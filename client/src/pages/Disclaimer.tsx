import { useEffect } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { applySeo } from "@/lib/seo";

export default function Disclaimer() {
  useEffect(() => {
    applySeo({
      title: "Disclaimer | Propz Realty",
      description:
        "Read the Propz Realty disclaimer about listing information, pricing updates, third-party content, and user responsibilities.",
      canonicalUrl: "https://propzrealty.in/disclaimer",
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <main className="container py-10 md:py-14">
        <div className="mx-auto max-w-4xl space-y-8">
          <header className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Legal</p>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Disclaimer</h1>
            <p className="text-sm text-muted-foreground">Last updated: April 2026</p>
          </header>

          <section className="space-y-4 text-sm leading-7 text-foreground/90">
            <p>
              Propz Realty is an independent real estate platform and acts as a channel partner for various developers. We
              are not the official developers or owners of the listed projects.
            </p>
            <p className="text-sm leading-7 text-foreground/90">
              All project details are provided by developers and may change without notice. Users are advised to verify
              all information directly with the respective developers before making any decisions.
            </p>
            <p className="text-sm leading-7 text-foreground/90">
              Propz Realty is not responsible for any discrepancies or losses arising from the use of this information.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
