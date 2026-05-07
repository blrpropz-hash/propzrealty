import { useEffect } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { applySeo } from "@/lib/seo";

export default function PrivacyPolicy() {
  useEffect(() => {
    applySeo({
      title: "Privacy Policy | Propz Realty",
      description:
        "Read how Propz Realty collects, uses, and protects personal information when you browse listings, submit leads, and book site visits.",
      canonicalUrl: "https://propzrealty.in/privacy-policy",
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <main className="container py-10 md:py-14">
        <div className="mx-auto max-w-4xl space-y-8">
          <header className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Legal</p>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Privacy Policy</h1>
            <p className="text-sm text-muted-foreground">Last updated: April 2026</p>
          </header>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Scope</h2>
            <p className="text-sm leading-7 text-foreground/90">
              This Privacy Policy explains how Propz Realty collects, uses, stores, and protects information when you use our
              website, submit forms, schedule site visits, or communicate with us.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Information We Collect</h2>
            <p className="text-sm leading-7 text-foreground/90">
              We may collect personal details such as your name, phone number, email address, location preferences,
              budget, shortlisted projects, and visit booking details. We may also collect technical data such as IP
              address, browser type, device details, and usage events for analytics and security.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">How We Use Information</h2>
            <p className="text-sm leading-7 text-foreground/90">
              We use your data to provide requested services, share project information, coordinate site visits, improve
              platform performance, prevent misuse, and communicate relevant updates. We may also use aggregated and
              non-identifiable data for reporting and service improvement.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Sharing of Data</h2>
            <p className="text-sm leading-7 text-foreground/90">
              We may share necessary lead and visit details with relevant developers or project representatives to
              fulfill your request. We may also use trusted service providers (for hosting, analytics, communication,
              and operational support) under appropriate confidentiality and security controls. We do not sell personal
              data for unrelated third-party marketing.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Cookies and Tracking</h2>
            <p className="text-sm leading-7 text-foreground/90">
              We may use cookies and similar technologies to maintain sessions, remember preferences, measure
              engagement, and improve user experience. You may manage cookie preferences through your browser settings.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Data Security</h2>
            <p className="text-sm leading-7 text-foreground/90">
              We implement reasonable technical and organizational safeguards to protect data. However, no digital
              system can guarantee absolute security, and users should also take precautions while sharing information
              online.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Retention</h2>
            <p className="text-sm leading-7 text-foreground/90">
              We retain information for as long as necessary to provide services, comply with legal obligations, resolve
              disputes, enforce agreements, and maintain business records.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Your Rights</h2>
            <p className="text-sm leading-7 text-foreground/90">
              Subject to applicable law, you may request access, correction, or deletion of your personal information.
              You may also opt out of certain communications.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Policy Updates</h2>
            <p className="text-sm leading-7 text-foreground/90">
              We may revise this policy periodically. Updated versions will be posted on this page with the revised
              date.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Contact</h2>
            <p className="text-sm leading-7 text-foreground/90">
              For privacy-related requests, contact us at{" "}
              <a className="text-primary underline underline-offset-2" href="mailto:getintouch@propzrealty.in">
                getintouch@propzrealty.in
              </a>
              .
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
