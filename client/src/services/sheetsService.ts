import { apiClient } from "@/lib/apiClient";

export type SheetIntegrationOverview = {
  kind: string;
  title: string;
  description: string;
  envSpreadsheet: string;
  envTab: string;
  defaultTab: string;
  columns: string[];
  configured: boolean;
  spreadsheetIdMasked: string;
};

export type SheetsOverviewResponse = {
  integrations: SheetIntegrationOverview[];
  credentialsConfigured: boolean;
};

export type SheetPreviewResponse = {
  ok: true;
  kind: string;
  title: string;
  tabName: string;
  columns: string[];
  rows: string[][];
  totalRowsInRange: number;
  truncated: boolean;
};

export const getSheetsOverview = async (): Promise<SheetsOverviewResponse> => {
  const res = await apiClient.get("/admin/sheets");
  return res.data as SheetsOverviewResponse;
};

export const getSheetPreview = async (kind: string, limit = 40): Promise<SheetPreviewResponse> => {
  const res = await apiClient.get(`/admin/sheets/preview/${encodeURIComponent(kind)}`, {
    params: { limit },
  });
  return res.data as SheetPreviewResponse;
};
