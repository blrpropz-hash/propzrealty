import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getSheetsOverview,
  getSheetPreview,
  type SheetIntegrationOverview,
  type SheetPreviewResponse,
} from "@/services/sheetsService";
import { RefreshCw, Table2, AlertCircle, CheckCircle2 } from "lucide-react";
import { isAxiosError } from "axios";

function apiErrMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const d = err.response?.data as { message?: string } | undefined;
    if (d?.message) return d.message;
    return err.message || "Request failed";
  }
  return err instanceof Error ? err.message : "Something went wrong";
}

const KIND_ORDER = ["site-visits", "why-propz", "whatsapp", "users", "projects"] as const;

const Sheets: React.FC = () => {
  const [overview, setOverview] = useState<SheetIntegrationOverview[]>([]);
  const [credentialsConfigured, setCredentialsConfigured] = useState(false);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<string>("overview");
  const [previewByKind, setPreviewByKind] = useState<Record<string, SheetPreviewResponse | null>>({});
  const [previewLoading, setPreviewLoading] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<Record<string, string>>({});

  const loadOverview = useCallback(async () => {
    try {
      setLoadingOverview(true);
      setError("");
      const data = await getSheetsOverview();
      setOverview(data.integrations || []);
      setCredentialsConfigured(Boolean(data.credentialsConfigured));
    } catch (e) {
      setError(apiErrMessage(e));
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const loadPreview = async (kind: string) => {
    try {
      setPreviewLoading(kind);
      setPreviewError((prev) => ({ ...prev, [kind]: "" }));
      const data = await getSheetPreview(kind, 50);
      setPreviewByKind((prev) => ({ ...prev, [kind]: data }));
    } catch (e) {
      setPreviewError((prev) => ({ ...prev, [kind]: apiErrMessage(e) }));
      setPreviewByKind((prev) => ({ ...prev, [kind]: null }));
    } finally {
      setPreviewLoading(null);
    }
  };

  const onTabChange = (v: string) => {
    setActiveTab(v);
    if (v !== "overview" && KIND_ORDER.includes(v as (typeof KIND_ORDER)[number])) {
      setPreviewError((prev) => ({ ...prev, [v]: "" }));
      void loadPreview(v);
    }
  };

  const sorted = [...overview].sort(
    (a, b) => KIND_ORDER.indexOf(a.kind as (typeof KIND_ORDER)[number]) - KIND_ORDER.indexOf(b.kind as (typeof KIND_ORDER)[number])
  );

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-6xl">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Google Sheets</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Data that the server appends to your spreadsheets (site visits, leads, sign-ups, new projects). Configure
            spreadsheet IDs and service account credentials in server environment variables.
          </p>
        </div>

        {error ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            {error}
          </div>
        ) : null}

        <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1 bg-muted/50">
            <TabsTrigger value="overview" className="rounded-md">
              Overview
            </TabsTrigger>
            {sorted.map((i) => (
              <TabsTrigger key={i.kind} value={i.kind} className="rounded-md text-xs sm:text-sm">
                {i.title}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-4">
            {loadingOverview ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : (
              <>
                <div
                  className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
                    credentialsConfigured ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
                >
                  {credentialsConfigured ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  {credentialsConfigured
                    ? "Sheets API credentials detected — previews work for spreadsheets shared with your service account."
                    : "Set GOOGLE_SHEETS_CLIENT_EMAIL + GOOGLE_SHEETS_PRIVATE_KEY (or Firebase equivalents) and share each spreadsheet with that email."}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {sorted.map((i) => (
                    <div
                      key={i.kind}
                      className="rounded-xl border border-border/60 bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-semibold text-foreground flex items-center gap-2">
                            <Table2 className="h-4 w-4 text-primary" />
                            {i.title}
                          </h2>
                          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{i.description}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            i.configured ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {i.configured ? "ID set" : "Not set"}
                        </span>
                      </div>
                      <dl className="mt-3 space-y-1 text-xs text-muted-foreground font-mono">
                        <div>
                          <dt className="inline text-foreground/80">Spreadsheet: </dt>
                          <dd className="inline">{i.envSpreadsheet}</dd>
                        </div>
                        <div>
                          <dt className="inline text-foreground/80">Tab: </dt>
                          <dd className="inline">{i.envTab} (default {i.defaultTab})</dd>
                        </div>
                        {i.spreadsheetIdMasked ? (
                          <div>
                            <dt className="inline text-foreground/80">ID: </dt>
                            <dd className="inline">{i.spreadsheetIdMasked}</dd>
                          </div>
                        ) : null}
                      </dl>
                      <p className="mt-3 text-[11px] font-medium text-foreground">Columns (in order)</p>
                      <p className="mt-1 text-xs text-muted-foreground leading-snug">{i.columns.join(" · ")}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                          setActiveTab(i.kind);
                          void loadPreview(i.kind);
                        }}
                      >
                        Open preview
                      </Button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          {sorted.map((i) => (
            <TabsContent key={i.kind} value={i.kind} className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{i.title}</h2>
                  <p className="text-sm text-muted-foreground">{i.description}</p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={previewLoading === i.kind}
                  onClick={() => void loadPreview(i.kind)}
                  className="gap-2"
                >
                  <RefreshCw className={`h-4 w-4 ${previewLoading === i.kind ? "animate-spin" : ""}`} />
                  Refresh preview
                </Button>
              </div>

              {previewError[i.kind] ? (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {previewError[i.kind]}
                </div>
              ) : null}

              {!i.configured ? (
                <p className="text-sm text-muted-foreground">
                  Set <code className="rounded bg-muted px-1">{i.envSpreadsheet}</code> in the server environment and
                  share the sheet with the service account email.
                </p>
              ) : null}

              {previewByKind[i.kind]?.truncated ? (
                <p className="text-xs text-muted-foreground">
                  Showing the last {previewByKind[i.kind]?.rows?.length} non-empty rows (scan limited).
                </p>
              ) : null}

              <div className="rounded-xl border bg-card overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {(previewByKind[i.kind]?.columns || i.columns).map((col) => (
                        <TableHead key={col} className="whitespace-nowrap text-xs font-semibold">
                          {col}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!previewByKind[i.kind]?.rows?.length ? (
                      <TableRow>
                        <TableCell colSpan={i.columns.length} className="text-center text-muted-foreground py-10">
                          {previewLoading === i.kind ? "Loading…" : "No rows yet or load preview."}
                        </TableCell>
                      </TableRow>
                    ) : (
                      previewByKind[i.kind]!.rows.map((row, ri) => (
                        <TableRow key={ri}>
                          {i.columns.map((_, ci) => (
                            <TableCell key={ci} className="max-w-[220px] truncate text-xs align-top">
                              {row[ci] ?? ""}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default Sheets;
