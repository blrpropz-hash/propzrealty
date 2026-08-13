import { StaticPageDocument } from "@/components/StaticPageDocument";
import { useStaticPage } from "@/hooks/useStaticPage";

export default function Terms() {
  const { content, layoutMode, blocks, loading, isDraftPreview } = useStaticPage("terms");

  if (loading || !content) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return <StaticPageDocument content={content} layoutMode={layoutMode} blocks={blocks} isDraftPreview={isDraftPreview} />;
}
