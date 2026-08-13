import { StaticPageDocument } from "@/components/StaticPageDocument";
import { useStaticPage } from "@/hooks/useStaticPage";

export default function Disclaimer() {
  const { content, layoutMode, blocks, loading, isDraftPreview } = useStaticPage("disclaimer");

  if (loading || !content) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return <StaticPageDocument content={content} layoutMode={layoutMode} blocks={blocks} isDraftPreview={isDraftPreview} />;
}
