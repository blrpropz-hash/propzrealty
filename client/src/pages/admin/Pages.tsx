import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, ExternalLink, FileText, Loader2, Pencil } from "lucide-react";
import { listAdminStaticPages, type StaticPageAdmin } from "@/services/staticPageService";

export default function AdminPages() {
  const [pages, setPages] = useState<StaticPageAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPages(await listAdminStaticPages());
    } catch {
      setError("Failed to load pages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Website</p>
          <h1 className="font-display text-2xl font-bold text-foreground">Pages</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit static website pages — title, rich text, images (Media Library), SEO, draft & publish.
          </p>
        </div>

        {error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Page list</CardTitle>
            <CardDescription>Fixed marketing and legal pages. Create is not needed — all catalog pages are seeded.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-32 items-center justify-center text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border/60">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Page</th>
                      <th className="px-4 py-3 font-medium">Slug</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Updated</th>
                      <th className="px-4 py-3 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {pages.map((page) => (
                      <tr key={page.key} className="border-t border-border/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-medium">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            {page.label}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">/{page.slug === "not-found" ? "*" : page.slug}</td>
                        <td className="px-4 py-3">
                          <Badge variant={page.status === "published" ? "default" : "secondary"}>{page.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {page.draftUpdatedAt ? new Date(page.draftUpdatedAt).toLocaleString() : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" size="sm" className="gap-1" asChild>
                              <Link to={`${page.path}?page_preview=1`} target="_blank" rel="noreferrer">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Preview
                              </Link>
                            </Button>
                            <Button type="button" size="sm" className="gap-1" asChild>
                              <Link to={`/admin/pages/${page.key}`}>
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Link>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
