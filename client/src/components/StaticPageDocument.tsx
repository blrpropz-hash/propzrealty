import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BlogContent } from "@/lib/blogContent";
import { processImageSrc } from "@/lib/imageUtils";
import type { StaticPageContent } from "@/services/staticPageService";
import type { ContentBlock } from "@/cms/types";

type Props = {
  content: StaticPageContent;
  layoutMode?: "simple" | "blocks";
  blocks?: ContentBlock[];
  isDraftPreview?: boolean;
  footerExtra?: ReactNode;
};

/**
 * Shared document layout for Privacy / Terms / Disclaimer / Contact-style pages.
 * Matches existing legal page look — no redesign.
 */
export function StaticPageDocument({ content, layoutMode, blocks, isDraftPreview, footerExtra }: Props) {
  const useBlocks = layoutMode === "blocks" && Array.isArray(blocks) && blocks.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {isDraftPreview ? (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900">
          Draft preview — not published
        </div>
      ) : null}
      <main className="container py-10 md:py-14">
        <div className="mx-auto max-w-5xl space-y-10">
          {useBlocks ? (
            <BlocksRenderer blocks={blocks!} seoTitle={content.seoTitle} />
          ) : (
            <div className="mx-auto max-w-4xl space-y-8">
              <header className="space-y-3">
                {content.eyebrow ? (
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{content.eyebrow}</p>
                ) : null}
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{content.title}</h1>
                {content.subtitle ? <p className="text-sm text-muted-foreground">{content.subtitle}</p> : null}
              </header>

              {content.heroImageUrl ? (
                <div className="overflow-hidden rounded-2xl border border-border/60">
                  <img
                    src={processImageSrc(content.heroImageUrl) || content.heroImageUrl}
                    alt={content.title}
                    className="aspect-[21/9] w-full object-cover"
                  />
                </div>
              ) : null}

              {content.body ? (
                <BlogContent
                  content={content.body}
                  className="space-y-6 text-sm leading-7 text-foreground/90 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_p]:text-sm [&_p]:leading-7"
                />
              ) : null}

              {content.images?.length ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {content.images.map((img) => (
                    <figure key={img.url} className="overflow-hidden rounded-xl border border-border/60">
                      <img src={processImageSrc(img.url) || img.url} alt={img.alt || ""} className="aspect-[16/10] w-full object-cover" />
                      {img.alt ? <figcaption className="px-3 py-2 text-xs text-muted-foreground">{img.alt}</figcaption> : null}
                    </figure>
                  ))}
                </div>
              ) : null}

              {footerExtra}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

/* ---------- Block renderer for static pages ---------- */

function BlocksRenderer({ blocks, seoTitle }: { blocks: ContentBlock[]; seoTitle?: string }) {
  const enabled = blocks.filter((b) => b.enabled !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <>
      {enabled.map((block) => (
        <StaticBlockSection key={block.id} block={block} />
      ))}
    </>
  );
}

function StaticBlockSection({ block }: { block: ContentBlock }) {
  const Tag = (block.headingLevel || "h2") as keyof JSX.IntrinsicElements;
  const props = (block.props || {}) as Record<string, unknown>;

  switch (block.type) {
    case "hero":
      return (
        <section className="space-y-4">
          {block.eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{block.eyebrow}</p> : null}
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{block.title}</h1>
          {block.subtitle ? <p className="text-lg text-muted-foreground">{block.subtitle}</p> : null}
          {props.imageUrl ? (
            <div className="overflow-hidden rounded-2xl border border-border/60">
              <img src={processImageSrc(String(props.imageUrl)) || String(props.imageUrl)} alt={block.title || ""} className="aspect-[21/9] w-full object-cover" />
            </div>
          ) : null}
        </section>
      );

    case "richText":
      return (
        <section className="space-y-4">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {block.body ? (
            <BlogContent content={block.body} className="space-y-4 text-sm leading-7 text-foreground/90" />
          ) : null}
        </section>
      );

    case "heading":
      return (
        <section>
          {block.eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{block.eyebrow}</p> : null}
          <Tag className="text-2xl font-bold tracking-tight md:text-3xl">{block.title}</Tag>
          {block.subtitle ? <p className="mt-2 text-muted-foreground">{block.subtitle}</p> : null}
        </section>
      );

    case "image":
      return props.imageUrl ? (
        <section className="overflow-hidden rounded-2xl border border-border/60">
          <img src={processImageSrc(String(props.imageUrl)) || String(props.imageUrl)} alt={block.title || ""} className="w-full object-cover" />
          {block.title ? <p className="px-4 py-2 text-xs text-muted-foreground">{block.title}</p> : null}
        </section>
      ) : null;

    case "gallery": {
      const images = (props.images as Array<{ url: string; alt?: string }>) || [];
      return images.length ? (
        <section className="space-y-4">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {images.map((img, i) => (
              <figure key={i} className="overflow-hidden rounded-xl border">
                <img src={processImageSrc(img.url) || img.url} alt={img.alt || ""} className="aspect-[4/3] w-full object-cover" />
              </figure>
            ))}
          </div>
        </section>
      ) : null;
    }

    case "cta":
      return (
        <section className="rounded-2xl bg-primary/5 p-8 text-center md:p-12">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {block.subtitle ? <p className="mt-2 text-muted-foreground">{block.subtitle}</p> : null}
          {props.buttonText ? (
            <a href={String(props.buttonLink || "#")} className="mt-4 inline-block rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
              {String(props.buttonText)}
            </a>
          ) : null}
        </section>
      );

    case "stats": {
      const items = (props.items as Array<{ value: string; label: string }>) || [];
      return items.length ? (
        <section className="space-y-4">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
            {items.map((item, i) => (
              <div key={i} className="text-center">
                <p className="text-3xl font-bold text-primary">{item.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null;
    }

    case "team": {
      const members = (props.members as Array<{ name: string; role: string; photo: string; bio?: string }>) || [];
      return members.length ? (
        <section className="space-y-6">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {block.subtitle ? <p className="text-muted-foreground">{block.subtitle}</p> : null}
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {members.map((m, i) => (
              <div key={i} className="rounded-xl border p-4 text-center">
                {m.photo ? <img src={processImageSrc(m.photo) || m.photo} alt={m.name} className="mx-auto mb-3 h-24 w-24 rounded-full object-cover" /> : null}
                <p className="font-semibold">{m.name}</p>
                <p className="text-xs text-muted-foreground">{m.role}</p>
                {m.bio ? <p className="mt-2 text-xs text-foreground/80">{m.bio}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null;
    }

    case "testimonials": {
      const items = (props.items as Array<{ name: string; quote: string; photo?: string }>) || [];
      return items.length ? (
        <section className="space-y-6">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          <div className="grid gap-6 sm:grid-cols-2">
            {items.map((item, i) => (
              <blockquote key={i} className="rounded-xl border p-5">
                <p className="text-sm italic text-foreground/90">&ldquo;{item.quote}&rdquo;</p>
                <footer className="mt-3 flex items-center gap-3">
                  {item.photo ? <img src={processImageSrc(item.photo) || item.photo} alt={item.name} className="h-8 w-8 rounded-full object-cover" /> : null}
                  <span className="text-xs font-semibold">{item.name}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      ) : null;
    }

    case "values": {
      const items = (props.items as Array<{ icon: string; title: string; description: string }>) || [];
      return items.length ? (
        <section className="space-y-6">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {block.subtitle ? <p className="text-muted-foreground">{block.subtitle}</p> : null}
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {items.map((item, i) => (
              <div key={i} className="rounded-xl border p-5">
                {item.icon ? <span className="mb-2 block text-2xl">{item.icon}</span> : null}
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null;
    }

    case "partners": {
      const items = (props.items as Array<{ name: string; logoUrl: string; link?: string }>) || [];
      return items.length ? (
        <section className="space-y-6">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          <div className="flex flex-wrap items-center justify-center gap-8">
            {items.map((item, i) => {
              const img = <img src={processImageSrc(item.logoUrl) || item.logoUrl} alt={item.name} className="h-12 w-auto object-contain grayscale transition-all hover:grayscale-0" />;
              return item.link ? <a key={i} href={item.link} target="_blank" rel="noreferrer">{img}</a> : <div key={i}>{img}</div>;
            })}
          </div>
        </section>
      ) : null;
    }

    case "contactForm":
      return (
        <section className="space-y-4">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {block.subtitle ? <p className="text-muted-foreground">{block.subtitle}</p> : null}
          <div className="rounded-xl border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
            Contact form renders here (embedded lead capture)
          </div>
        </section>
      );

    case "faq": {
      const items = (props.items as Array<{ question: string; answer: string }>) || [];
      if (!items.length && !block.body) return null;
      return (
        <section className="space-y-4">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {block.body ? <BlogContent content={block.body} className="text-sm leading-7 text-foreground/90" /> : null}
          {items.length ? (
            <div className="space-y-3">
              {items.map((item, i) => (
                <details key={i} className="rounded-lg border px-4 py-3">
                  <summary className="cursor-pointer font-medium">{item.question}</summary>
                  <p className="mt-2 text-sm text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </div>
          ) : null}
        </section>
      );
    }

    case "video":
      return (
        <section className="space-y-4">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {props.youtubeUrl ? (
            <div className="aspect-video overflow-hidden rounded-xl border">
              <iframe
                src={String(props.youtubeUrl).replace("watch?v=", "embed/")}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : null}
        </section>
      );

    case "spacer":
      return <div className="h-8 md:h-12" />;

    case "divider":
      return <hr className="border-border" />;

    case "customHtml":
      return block.body ? (
        <section dangerouslySetInnerHTML={{ __html: block.body }} />
      ) : null;

    default:
      return (
        <section className="space-y-4">
          {block.title ? <Tag className="text-2xl font-bold">{block.title}</Tag> : null}
          {block.subtitle ? <p className="text-muted-foreground">{block.subtitle}</p> : null}
          {block.body ? <BlogContent content={block.body} className="text-sm leading-7 text-foreground/90" /> : null}
        </section>
      );
  }
}
