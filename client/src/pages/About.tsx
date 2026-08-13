import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import WatermarkedImage from "@/components/WatermarkedImage";
import PropzLogo from "@/assets/propz-logo.png";
import heroBg from "@/assets/hero-bg.jpg";
import webbanner1 from "@/assets/project-1.jpg";
import webBanner2 from "@/assets/project-2.jpg";
import webBanner3 from "@/assets/hero-bg.jpg";
import {
  LayoutGrid,
  PhoneForwarded,
  Heart,
  ArrowUpRight,
  IndianRupee,
  Sparkles,
  Shield,
  Scale,
  Eye,
} from "lucide-react";
import { useStaticPage } from "@/hooks/useStaticPage";
import { StaticPageDocument } from "@/components/StaticPageDocument";
import { BlogContent } from "@/lib/blogContent";
import { processImageSrc } from "@/lib/imageUtils";

function Section({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`py-14 md:py-20 lg:py-24 ${className}`}>
      {children}
    </section>
  );
}

export default function About() {
  const { content, layoutMode, blocks, isDraftPreview } = useStaticPage("about");

  if (layoutMode === "blocks" && blocks?.length) {
    return (
      <StaticPageDocument
        content={content!}
        layoutMode={layoutMode}
        blocks={blocks}
        isDraftPreview={isDraftPreview}
      />
    );
  }

  const featureBlocks = [
    {
      eyebrow: "Premium residential community",
      icon: LayoutGrid,
      title: "All options, one platform",
      body: "Browse every available property from verified developers across the region — residential, commercial, and upcoming launches — without hopping between portals.",
    },
    {
      eyebrow: "Private advisory",
      icon: Sparkles,
      title: "Personalized property matches",
      body: "Connect with a Propz Property Advisor who understands your family's requirements — then receive a secure recommendation page curated for budget, commute, schools, and lifestyle.",
    },
    {
      eyebrow: "High-rise living",
      icon: PhoneForwarded,
      title: "Direct developer access",
      body: "Connect straight to the source. Get accurate pricing, real availability, and honest answers — from the developer's team, not a middleman with a quota to hit.",
    },
    {
      eyebrow: "Landscaped residential project",
      icon: Heart,
      title: "Built for buyers, always",
      body: "Our platform doesn't take commissions from buyers or accept payments to promote listings. Every feature is designed for your benefit, not ours.",
    },
  ];

  const heroTitle = content?.title || "Real estate, reimagined for the buyer.";
  const heroSubtitle =
    content?.subtitle ||
    "We built this platform with one belief — finding your home should be simple, transparent, and entirely in your hands. No brokers steering you toward a commission. No fragmented listings spread across the internet. Just every available property, directly from verified developers, in one place.";
  const heroImage = content?.heroImageUrl
    ? processImageSrc(content.heroImageUrl) || content.heroImageUrl
    : heroBg;
  const eyebrow = content?.eyebrow || "About us";

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {isDraftPreview ? (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900">
          Draft preview — not published
        </div>
      ) : null}
      <main>
        {/* Hero — split: full-bleed photo (no overlay) + copy on solid card */}
        <section className="border-b border-border">
          <div className="grid min-h-[min(92vh,720px)] md:grid-cols-2 md:min-h-[560px] lg:min-h-[640px]">
            <div className="relative min-h-[220px] md:min-h-0">
              <WatermarkedImage
                src={heroImage}
                alt="Bengaluru skyline"
                showWatermark={false}
                wrapperClassName="absolute inset-0 h-full w-full"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="flex flex-col justify-center bg-card px-5 py-12 text-center sm:px-8 md:px-10 md:text-left lg:px-14">
              <p className="font-body text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                {eyebrow}
              </p>
              <h1 className="mt-4 font-display text-[2rem] font-bold leading-[1.15] text-foreground sm:text-4xl md:mt-5 md:text-[2.35rem] md:leading-[1.12] lg:text-5xl">
                {heroTitle.includes("reimagined") ? (
                  <>
                    Real estate, <span className="italic text-primary">reimagined</span> for the buyer.
                  </>
                ) : (
                  heroTitle
                )}
              </h1>
              <p className="mx-auto mt-6 max-w-xl font-body text-base leading-relaxed text-muted-foreground md:mx-0 md:mt-8 md:text-lg">
                {heroSubtitle}
              </p>
              <p className="mx-auto mt-8 max-w-xl font-display text-lg italic leading-snug text-foreground md:mx-0 md:mt-10 md:text-xl">
                Zero brokerage. Zero bias. Just the right home for you.
              </p>
            </div>
          </div>
        </section>

        {content?.body?.trim() ? (
          <section className="border-b border-border bg-background">
            <div className="container py-10 md:py-14">
              <BlogContent content={content.body} className="mx-auto max-w-3xl space-y-4 text-muted-foreground" />
            </div>
          </section>
        ) : null}

        {/* Stats — simple strip, no overlap */}
        <section className="border-b border-border bg-card">
          <div className="container py-12 md:py-16">
            <div className="mx-auto grid max-w-4xl grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="px-4 py-8 text-center md:py-6 md:px-8">
                <p className="font-display text-4xl font-semibold tabular-nums text-primary md:text-5xl">100%</p>
                <p className="mx-auto mt-3 max-w-[220px] font-body text-sm leading-relaxed text-muted-foreground">
                  Developer-direct listings — no third-party resellers
                </p>
              </div>
              <div className="px-4 py-8 text-center md:py-6 md:px-8">
                <p className="font-display text-4xl font-semibold tabular-nums text-primary md:text-5xl">₹0</p>
                <p className="mx-auto mt-3 max-w-[220px] font-body text-sm leading-relaxed text-muted-foreground">
                  Brokerage charged to buyers, ever
                </p>
              </div>
              <div className="px-4 py-8 text-center md:py-6 md:px-8">
                <p className="font-display text-4xl font-semibold tabular-nums text-primary md:text-5xl">1</p>
                <p className="mx-auto mt-3 max-w-[220px] font-body text-sm leading-relaxed text-muted-foreground">
                  Platform to discover, connect, and decide with clarity
                </p>
              </div>
            </div>
          </div>
        </section>

        <Section className="bg-background border-b border-border">
          <div className="container">
            <div className="grid gap-6 md:gap-8 md:grid-cols-2 max-w-6xl mx-auto">
              {featureBlocks.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-sm transition-shadow hover:shadow-card"
                  >
                    <p className="text-[11px] md:text-xs uppercase tracking-wider text-muted-foreground font-body mb-3">
                      {item.eyebrow}
                    </p>
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-foreground md:text-xl mb-3">
                      {item.title}
                    </h3>
                    <p className="text-muted-foreground font-body text-sm md:text-base leading-relaxed">
                      {item.body}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </Section>

        {/* Mission statement — image band */}
        <section className="relative py-20 md:py-28">
          <div className="absolute inset-0">
            <img src={webBanner3} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/92 to-background/75 md:from-background/95 md:via-background/80 md:to-transparent" />
          </div>
          <div className="relative container">
            <div className="max-w-2xl md:ml-auto md:max-w-xl lg:mr-12 lg:max-w-2xl rounded-2xl border border-border/80 bg-card/95 p-8 md:p-10 lg:p-12 shadow-hero backdrop-blur-sm">
              <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-muted-foreground font-body mb-6">
                OUR MISSION
              </p>
              <p className="font-display text-2xl md:text-3xl lg:text-4xl font-bold text-foreground leading-tight">
                To give every homebuyer the transparency, choice and confidence they deserve —{" "}
                <span className="italic text-primary">without a broker standing in the way.</span>
              </p>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <Section className="bg-muted/25">
          <div className="container space-y-16 md:space-y-24">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
              <div className="order-2 overflow-hidden rounded-2xl border border-border shadow-card lg:order-1">
                <WatermarkedImage
                  src={webbanner1}
                  alt="Bangalore skyline and lifestyle"
                  wrapperClassName="block min-h-[240px] w-full md:min-h-[320px]"
                  className="h-full min-h-[240px] w-full object-cover md:min-h-[320px]"
                />
              </div>
              <div className="order-1 lg:order-2">
                <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-muted-foreground font-body mb-4">
                  MISSION
                </p>
                <h2 className="font-display text-2xl md:text-3xl lg:text-4xl font-bold text-foreground leading-tight mb-6">
                  To make finding your{" "}
                  <span className="italic text-primary">perfect home</span> simple, fair, and free from bias.
                </h2>
                <p className="text-muted-foreground font-body text-base md:text-lg leading-relaxed">
                  We connect homebuyers directly with developers — removing brokers, hidden charges, and information gaps — so every buyer can make the most informed decision of their life, with complete confidence.
                </p>
              </div>
            </div>

            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
              <div>
                <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-muted-foreground font-body mb-4">
                  VISION
                </p>
                <h2 className="font-display text-2xl md:text-3xl lg:text-4xl font-bold text-foreground leading-tight mb-6">
                  A world where every buyer finds their{" "}
                  <span className="italic text-primary">right home</span> — not the most profitable one for someone else.
                </h2>
                <p className="text-muted-foreground font-body text-base md:text-lg leading-relaxed">
                  We envision a real estate ecosystem where transparency is the standard, where choice belongs to the buyer, and where no one has to pay a commission to access information that was always rightfully theirs.
                </p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-border shadow-card">
                <WatermarkedImage
                  src={webBanner2}
                  alt="Modern living and community"
                  wrapperClassName="block min-h-[240px] w-full md:min-h-[320px]"
                  className="h-full min-h-[240px] w-full object-cover md:min-h-[320px]"
                />
              </div>
            </div>
          </div>
        </Section>

        {/* SLOGAN — photo visible through translucent theme overlay (no black) */}
        <section className="relative overflow-hidden border-y border-border py-14 md:py-20 lg:py-24">
          <div className="absolute inset-0 scale-105">
            <WatermarkedImage
              src={heroBg}
              alt=""
              showWatermark={false}
              wrapperClassName="h-full w-full"
              className="h-full w-full min-h-[320px] object-cover object-center"
            />
            {/* Translucent wash: lower opacity = more of the image shows through */}
            <div aria-hidden className="absolute inset-0 bg-background/58" />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-b from-background/35 via-background/45 to-background/80"
            />
          </div>
          <div className="relative z-10 container max-w-4xl text-center">
            <p className="mb-6 font-body text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground md:text-sm">
              SLOGAN
            </p>
            <p className="mx-auto mb-10 max-w-3xl font-display text-2xl font-bold leading-tight sm:text-3xl md:mb-12 md:text-4xl lg:text-5xl">
              <span className="text-foreground">Direct from Developer.</span>{" "}
              <span className="text-primary">Best for end user and savvy investor.</span>
            </p>
            <div className="mx-auto grid max-w-5xl grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
              {[
                "Find Direct. Buy Smart.",
                "No Broker. No Bias. Just Home.",
                "Direct from Developer. Free for You.",
                "One Platform. Every Option. Your Decision.",
              ].map((tag) => (
                <span
                  key={tag}
                  className="flex min-h-[3.25rem] items-center justify-center rounded-full border border-border/90 bg-card/90 px-2 py-2 text-center text-[11px] font-body leading-snug text-foreground shadow-sm backdrop-blur-[2px] sm:px-3 md:min-h-0 md:px-4 md:py-2.5 md:text-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Values */}
        <Section className="bg-card border-y border-border">
          <div className="container">
            <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-muted-foreground font-body mb-10 md:mb-14 text-center">
              VALUES
            </p>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[
                { n: "01", t: "Transparency First", d: "Every listing, price, and comparison is displayed as-is — no paid promotions bumping results, no hidden fees lurking in the process.", icon: Eye },
                { n: "02", t: "Buyer Empowerment", d: "We build every feature for the buyer's benefit. Informed decisions are better decisions — for buyers, developers, and the market.", icon: Sparkles },
                { n: "03", t: "Zero Bias", d: "No developer pays to be featured first. Rankings and filters are driven purely by relevance to your search — never by who paid more.", icon: Scale },
                { n: "04", t: "Simplicity", d: "Buying a home is already complex. We strip away every layer of unnecessary friction — from search to shortlist to final enquiry.", icon: LayoutGrid },
                { n: "05", t: "Trustworthiness", d: "We only list verified developers with accurate, up-to-date data. If we can't stand behind the listing, it doesn't go on our platform.", icon: Shield },
                { n: "06", t: "Access for All", d: "Great homes shouldn't only be found by those with the right connections. Equal access to information is the foundation we're built on.", icon: Heart },
              ].map((item) => {
                const ValueIcon = item.icon;
                return (
                  <div
                    key={item.n}
                    className="group rounded-2xl border border-border bg-background p-6 md:p-8 shadow-card transition-all hover:shadow-card-hover hover:border-primary/20"
                  >
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <span className="font-display text-4xl font-bold text-primary/15 group-hover:text-primary/25 transition-colors">
                        {item.n}
                      </span>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <ValueIcon className="h-5 w-5 text-primary" />
                      </div>
                    </div>
                    <h3 className="font-display text-lg font-bold text-foreground mb-3">{item.t}</h3>
                    <p className="text-muted-foreground font-body text-sm leading-relaxed">{item.d}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Section>

        {/* Brand promise */}
        <Section>
          <div className="container">
            <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-muted-foreground font-body mb-10 md:mb-12 text-center">
              PROPZ REALTY PROMISE
            </p>
            <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 md:p-10 shadow-card text-center md:text-left">
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary/5" />
                <IndianRupee className="relative h-8 w-8 text-primary mb-4" />
                <h3 className="font-display text-xl font-bold text-foreground mb-3">₹0 Brokerage</h3>
                <p className="text-muted-foreground font-body text-sm leading-relaxed relative">
                  Buyers never pay a commission — now, or ever.
                </p>
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 md:p-10 shadow-card text-center md:text-left">
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary/5" />
                <Shield className="relative h-8 w-8 text-primary mb-4" />
                <h3 className="font-display text-xl font-bold text-foreground mb-3">Developer Direct</h3>
                <p className="text-muted-foreground font-body text-sm leading-relaxed">
                  Every listing comes straight from the source — verified and accurate.
                </p>
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 md:p-10 shadow-card text-center md:text-left">
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary/5" />
                <Scale className="relative h-8 w-8 text-primary mb-4" />
                <h3 className="font-display text-xl font-bold text-foreground mb-3">Unbiased Results</h3>
                <p className="text-muted-foreground font-body text-sm leading-relaxed">
                  No paid rankings. No promoted listings. Just relevance.
                </p>
              </div>
            </div>
          </div>
        </Section>

        {/* CTA */}
        <section className="relative py-16 md:py-24 overflow-hidden">
          <div className="absolute inset-0">
            <img src={webbanner1} alt="" className="h-full w-full object-cover opacity-30" />
            <div className="absolute inset-0 bg-primary/95" />
          </div>
          <div className="relative container flex flex-col md:flex-row md:items-center md:justify-between gap-8 md:gap-12">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-3">
                Ready to find your home?
              </h2>
              <p className="text-primary-foreground/90 font-body text-base md:text-lg leading-relaxed">
                Browse developer-direct listings with no fees attached.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-primary-foreground text-primary font-semibold text-base shadow-hero hover:shadow-card-hover hover:scale-[1.02] transition-all font-body shrink-0"
            >
              Explore properties
              <ArrowUpRight className="h-5 w-5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="container py-8 text-center">
          <img src={PropzLogo} alt="Propz Realty" className="h-10 w-auto mx-auto object-contain" />
          <p className="text-sm text-muted-foreground mt-1 font-body">
            Propz Realty · Buy direct from developers · © 2026 Propz Realty
          </p>
        </div>
      </footer>
    </div>
  );
}
