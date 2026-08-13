import { apiClient } from "@/lib/apiClient";

export type MediaType = "image" | "video" | "document" | "brochure" | "logo" | "icon";

export type MediaAsset = {
  _id: string;
  fileName: string;
  fileUrl: string;
  type: string;
  altText: string;
  title: string;
  description: string;
  tags: string[];
  folder: string;
  mediaType: MediaType;
  originalName: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type MediaUsageRef = {
  source: string;
  label: string;
  id?: string;
};

export type MediaListMeta = {
  total: number;
  page: number;
  limit: number;
  pages: number;
  mediaTypes?: MediaType[];
};

export type MediaListQuery = {
  q?: string;
  mediaType?: MediaType | "";
  folder?: string;
  sort?: "newest" | "oldest" | "name" | "size";
  page?: number;
  limit?: number;
};

export type MediaUpdatePayload = {
  title?: string;
  altText?: string;
  description?: string;
  tags?: string[] | string;
  folder?: string;
  mediaType?: MediaType;
};

export const MEDIA_TYPE_OPTIONS: { value: MediaType | ""; label: string }[] = [
  { value: "", label: "All types" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
  { value: "document", label: "Documents" },
  { value: "brochure", label: "Brochures" },
  { value: "logo", label: "Logos" },
  { value: "icon", label: "Icons" },
];

export function formatFileSize(bytes?: number): string {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImageMedia(asset: Pick<MediaAsset, "type" | "mediaType" | "fileUrl">): boolean {
  if (asset.mediaType === "image" || asset.mediaType === "logo" || asset.mediaType === "icon") return true;
  return String(asset.type || "").startsWith("image/") || /\.(jpe?g|png|webp|gif|ico)(\?|$)/i.test(asset.fileUrl);
}

export function isVideoMedia(asset: Pick<MediaAsset, "type" | "mediaType" | "fileUrl">): boolean {
  if (asset.mediaType === "video") return true;
  return String(asset.type || "").startsWith("video/") || /\.(mp4|webm)(\?|$)/i.test(asset.fileUrl);
}

export async function listMedia(query: MediaListQuery = {}): Promise<{ data: MediaAsset[]; meta?: MediaListMeta }> {
  const params: Record<string, string | number> = {
    page: query.page ?? 1,
    limit: query.limit ?? 24,
    sort: query.sort ?? "newest",
  };
  if (query.q?.trim()) params.q = query.q.trim();
  if (query.mediaType) params.mediaType = query.mediaType;
  if (query.folder?.trim()) params.folder = query.folder.trim();

  const res = await apiClient.get<{ data: MediaAsset[]; meta?: MediaListMeta }>("/admin/uploads", { params });
  return { data: res.data.data || [], meta: res.data.meta };
}

export async function getMediaFolders(): Promise<string[]> {
  const res = await apiClient.get<{ data: string[] }>("/admin/media/folders");
  return res.data.data || [];
}

export async function getMediaById(id: string): Promise<{ data: MediaAsset; usage: MediaUsageRef[] }> {
  const res = await apiClient.get<{ data: MediaAsset; usage?: MediaUsageRef[] }>(`/admin/upload/${id}`);
  return { data: res.data.data, usage: res.data.usage || [] };
}

export async function updateMedia(id: string, payload: MediaUpdatePayload): Promise<MediaAsset> {
  const res = await apiClient.patch<{ data: MediaAsset }>(`/admin/upload/${id}`, payload);
  return res.data.data;
}

export async function checkMediaUsage(id: string): Promise<{
  data: MediaAsset;
  usage: MediaUsageRef[];
  inUse: boolean;
}> {
  const { data, usage } = await getMediaById(id);
  return { data, usage, inUse: usage.length > 0 };
}

export async function deleteMedia(id: string, force = false): Promise<{ usage: MediaUsageRef[]; warned?: boolean }> {
  try {
    const res = await apiClient.delete<{ usage?: MediaUsageRef[]; warned?: boolean }>(`/admin/upload/${id}`, {
      params: force ? { force: true } : undefined,
    });
    return { usage: res.data.usage || [], warned: res.data.warned };
  } catch (err: unknown) {
    const axiosErr = err as { response?: { status?: number; data?: { usage?: MediaUsageRef[]; inUse?: boolean; message?: string } } };
    if (axiosErr.response?.status === 409) {
      const error = new Error(axiosErr.response.data?.message || "File is in use") as Error & {
        inUse: boolean;
        usage: MediaUsageRef[];
      };
      error.inUse = true;
      error.usage = axiosErr.response.data?.usage || [];
      throw error;
    }
    throw err;
  }
}

export type UploadProgressHandler = (pct: number) => void;

/** Single file via legacy POST /admin/upload (backward compatible). */
export async function uploadMediaFile(
  file: File,
  options?: {
    title?: string;
    altText?: string;
    description?: string;
    tags?: string;
    folder?: string;
    mediaType?: MediaType;
    onProgress?: UploadProgressHandler;
  },
): Promise<MediaAsset> {
  const form = new FormData();
  form.append("file", file);
  if (options?.title) form.append("title", options.title);
  if (options?.altText) form.append("altText", options.altText);
  if (options?.description) form.append("description", options.description);
  if (options?.tags) form.append("tags", options.tags);
  if (options?.folder) form.append("folder", options.folder);
  if (options?.mediaType) form.append("mediaType", options.mediaType);

  const res = await apiClient.post<{ data: MediaAsset }>("/admin/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (evt) => {
      if (!options?.onProgress || !evt.total) return;
      options.onProgress(Math.round((evt.loaded / evt.total) * 100));
    },
  });
  return res.data.data;
}

/** Multi-file via POST /admin/media/upload. */
export async function uploadMediaFiles(
  files: File[],
  options?: {
    folder?: string;
    mediaType?: MediaType;
    tags?: string;
    onProgress?: UploadProgressHandler;
  },
): Promise<MediaAsset[]> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  if (options?.folder) form.append("folder", options.folder);
  if (options?.mediaType) form.append("mediaType", options.mediaType);
  if (options?.tags) form.append("tags", options.tags);

  const res = await apiClient.post<{ data: MediaAsset[] }>("/admin/media/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (evt) => {
      if (!options?.onProgress || !evt.total) return;
      options.onProgress(Math.round((evt.loaded / evt.total) * 100));
    },
  });
  return res.data.data || [];
}
