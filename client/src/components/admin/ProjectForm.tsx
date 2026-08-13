import React, { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Project, publishProjectLayout, rollbackProjectLayout } from "@/services/projectService";
import {
  generateProjectSeoWithClaude,
  extractProjectFromBrochure,
  importProjectWriteup,
  type GoogleDocWriteupImport,
} from "@/services/seoService";
import { apiClient } from "@/lib/apiClient";
import { extractLatLngFromMapLink, parseGoogleMapLocation } from "@/lib/mapLocation";
import AdminProjectAboutEditor from "@/components/admin/AdminProjectAboutEditor";
import AdminFloorPlansSectionEditor from "@/components/admin/AdminFloorPlansSectionEditor";
import AdminSectionShell from "@/components/admin/AdminSectionShell";
import AdminSectionCopyFields from "@/components/admin/AdminSectionCopyFields";
import AdminHighlightsEditor from "@/components/admin/AdminHighlightsEditor";
import AdminFaqSectionEditor from "@/components/admin/AdminFaqSectionEditor";
import MediaPicker from "@/components/admin/MediaPicker";
import MasterPlanEditor from "@/components/admin/cms/MasterPlanEditor";
import ProjectLayoutEditor from "@/components/admin/cms/ProjectLayoutEditor";
import {
  ProjectCompletenessMeter,
  ProjectLocationCmsFields,
  ProjectSeoCmsFields,
  ProjectVisibilityCmsFields,
} from "@/components/admin/ProjectCmsEnhancements";
import { FolderOpen, Loader2, Upload } from "lucide-react";
import { normalizeHighlightItems } from "@/lib/projectHighlights";
import { mergeProjectFaqsForImport, normalizeFaqInputs, type ProjectFaqInput } from "@/lib/projectFaqs";
import type { ProjectDetailSections, ProjectSectionKey } from "@/lib/projectDetailSections";
import { getDefaultSectionCopy, getProjectPublicName } from "@/lib/projectDetailSections";
import { buildLegacySizeField, normalizeUnitConfigRow } from "@/lib/unitConfigAreas";
import type { ProjectMasterPlan, ProjectPageLayout } from "@/cms/types";
import { emptyMasterPlan, emptyPageLayout } from "@/cms/types";
import { DEFAULT_PROJECT_NAV, seedProjectPageBlocks } from "@/lib/seedProjectBlocks";

interface ProjectFormProps {
  initialData?: Project;
  onSubmit: (data: Project) => Promise<void>;
  isLoading?: boolean;
  showSeoFields?: boolean;
  submitLabel?: string;
  onUploadAsset?: (file: File, altText?: string) => Promise<string>;
  onExtractBrochure?: (file: File) => Promise<{
    projectName?: string;
    location?: string;
    price?: string;
    amenities?: string[];
    description?: string;
    [key: string]: unknown;
  }>;
}

/** Keep `galleryAlts[i]` aligned with `gallery[i]` (pad empty, trim excess). */
function alignGalleryAlts(gallery: string[], existingAlts: string[] | undefined): string[] {
  const g = Array.isArray(gallery) ? gallery : [];
  const a = [...(existingAlts || [])];
  while (a.length < g.length) a.push("");
  return a.slice(0, g.length);
}

const ProjectForm: React.FC<ProjectFormProps> = ({
  initialData,
  onSubmit,
  isLoading = false,
  showSeoFields = true,
  submitLabel = "Save Project",
  onUploadAsset,
  onExtractBrochure,
}) => {
  const getApiErrorMessage = (err: unknown, fallback: string): string => {
    if (isAxiosError(err)) {
      const payload = err.response?.data as { message?: string; errors?: string[] } | undefined;
      const list = Array.isArray(payload?.errors) ? payload.errors.filter(Boolean) : [];
      if (payload?.message && list.length > 0) return `${payload.message}: ${list.join(", ")}`;
      if (payload?.message) return payload.message;
      return err.message || fallback;
    }
    return err instanceof Error ? err.message : fallback;
  };

  type DeveloperOption = { _id: string; name: string; username: string };
  // Ensure all fields are properly initialized and arrays are normalized
  const normalizeData = (data?: Project): Project => {
    const defaults = {
      name: "",
      slug: "",
      developer: "",
      location: "",
      locationLink: "",
      area: "",
      latitude: null as number | null,
      longitude: null as number | null,
      type: "apartment" as const,
      status: "New Launch" as const,
      priceRange: "",
      pricePerSqft: "",
      sizes: "",
      units: "",
      description: "",
      publicDisplayName: "",
      heroTitle: "",
      detailSections: {} as ProjectDetailSections,
      amenities: [] as string[],
      possession: "",
      rera: "",
      image: "",
      imageAlt: "",
      gallery: [] as string[],
      galleryAlts: [] as string[],
      seoTitle: "",
      seoDescription: "",
      seoKeywords: [] as string[],
      canonicalUrl: "",
      ogImage: "",
      schemaMarkup: "",
      faqs: [] as ProjectFaqInput[],
      highlightItems: [] as { label: string; value: string }[],
      specifications: [] as { label: string; value: string }[],
      connectivity: [] as { label: string; value: string }[],
      nearbyPlaces: [] as { category?: string; name: string; distance?: string }[],
      favicon: "",
      unitConfigs: [] as {
        type: string;
        size?: string;
        superBuiltUp?: string;
        carpetArea?: string;
        price: string;
        floorPlanUrl?: string;
        floorPlanAlt?: string;
      }[],
      phone: "",
      whatsapp: "",
      virtualTour: "",
      youtubeUrl: "",
      instagramReelUrl: "",
      brochureUrl: "",
      costSheetUrl: "",
      developerId: "",
      isFeatured: false,
      isTrending: false,
      isLuxury: false,
      isReadyToMove: false,
      isNewLaunch: false,
      isPublished: true,
      pageLayout: emptyPageLayout() as Project["pageLayout"],
      masterPlan: emptyMasterPlan() as Project["masterPlan"],
    };

    if (!data) {
      return defaults;
    }

    return {
      ...data,
      slug: data.slug || "",
      developerId:
        typeof data.developerId === "string"
          ? data.developerId
          : data.developerId?._id || "",
      // Ensure all array fields are properly typed
      amenities: Array.isArray(data.amenities)
        ? data.amenities
        : typeof data.amenities === "string"
        ? data.amenities.length > 0 ? [data.amenities] : []
        : [],
      imageAlt: data.imageAlt || "",
      gallery: Array.isArray(data.gallery)
        ? data.gallery
        : typeof data.gallery === "string"
        ? data.gallery.length > 0 ? [data.gallery] : []
        : [],
      galleryAlts: alignGalleryAlts(
        Array.isArray(data.gallery)
          ? data.gallery
          : typeof data.gallery === "string" && data.gallery.length > 0
            ? [data.gallery]
            : [],
        Array.isArray(data.galleryAlts) ? data.galleryAlts : [],
      ),
      seoTitle: data.seoTitle || "",
      seoDescription: data.seoDescription || "",
      seoKeywords: Array.isArray(data.seoKeywords)
        ? data.seoKeywords
        : typeof data.seoKeywords === "string"
        ? data.seoKeywords.length > 0 ? [data.seoKeywords] : []
        : [],
      latitude: typeof data.latitude === "number" ? data.latitude : data.latitude ?? null,
      longitude: typeof data.longitude === "number" ? data.longitude : data.longitude ?? null,
      canonicalUrl: data.canonicalUrl || "",
      ogImage: data.ogImage || "",
      schemaMarkup: data.schemaMarkup || "",
      specifications: Array.isArray(data.specifications) ? data.specifications : [],
      connectivity: Array.isArray(data.connectivity) ? data.connectivity : [],
      nearbyPlaces: Array.isArray(data.nearbyPlaces) ? data.nearbyPlaces : [],
      faqs: normalizeFaqInputs(data.faqs),
      highlightItems: normalizeHighlightItems(data.highlightItems, data),
      publicDisplayName: data.publicDisplayName || "",
      heroTitle: data.heroTitle || "",
      detailSections:
        data.detailSections && typeof data.detailSections === "object"
          ? (data.detailSections as ProjectDetailSections)
          : {},
      unitConfigs: (Array.isArray(data.unitConfigs)
        ? data.unitConfigs
        : Array.isArray(data.unitConfigs) === false && data.unitConfigs
          ? [data.unitConfigs]
          : []
      ).map((unit) => normalizeUnitConfigRow(unit)),
      isFeatured: Boolean(data.isFeatured),
      isTrending: Boolean(data.isTrending),
      isLuxury: Boolean(data.isLuxury),
      isReadyToMove: Boolean(data.isReadyToMove),
      isNewLaunch: Boolean(data.isNewLaunch),
      isPublished: data.isPublished !== false,
      pageLayout: {
        ...emptyPageLayout(),
        ...(data.pageLayout || {}),
        blocks: Array.isArray(data.pageLayout?.blocks) ? data.pageLayout.blocks : [],
      } as Project["pageLayout"],
      masterPlan: {
        ...emptyMasterPlan(),
        ...(data.masterPlan || {}),
      } as Project["masterPlan"],
    };
  };

  const [formData, setFormData] = useState<Project>(normalizeData(initialData));

  useEffect(() => {
    if (initialData) {
      setFormData(normalizeData(initialData));
    }
  }, [initialData]);

  const [generatingSeo, setGeneratingSeo] = useState(false);
  const [extractingBrochure, setExtractingBrochure] = useState(false);
  const [googleDocUrl, setGoogleDocUrl] = useState("");
  const [importingWriteup, setImportingWriteup] = useState(false);
  const [developerOptions, setDeveloperOptions] = useState<DeveloperOption[]>([]);
  const [mediaPicker, setMediaPicker] = useState<null | {
    kind: "cover" | "gallery" | "virtualTour" | "brochure" | "costSheet" | "favicon" | "ogImage" | "floorPlan";
    index?: number;
  }>(null);
  const [directUploading, setDirectUploading] = useState<string | null>(null);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);
  const [layoutPublishing, setLayoutPublishing] = useState(false);
  const projectId = String(initialData?.id || initialData?._id || "");
  const MAX_PDF_PAGES_FOR_GALLERY = 8;
  const brochureFileRef = useRef<HTMLInputElement>(null);
  const writeupDocxRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const floorPlanFileRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const brochurePdfFileRef = useRef<HTMLInputElement>(null);
  const costSheetFileRef = useRef<HTMLInputElement>(null);

  const uploadAsset = async (
    file: File,
    altText: string,
    mediaType?: "image" | "brochure" | "document",
  ): Promise<string> => {
    if (onUploadAsset) return onUploadAsset(file, altText);
    const fd = new FormData();
    fd.append("file", file);
    if (altText) fd.append("altText", altText);
    if (mediaType) fd.append("mediaType", mediaType);
    const title = file.name.replace(/\.[^.]+$/, "").slice(0, 160);
    if (title) fd.append("title", title);
    fd.append("folder", "projects");
    const res = await apiClient.post("/admin/upload", fd);
    return res.data.data.fileUrl as string;
  };

  const uploadImage = async (file: File, altText: string): Promise<string> =>
    uploadAsset(file, altText, "image");

  const handleDirectDocUpload = async (
    files: FileList | File[] | null,
    target: "brochure" | "costSheet",
  ) => {
    const list = files ? Array.from(files) : [];
    if (!list.length) return;
    const file = list[0];
    const okType =
      file.type === "application/pdf" ||
      file.type.startsWith("image/") ||
      /\.(pdf|jpe?g|png|webp)$/i.test(file.name);
    if (!okType) {
      setError("Please upload a PDF or image file.");
      return;
    }
    setDirectUploading(target);
    setError("");
    try {
      const url = await uploadAsset(
        file,
        `${formData.name || "Project"} ${target === "brochure" ? "brochure" : "cost sheet"}`,
        file.type === "application/pdf" || /\.pdf$/i.test(file.name)
          ? "brochure"
          : "document",
      );
      setFormData((prev) =>
        target === "brochure"
          ? { ...prev, brochureUrl: url }
          : { ...prev, costSheetUrl: url },
      );
      setSuccess(
        target === "brochure"
          ? "Brochure uploaded. Save the project to keep it."
          : "Cost sheet uploaded. Save the project to keep it.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "File upload failed. Please try again.",
      );
    } finally {
      setDirectUploading(null);
      if (brochurePdfFileRef.current) brochurePdfFileRef.current.value = "";
      if (costSheetFileRef.current) costSheetFileRef.current.value = "";
    }
  };

  const handleDirectImageUpload = async (
    files: FileList | File[] | null,
    target: "cover" | "gallery" | "floorPlan",
    unitIndex?: number,
  ) => {
    const list = files ? Array.from(files) : [];
    if (!list.length) return;
    const key =
      target === "floorPlan" && typeof unitIndex === "number"
        ? `floorPlan-${unitIndex}`
        : target;
    setDirectUploading(key);
    setError("");
    try {
      if (target === "cover") {
        const url = await uploadImage(
          list[0],
          String(formData.imageAlt || formData.name || "Project cover"),
        );
        setFormData((prev) => ({ ...prev, image: url }));
      } else if (target === "gallery") {
        const urls: string[] = [];
        for (const file of list) {
          urls.push(
            await uploadImage(
              file,
              String(formData.name || "Project gallery image"),
            ),
          );
        }
        setFormData((prev) => {
          const prevG = Array.isArray(prev.gallery) ? prev.gallery : [];
          const nextGallery = [...new Set([...prevG, ...urls])];
          return {
            ...prev,
            gallery: nextGallery,
            galleryAlts: alignGalleryAlts(nextGallery, prev.galleryAlts),
          };
        });
      } else if (target === "floorPlan" && typeof unitIndex === "number") {
        const url = await uploadImage(
          list[0],
          `${formData.name || "Project"} floor plan`,
        );
        setFormData((prev) => {
          const configs = Array.isArray(prev.unitConfigs) ? [...prev.unitConfigs] : [];
          if (!configs[unitIndex]) return prev;
          configs[unitIndex] = { ...configs[unitIndex], floorPlanUrl: url };
          return { ...prev, unitConfigs: configs };
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Image upload failed. Please try again.",
      );
    } finally {
      setDirectUploading(null);
      if (coverFileRef.current) coverFileRef.current.value = "";
      if (galleryFileRef.current) galleryFileRef.current.value = "";
      if (typeof unitIndex === "number" && floorPlanFileRefs.current[unitIndex]) {
        floorPlanFileRefs.current[unitIndex]!.value = "";
      }
    }
  };

  /**
   * Returns true if the page is nearly blank / white (no useful content).
   * Used as a last-resort check after the text-count filter.
   */
  const isNotBlankPage = (canvas: HTMLCanvasElement): boolean => {
    const SAMPLE = 64;
    const sample = document.createElement("canvas");
    sample.width = SAMPLE;
    sample.height = SAMPLE;
    const ctx = sample.getContext("2d");
    if (!ctx) return true;
    ctx.drawImage(canvas, 0, 0, SAMPLE, SAMPLE);
    const { data } = ctx.getImageData(0, 0, SAMPLE, SAMPLE);
    let nonWhite = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const lum = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
      if (lum < 0.92) nonWhite++;
    }
    // Reject if >90 % of pixels are near-white (blank page)
    return nonWhite / (SAMPLE * SAMPLE) > 0.10;
  };

  const extractPdfPagesAsImages = async (pdfFile: File): Promise<File[]> => {
    try {
      const pdfjsLib = await import("pdfjs-dist");
      // Use CDN worker to avoid hosting MIME misconfiguration for local .mjs assets.
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.8.69/pdf.worker.min.mjs";

      const data = await pdfFile.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data });
      const pdf = await loadingTask.promise;
      const fileName = pdfFile.name.replace(/\.pdf$/i, "") || "brochure";
      // Scan up to 2× the gallery limit so we still find enough visual pages.
      const scanCount = Math.min(pdf.numPages, MAX_PDF_PAGES_FOR_GALLERY * 2);
      const extractedFiles: File[] = [];

      for (
        let pageNumber = 1;
        pageNumber <= scanCount && extractedFiles.length < MAX_PDF_PAGES_FOR_GALLERY;
        pageNumber += 1
      ) {
        const page = await pdf.getPage(pageNumber);

        // --- Primary filter: count actual text characters on the page via PDF metadata.
        // Building/interior render pages have very little text (a headline or label at most).
        // Price lists, spec sheets, amenity tables, legal pages → 300+ characters.
        const textContent = await page.getTextContent();
        const charCount = textContent.items.reduce((sum, item) => {
          return sum + ("str" in item ? (item as { str: string }).str.trim().length : 0);
        }, 0);

        // Skip text-heavy pages (adjust threshold up/down if needed).
        if (charCount > 300) continue;

        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) continue;

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: context, viewport }).promise;

        // --- Secondary filter: skip nearly blank/white pages.
        if (!isNotBlankPage(canvas)) continue;

        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob((value) => resolve(value), "image/jpeg", 0.92);
        });
        if (!blob) continue;

        extractedFiles.push(
          new File([blob], `${fileName}-page-${pageNumber}.jpg`, { type: "image/jpeg" }),
        );
      }

      return extractedFiles;
    } catch {
      return [];
    }
  };

  useEffect(() => {
    const loadDevelopers = async () => {
      if (!showSeoFields) return;
      try {
        const res = await apiClient.get("/admin/developers");
        const items = Array.isArray(res.data?.data) ? res.data.data : [];
        setDeveloperOptions(items);
      } catch {
        setDeveloperOptions([]);
      }
    };
    void loadDevelopers();
  }, [showSeoFields]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const applyMapLinkSuggestion = (link: string) => {
    const parsed = parseGoogleMapLocation(link);
    const coords = extractLatLngFromMapLink(link);
    setFormData((prev) => ({
      ...prev,
      locationLink: link,
      // Do not overwrite user-entered fields; fill only when empty.
      location: prev.location?.trim() ? prev.location : parsed.location || prev.location,
      area: prev.area?.trim() ? prev.area : parsed.area || prev.area,
      // Always update coords from link when extractable.
      ...(coords ? { latitude: coords.lat, longitude: coords.lng } : {}),
    }));
  };

  const handleArrayChange = (name: string, value: string) => {
    // Handle empty values
    if (!value || value.trim() === "") {
      setFormData((prev) => ({
        ...prev,
        [name]: [],
        ...(name === "gallery" ? { galleryAlts: [] } : {}),
      }));
      return;
    }

    const arrayValue = value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item !== "");

    setFormData((prev) => {
      if (name === "gallery") {
        return {
          ...prev,
          gallery: arrayValue,
          galleryAlts: alignGalleryAlts(arrayValue, prev.galleryAlts),
        };
      }
      return { ...prev, [name]: arrayValue };
    });
  };

  const updateGalleryAltAt = (index: number, alt: string) => {
    setFormData((prev) => {
      const gallery = Array.isArray(prev.gallery) ? prev.gallery : [];
      const nextAlts = alignGalleryAlts(gallery, prev.galleryAlts);
      nextAlts[index] = alt;
      return { ...prev, galleryAlts: nextAlts };
    });
  };

  const handleAddUnitConfig = () => {
    setFormData((prev) => ({
      ...prev,
      unitConfigs: [
        ...(prev.unitConfigs || []),
        { type: "", superBuiltUp: "", carpetArea: "", size: "", price: "", floorPlanUrl: "", floorPlanAlt: "" },
      ],
    }));
  };

  const handleRemoveUnitConfig = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      unitConfigs: (prev.unitConfigs || []).filter((_, i) => i !== index),
    }));
  };

  const handleUnitConfigChange = (
    index: number,
    field: keyof {
      type: string;
      size?: string;
      superBuiltUp?: string;
      carpetArea?: string;
      price: string;
      floorPlanUrl?: string;
      floorPlanAlt?: string;
    },
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      unitConfigs: (prev.unitConfigs || []).map((config, i) =>
        i === index ? { ...config, [field]: value } : config
      ),
    }));
  };

  const clearFloorPlanImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      unitConfigs: (prev.unitConfigs || []).map((config, i) =>
        i === index ? { ...config, floorPlanUrl: "", floorPlanAlt: "" } : config
      ),
    }));
  };

  const sectionDefaults = getDefaultSectionCopy(formData, getProjectPublicName(formData));
  const ds = formData.detailSections || {};

  const patchDetailSection = (
    key: ProjectSectionKey,
    field: "title" | "lead" | "intro" | "body",
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      detailSections: {
        ...(prev.detailSections || {}),
        [key]: {
          ...(prev.detailSections?.[key] ?? {}),
          [field]: value,
        },
      },
    }));
  };

  /** Shared submit-payload builder — used by the form submit button and the layout publish/rollback actions. */
  const buildSubmitData = (overrides?: Partial<Project>): Project => {
    const base: Project = { ...formData, ...(overrides || {}) };
    const g = Array.isArray(base.gallery) ? base.gallery : [];
    return {
      ...base,
      gallery: g,
      galleryAlts: alignGalleryAlts(g, base.galleryAlts),
      detailSections: base.detailSections || {},
      publicDisplayName: base.publicDisplayName || "",
      heroTitle: base.heroTitle || "",
      pageLayout: base.pageLayout || emptyPageLayout(),
      masterPlan: base.masterPlan || emptyMasterPlan(),
      unitConfigs:
        base.unitConfigs && base.unitConfigs.length > 0
          ? base.unitConfigs.map((unit) => {
              const row = normalizeUnitConfigRow(unit);
              return {
                ...row,
                size: buildLegacySizeField(row.superBuiltUp, row.carpetArea, row.size),
              };
            })
          : [],
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Validation - check all required fields  
    const requiredFields: (keyof Project)[] = [
      "name",
      "developer",
      "location",
      "area",
      "priceRange",
      "pricePerSqft",
      "sizes",
      "units",
      "image",
      "description",
      "possession",
      "rera",
    ];

    const missingFields: string[] = [];
    requiredFields.forEach((field) => {
      const value = formData[field];
      if (!value || (typeof value === "string" && value.trim() === "")) {
        missingFields.push(field);
      }
    });

    if (missingFields.length > 0) {
      setError(`Please fill in all required fields: ${missingFields.join(", ")}`);
      return;
    }

    try {
      await onSubmit(buildSubmitData());
      setSuccess("Project saved successfully!");
    } catch (err) {
      setError(getApiErrorMessage(err, "Error saving project"));
    }
  };

  const handleSeedLayoutFromLegacy = () => {
    const blocks = seedProjectPageBlocks(formData);
    setFormData((prev) => {
      const layout: ProjectPageLayout = { ...emptyPageLayout(), ...(prev.pageLayout || {}) };
      return {
        ...prev,
        pageLayout: {
          ...layout,
          blocks,
          nav: layout.nav?.length ? layout.nav : DEFAULT_PROJECT_NAV,
        } as Project["pageLayout"],
      };
    });
    setSuccess("Seeded blocks from the current live page. Review, then Save — Publish to switch the public page to blocks mode.");
  };

  const handlePublishLayout = async () => {
    if (!projectId) {
      setError("Save the project first, then publish the block layout.");
      return;
    }
    setLayoutPublishing(true);
    setError("");
    setSuccess("");
    try {
      const saved = await publishProjectLayout(projectId);
      setFormData((prev) => ({
        ...prev,
        pageLayout: {
          ...emptyPageLayout(),
          ...(prev.pageLayout || {}),
          ...(saved.pageLayout || {}),
          mode: "blocks",
        } as Project["pageLayout"],
      }));
      setSuccess("Block layout published — the public page now renders CMS blocks. Save first if you made unsaved edits.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to publish block layout"));
    } finally {
      setLayoutPublishing(false);
    }
  };

  const handleRollbackLayout = async () => {
    if (!projectId) {
      setError("Save the project first, then manage the block layout.");
      return;
    }
    setLayoutPublishing(true);
    setError("");
    setSuccess("");
    try {
      const saved = await rollbackProjectLayout(projectId);
      setFormData((prev) => ({
        ...prev,
        pageLayout: {
          ...emptyPageLayout(),
          ...(prev.pageLayout || {}),
          ...(saved.pageLayout || {}),
          mode: "legacy",
        } as Project["pageLayout"],
      }));
      setSuccess("Rolled back to legacy sections. Saved blocks are kept — publish again anytime.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to roll back block layout"));
    } finally {
      setLayoutPublishing(false);
    }
  };

  const handleAutoSeo = async () => {
    if (!showSeoFields) return;
    setError("");
    setSuccess("");

    if (!formData.name || !formData.location || !formData.description) {
      setError("Please add at least project name, location, and description before generating SEO.");
      return;
    }

    try {
      setGeneratingSeo(true);
      const seo = await generateProjectSeoWithClaude(formData);
      setFormData((prev) => {
        const g = Array.isArray(prev.gallery) ? prev.gallery : [];
        const seoAlts = seo.galleryAlts || [];
        const mergedGalleryAlts = g.map(
          (_, i) => (seoAlts[i] || "").trim() || (prev.galleryAlts || [])[i] || "",
        );
        return {
          ...prev,
          seoTitle: seo.seoTitle || prev.seoTitle,
          seoDescription: seo.seoDescription || prev.seoDescription,
          seoKeywords: seo.seoKeywords?.length ? seo.seoKeywords : prev.seoKeywords,
          imageAlt: seo.imageAlt || prev.imageAlt,
          galleryAlts: alignGalleryAlts(g, mergedGalleryAlts),
        };
      });
      setSuccess("Claude generated SEO fields successfully.");
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : "Failed to generate SEO with Claude. Ensure backend is running, admin login is active, and ANTHROPIC_API_KEY is set.";
      setError(message);
    } finally {
      setGeneratingSeo(false);
    }
  };

  const handleBrochureExtract = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");
    setExtractingBrochure(true);

    try {
      const isImageBrochure = file.type.startsWith("image/");
      const isPdfBrochure = file.type === "application/pdf";
      let pageImageFiles: File[] = [];

      if (isPdfBrochure) {
        // Render visual pages in parallel with extraction for gallery use.
        // Field extraction always uses the original PDF so Claude reads every page
        // including price lists, spec sheets, amenity tables, unit configs, etc.
        pageImageFiles = await extractPdfPagesAsImages(file);
      }

      // Always send the original file to Claude for field extraction.
      // The backend uses anthropic-beta pdfs-2024-09-25 so Claude reads all PDF pages.
      const extracted = onExtractBrochure
        ? await onExtractBrochure(file)
        : await extractProjectFromBrochure(file);

      const normalizedExtracted: Record<string, unknown> = {
        ...(extracted as Record<string, unknown>),
        name: (extracted as { name?: string; projectName?: string }).name || (extracted as { projectName?: string }).projectName,
        priceRange: (extracted as { priceRange?: string; price?: string }).priceRange || (extracted as { price?: string }).price,
      };

      const fieldLabels: Record<string, string> = {
        name: "Name",
        developer: "Developer",
        location: "Location",
        area: "Area",
        type: "Type",
        status: "Status",
        priceRange: "Price Range",
        pricePerSqft: "Price/sqft",
        sizes: "Sizes",
        units: "Units",
        possession: "Possession",
        rera: "RERA",
        phone: "Phone",
        whatsapp: "WhatsApp",
        description: "Description",
        amenities: "Amenities",
        unitConfigs: "Unit Configs",
      };
      if (showSeoFields) {
        fieldLabels.seoTitle = "SEO title";
        fieldLabels.seoDescription = "SEO description";
        fieldLabels.seoKeywords = "SEO keywords";
      }

      const filled: string[] = [];
      const updates: Partial<Project> = {};

      for (const [key, label] of Object.entries(fieldLabels)) {
        const val = normalizedExtracted[key];
        if (val === undefined || val === null || val === "") continue;
        if (Array.isArray(val) && val.length === 0) continue;
        (updates as Record<string, unknown>)[key] = val;
        filled.push(label);
      }

      setFormData((prev) => ({ ...prev, ...updates }));

      if (isImageBrochure) {
        try {
          const mediaUrl = await uploadImage(file, String((updates.name as string) || formData.name || "Project brochure image"));
          setFormData((prev) => {
            const nextGallery = Array.from(
              new Set([...(Array.isArray(prev.gallery) ? prev.gallery : []), mediaUrl]),
            );
            return {
              ...prev,
              ...updates,
              image: mediaUrl,
              gallery: nextGallery,
              galleryAlts: alignGalleryAlts(nextGallery, prev.galleryAlts),
            };
          });
          if (filled.length > 0) {
            filled.push("Brochure Image");
          }
        } catch {
          setError("Brochure fields extracted, but brochure image upload failed. You can upload images manually.");
        }
      }

      if (isPdfBrochure) {
        try {
          const uploadedUrls = await Promise.all(
            pageImageFiles.map((pageImageFile, index) =>
              uploadImage(
                pageImageFile,
                String((updates.name as string) || formData.name || `Project brochure page ${index + 1}`),
              ),
            ),
          );

          if (uploadedUrls.length > 0) {
            const coverImageUrl = uploadedUrls[0];

            setFormData((prev) => {
              const nextGallery = Array.from(
                new Set([...(Array.isArray(prev.gallery) ? prev.gallery : []), ...uploadedUrls]),
              );
              return {
                ...prev,
                ...updates,
                image: coverImageUrl || prev.image,
                gallery: nextGallery,
                galleryAlts: alignGalleryAlts(nextGallery, prev.galleryAlts),
              };
            });
            filled.push(`Brochure Images (${uploadedUrls.length})`);
          }
        } catch {
          setError(
            "Brochure fields extracted. Could not extract images from PDF, so please upload images manually.",
          );
        }
      }

      setSuccess(
        filled.length > 0
          ? `Claude filled ${filled.length} field(s): ${filled.join(", ")}. Review and save.`
          : "Brochure processed but no fields could be extracted. Try a clearer image or PDF."
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Brochure extraction failed"));
    } finally {
      setExtractingBrochure(false);
      if (brochureFileRef.current) brochureFileRef.current.value = "";
    }
  };

  const replaceImportedSection = <
    T extends { title?: string; lead?: string; body?: string; intro?: string },
  >(
    prev: T | undefined,
    imported: T | undefined,
  ): T => {
    if (!imported) return (prev || {}) as T;
    const next: T = { ...(prev || {}) } as T;
    (["title", "lead", "body", "intro"] as const).forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(imported, key)) {
        next[key] = imported[key];
      }
    });
    return next;
  };

  const mergeGoogleDocImport = (imported: GoogleDocWriteupImport): string[] => {
    const filled: string[] = [];
    const section = imported.detailSections || {};
    const addonFaqCount = imported.faqAddonCount ?? imported.faqs?.length ?? 0;

    const hasText = (v?: string) => Boolean(String(v || "").trim());
    const setIf = (label: string, ok: boolean) => {
      if (ok) filled.push(label);
    };

    setIf("Name", hasText(imported.name));
    setIf("Slug", hasText(imported.slug) && !initialData?.slug?.trim());
    setIf("Developer", hasText(imported.developer) || hasText(imported.builder));
    setIf("Location", hasText(imported.location));
    setIf("Area", hasText(imported.area));
    setIf("Type", hasText(imported.type));
    setIf("Status", hasText(imported.status));
    setIf("Price range", hasText(imported.priceRange) || hasText(imported.price));
    setIf("Price/sqft", hasText(imported.pricePerSqft));
    setIf("Sizes", hasText(imported.sizes));
    setIf("Units", hasText(imported.units));
    setIf("Possession", hasText(imported.possession));
    setIf("RERA", hasText(imported.rera));
    setIf("Hero title", hasText(imported.heroTitle));
    setIf("Display name", hasText(imported.publicDisplayName));
    setIf("SEO title", hasText(imported.seoTitle));
    setIf("SEO description", hasText(imported.seoDescription));
    setIf("SEO keywords", Boolean(imported.seoKeywords?.length));
    setIf("Description", hasText(imported.description));
    setIf("Amenity chips", Boolean(imported.amenities?.length));
    setIf(
      `Unit cards (${imported.unitConfigs?.length || 0})`,
      Boolean(imported.unitConfigs?.length),
    );
    setIf("About section", Boolean(section.about?.title || section.about?.lead || section.about?.body));
    setIf(
      "Floor plans section",
      Boolean(section.unitConfiguration?.title || section.unitConfiguration?.body),
    );
    setIf("Location section", Boolean(section.location?.title || section.location?.body));
    setIf("Amenities section", Boolean(section.amenities?.title || section.amenities?.body));
    setIf("Developer section", Boolean(section.developer?.title || section.developer?.body));
    setIf("FAQ intro", Boolean(section.faq?.intro));
    setIf("Expert opinion", Boolean(section.expertOpinion?.title || section.expertOpinion?.body));

    const existingFaqCount = normalizeFaqInputs(formData.faqs).length;
    const totalFaqs =
      imported.mergedFaqs?.length ??
      normalizeFaqInputs(mergeProjectFaqsForImport(formData, imported.faqs || [])).length;
    filled.push(
      `FAQs (${totalFaqs} total: ${existingFaqCount} kept + standards filled in + ${addonFaqCount} from doc)`,
    );

    setFormData((prev) => {
      const next: Project = { ...prev };
      if (hasText(imported.name)) next.name = imported.name!.trim();
      if (hasText(imported.slug) && !initialData?.slug?.trim()) next.slug = imported.slug!.trim();
      if (hasText(imported.developer) || hasText(imported.builder)) {
        const dev = (imported.developer || imported.builder || "").trim();
        next.developer = dev;
        next.builder = dev;
      }
      if (hasText(imported.location)) next.location = imported.location!.trim();
      if (hasText(imported.area)) next.area = imported.area!.trim();
      if (hasText(imported.type)) next.type = imported.type!.trim();
      if (hasText(imported.status)) next.status = imported.status!.trim();
      if (hasText(imported.priceRange) || hasText(imported.price)) {
        const price = (imported.priceRange || imported.price || "").trim();
        next.priceRange = price;
        next.price = price;
      }
      if (hasText(imported.pricePerSqft)) next.pricePerSqft = imported.pricePerSqft!.trim();
      if (hasText(imported.sizes)) next.sizes = imported.sizes!.trim();
      if (hasText(imported.units)) next.units = imported.units!.trim();
      if (hasText(imported.possession)) next.possession = imported.possession!.trim();
      if (hasText(imported.rera)) next.rera = imported.rera!.trim();
      if (hasText(imported.heroTitle)) next.heroTitle = imported.heroTitle!.trim();
      if (hasText(imported.publicDisplayName)) next.publicDisplayName = imported.publicDisplayName!.trim();
      if (hasText(imported.seoTitle)) next.seoTitle = imported.seoTitle!.trim();
      if (hasText(imported.seoDescription)) next.seoDescription = imported.seoDescription!.trim();
      if (imported.seoKeywords?.length) next.seoKeywords = imported.seoKeywords;
      if (hasText(imported.description)) next.description = imported.description!.trim();
      if (imported.amenities?.length) next.amenities = imported.amenities;
      if (imported.unitConfigs?.length) {
        next.unitConfigs = imported.unitConfigs.map((c) => ({
          type: c.type || "",
          size: c.size || "",
          price: c.price || "",
        }));
      }

      const prevSections = prev.detailSections || {};
      next.detailSections = {
        ...prevSections,
        about: replaceImportedSection(prevSections.about, section.about),
        unitConfiguration: replaceImportedSection(prevSections.unitConfiguration, section.unitConfiguration),
        location: replaceImportedSection(prevSections.location, section.location),
        amenities: replaceImportedSection(prevSections.amenities, section.amenities),
        developer: replaceImportedSection(prevSections.developer, section.developer),
        faq: replaceImportedSection(prevSections.faq, section.faq),
        expertOpinion: replaceImportedSection(prevSections.expertOpinion, section.expertOpinion),
      };

      const mergedProject: Project = { ...next };
      const mergedFaqs = imported.mergedFaqs?.length
        ? normalizeFaqInputs(imported.mergedFaqs)
        : normalizeFaqInputs(mergeProjectFaqsForImport(mergedProject, imported.faqs || []));
      next.faqs = mergedFaqs;

      return next;
    });

    return filled;
  };

  const runWriteupImport = async (input: { url?: string; file?: File }) => {
    setImportingWriteup(true);
    setError("");
    setSuccess("");
    try {
      const imported = await importProjectWriteup({
        url: input.url,
        file: input.file,
        project: formData,
      });
      const filled = mergeGoogleDocImport(imported);
      const meta = imported._meta;
      const warnParts = (meta?.warnings || []).filter(Boolean);
      const aiNote = meta?.aiUsed
        ? "Claude filled listing fields, amenity chips, and unit pricing cards when found in the doc."
        : "Claude was not used — template parser filled SEO/sections only.";
      const stillManual = "Still add cover, gallery, and map if needed — then Save.";
      setSuccess(
        filled.length > 0
          ? `Write-up imported: ${filled.join(", ")}. ${aiNote} ${stillManual}${
              warnParts.length ? ` Notes: ${warnParts.join(" ")}` : ""
            }`
          : "Write-up imported but no fields were detected. Use the Propz Google Doc / DOCX write-up template.",
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Write-up import failed"));
    } finally {
      setImportingWriteup(false);
      if (writeupDocxRef.current) writeupDocxRef.current.value = "";
    }
  };

  const handleGoogleDocImport = async () => {
    const url = googleDocUrl.trim();
    if (!url) {
      setError("Paste a Google Docs link, or upload a .docx write-up.");
      return;
    }
    await runWriteupImport({ url });
  };

  const handleWriteupDocx = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (
      !/\.docx$/i.test(file.name) &&
      file.type !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      setError("Please upload a .docx file (Word export of the write-up).");
      return;
    }
    setGoogleDocUrl("");
    await runWriteupImport({ file });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {/* Write-up import — fills form immediately (no save-first / no brochure required) */}
      {showSeoFields ? (
        <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50 p-5">
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-semibold text-emerald-900">
                Import write-up (Claude auto-fill)
              </h3>
              <p className="text-xs text-emerald-800 mt-1">
                <strong>Recommended:</strong> upload a .docx (Google Docs → File → Download → Microsoft Word).
                Claude fills name, pricing, unit cards, amenity chips, SEO, section copy, and FAQs from the Propz
                write-up — review, add cover/gallery/map, then Save. You do <strong>not</strong> need to save the
                project first. Google Doc links also work when the API can reach Google; on some hosts the link
                fails and .docx is more reliable.
                Writer guide:{" "}
                <code className="rounded bg-emerald-100 px-1 text-[11px]">docs/PROPZ-PROJECT-CONTENT-GUIDE.md</code>
                {" · "}
                <a
                  href="https://docs.google.com/document/d/1zY9i2HgaA1LzHZd9M0qPyZatyvZid1wz0nkczkjHZrg/edit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  master template
                </a>
                {" "}(File → Make a copy). Share Google Docs as “Anyone with the link can view”.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                ref={writeupDocxRef}
                type="file"
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => void handleWriteupDocx(e.target.files)}
              />
              <Button
                type="button"
                className="bg-emerald-700 hover:bg-emerald-800 text-white shrink-0"
                disabled={importingWriteup}
                onClick={() => writeupDocxRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                {importingWriteup ? "Importing…" : "Upload .docx write-up"}
              </Button>
              <p className="text-[11px] text-emerald-800/80">
                Primary path for content writers — Propz write-up .docx, not the sales brochure PDF.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input
                value={googleDocUrl}
                onChange={(e) => setGoogleDocUrl(e.target.value)}
                placeholder="Or paste Google Docs link: https://docs.google.com/document/d/.../edit"
                className="bg-white flex-1"
                disabled={importingWriteup}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleGoogleDocImport()}
                disabled={importingWriteup || !googleDocUrl.trim()}
                className="border-emerald-400 bg-white text-emerald-900 hover:bg-emerald-100 shrink-0"
              >
                {importingWriteup ? "Importing…" : "Import from Google Doc"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Brochure Auto-Extract */}
      <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-blue-900">
              Auto-fill basics from Brochure (PDF / Image)
            </h3>
            <p className="text-xs text-blue-700 mt-1">
              Optional: Claude reads a sales brochure for name, price, amenities, unit configs.
              Prefer the write-up import above for full page copy — brochure is not required first.
            </p>
          </div>
          <div>
            <input
              ref={brochureFileRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={handleBrochureExtract}
            />
            <Button
              type="button"
              onClick={() => brochureFileRef.current?.click()}
              disabled={extractingBrochure}
              className="bg-blue-700 hover:bg-blue-800 text-white shrink-0"
            >
              {extractingBrochure ? "Reading brochure..." : "Fetch from Brochure"}
            </Button>
          </div>
        </div>
      </div>

      {/* SEO auto-fill */}
      {showSeoFields ? (
      <div className="flex flex-wrap gap-3 items-center">
        <Button
          type="button"
          variant="outline"
          onClick={handleAutoSeo}
          disabled={generatingSeo}
        >
          {generatingSeo ? "Generating SEO with Claude..." : "Auto Fill SEO with Claude"}
        </Button>
        <p className="text-xs text-gray-500">
          Uses current form data to generate title, description, keywords, and alt texts.
        </p>
      </div>
      ) : null}

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      <ProjectCompletenessMeter formData={formData} />

      <AdminSectionShell
        step={1}
        id="admin-section-hero"
        title="Hero & gallery"
        description="Top of the live project page — carousel, title band, and CTAs. Upload images or choose from Media Library."
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">Project name *</label>
            <Input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g., DSR EVOQ"
              required
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Slug / URL</label>
            <Input
              type="text"
              name="slug"
              value={(formData.slug || "").trim()}
              onChange={handleChange}
              placeholder="e.g. isha-hilife"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              URL: <span className="font-mono">/projects/.../{(formData.slug || "slug")}</span>
            </p>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">Hero title (banner H1)</label>
          <Textarea
            name="heroTitle"
            value={formData.heroTitle || ""}
            onChange={handleChange}
            rows={2}
            placeholder="Long SEO-style H1 under the gallery (optional — defaults to project name)"
            className="text-sm leading-relaxed"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-2 block text-sm font-medium">Cover image *</label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="url"
              name="image"
              value={formData.image}
              onChange={handleChange}
              placeholder="https://… or upload / Media Library"
              required
              className="min-w-[200px] flex-1"
            />
            <input
              ref={coverFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => void handleDirectImageUpload(e.target.files, "cover")}
            />
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              disabled={directUploading === "cover"}
              onClick={() => coverFileRef.current?.click()}
            >
              {directUploading === "cover" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Upload
            </Button>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setMediaPicker({ kind: "cover" })}
            >
              <FolderOpen className="h-4 w-4" /> Media Library
            </Button>
          </div>
          {formData.image ? (
            <img src={formData.image} alt={formData.imageAlt || formData.name || "preview"} className="mt-2 h-28 w-auto rounded border object-cover" />
          ) : null}
          <div className="mt-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Cover image alt (SEO)</label>
            <Input type="text" name="imageAlt" value={formData.imageAlt || ""} onChange={handleChange} placeholder="Describe the hero photo" maxLength={200} />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">Gallery images</label>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <input
              ref={galleryFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={(e) => void handleDirectImageUpload(e.target.files, "gallery")}
            />
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              disabled={directUploading === "gallery"}
              onClick={() => galleryFileRef.current?.click()}
            >
              {directUploading === "gallery" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Upload images
            </Button>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setMediaPicker({ kind: "gallery" })}
            >
              <FolderOpen className="h-4 w-4" /> Media Library
            </Button>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setGalleryPickerOpen(true)}
            >
              <FolderOpen className="h-4 w-4" /> Bulk add from library
            </Button>
            <span className="text-xs text-muted-foreground">Shown in hero mosaic + lightbox</span>
          </div>
          {Array.isArray(formData.gallery) && formData.gallery.length > 0 ? (
            <div className="mb-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {formData.gallery.map((url, i) => (
                <div key={`gallery-${i}-${url.slice(-24)}`} className="space-y-2 rounded-lg border bg-background p-3">
                  <div className="relative inline-block max-w-full">
                    <img src={url} alt="" className="h-28 w-full max-w-xs rounded border object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => {
                          const g = (prev.gallery as string[]).filter((_, idx) => idx !== i);
                          const a = (prev.galleryAlts || []).filter((_, idx) => idx !== i);
                          return { ...prev, gallery: g, galleryAlts: alignGalleryAlts(g, a) };
                        })
                      }
                      className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-xs text-white"
                      aria-label={`Remove gallery image ${i + 1}`}
                    >
                      ✕
                    </button>
                  </div>
                  <Input
                    type="text"
                    value={alignGalleryAlts(formData.gallery, formData.galleryAlts)[i] || ""}
                    onChange={(e) => updateGalleryAltAt(i, e.target.value)}
                    placeholder={`Alt text — image ${i + 1}`}
                    maxLength={200}
                  />
                </div>
              ))}
            </div>
          ) : null}
          <Textarea
            value={Array.isArray(formData.gallery) ? formData.gallery.join(", ") : ""}
            onChange={(e) => handleArrayChange("gallery", e.target.value)}
            placeholder="Or paste image URLs separated by commas"
            rows={2}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">Location *</label>
            <Input type="text" name="location" value={formData.location} onChange={handleChange} placeholder="Whitefield, Bangalore" required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Area *</label>
            <Input type="text" name="area" value={formData.area} onChange={handleChange} placeholder="Whitefield" required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Google Maps link</label>
            <div className="flex gap-2">
              <Input type="url" name="locationLink" value={formData.locationLink || ""} onChange={(e) => applyMapLinkSuggestion(e.target.value)} placeholder="Paste Maps URL" />
              <Button type="button" variant="outline" onClick={() => applyMapLinkSuggestion(formData.locationLink || "")}>Use</Button>
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Developer *</label>
            <Input type="text" name="developer" value={formData.developer} onChange={handleChange} placeholder="DSR Group" required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Type</label>
            <Select value={formData.type} onValueChange={(v) => handleSelectChange("type", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="apartment">Apartment</SelectItem>
                <SelectItem value="villa">Villa</SelectItem>
                <SelectItem value="plot">Plot</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Status</label>
            <Select value={formData.status} onValueChange={(v) => handleSelectChange("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Ready to Move">Ready to Move</SelectItem>
                <SelectItem value="Under Construction">Under Construction</SelectItem>
                <SelectItem value="New Launch">New Launch</SelectItem>
                <SelectItem value="Upcoming">Upcoming</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Phone</label>
            <Input type="text" name="phone" value={formData.phone} onChange={handleChange} />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">WhatsApp</label>
            <Input type="text" name="whatsapp" value={formData.whatsapp} onChange={handleChange} />
          </div>
        </div>
      </AdminSectionShell>

      <AdminSectionShell step={2} id="admin-section-highlights" title="Quick highlights" description="Stats strip directly under the hero on the live page.">
        <AdminHighlightsEditor
          project={formData}
          highlightItems={formData.highlightItems || []}
          onChange={(highlightItems) => setFormData((prev) => ({ ...prev, highlightItems }))}
        />
      </AdminSectionShell>

      <AdminSectionShell
        step={3}
        id="admin-section-floor-plans"
        title="Floor plans, pricing & master plan"
        description="Unit floor plans + pricing cards, and the site master plan (same block on the live project page)."
      >
        <AdminFloorPlansSectionEditor
          project={formData}
          title={ds.unitConfiguration?.title || ""}
          lead={ds.unitConfiguration?.lead || ""}
          guestMessage={ds.unitConfiguration?.intro || ""}
          body={ds.unitConfiguration?.body || ""}
          onTitleChange={(v) => patchDetailSection("unitConfiguration", "title", v)}
          onLeadChange={(v) => patchDetailSection("unitConfiguration", "lead", v)}
          onGuestMessageChange={(v) => patchDetailSection("unitConfiguration", "intro", v)}
          onBodyChange={(v) => patchDetailSection("unitConfiguration", "body", v)}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 border-t border-border/60 pt-4">
          <div>
            <label className="mb-2 block text-sm font-medium">Price range *</label>
            <Input type="text" name="priceRange" value={formData.priceRange} onChange={handleChange} required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Price per sq.ft *</label>
            <Input type="text" name="pricePerSqft" value={formData.pricePerSqft} onChange={handleChange} required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Sizes *</label>
            <Input type="text" name="sizes" value={formData.sizes} onChange={handleChange} placeholder="2, 3, 4 BHK" required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Units *</label>
            <Input type="text" name="units" value={formData.units} onChange={handleChange} required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Possession *</label>
            <Input type="text" name="possession" value={formData.possession} onChange={handleChange} required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">RERA *</label>
            <Input type="text" name="rera" value={formData.rera} onChange={handleChange} required />
          </div>
        </div>

        <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Unit cards (floor plan images)</p>
              <p className="mt-1 text-xs text-muted-foreground">Each row = one card on the live Floor Plans section.</p>
            </div>
            <button type="button" onClick={handleAddUnitConfig} className="shrink-0 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              + Add unit
            </button>
          </div>
        {formData.unitConfigs && formData.unitConfigs.length > 0 ? (
          <div className="space-y-4">
            {formData.unitConfigs.map((config, index) => (
              <div
                key={index}
                className="rounded-lg border border-gray-200 bg-gray-50/80 p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-800">
                    Unit {index + 1}
                    {config.type ? ` · ${config.type}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveUnitConfig(index)}
                    className="text-xs font-medium text-red-600 hover:text-red-800"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Type (e.g. 3.5 BHK)
                    </label>
                    <Input
                      type="text"
                      value={config.type || ""}
                      onChange={(e) =>
                        handleUnitConfigChange(index, "type", e.target.value)
                      }
                      placeholder="3.5 BHK"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Price
                    </label>
                    <Input
                      type="text"
                      value={config.price || ""}
                      onChange={(e) =>
                        handleUnitConfigChange(index, "price", e.target.value)
                      }
                      placeholder="₹1.84 Cr Onwards"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Super built-up area (sqft)
                    </label>
                    <Input
                      type="text"
                      value={config.superBuiltUp || ""}
                      onChange={(e) =>
                        handleUnitConfigChange(index, "superBuiltUp", e.target.value)
                      }
                      placeholder="2279"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Carpet area (sqft)
                    </label>
                    <Input
                      type="text"
                      value={config.carpetArea || ""}
                      onChange={(e) =>
                        handleUnitConfigChange(index, "carpetArea", e.target.value)
                      }
                      placeholder="1562"
                    />
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-white p-3">
                  <label className="mb-2 block text-xs font-medium text-gray-700">
                    Floor plan image
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100 sm:w-44">
                      {config.floorPlanUrl ? (
                        <img
                          src={config.floorPlanUrl}
                          alt={
                            config.floorPlanAlt ||
                            `${config.type || "Unit"} floor plan preview`
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-gray-400">
                          No image yet
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={(el) => {
                            floorPlanFileRefs.current[index] = el;
                          }}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) =>
                            void handleDirectImageUpload(e.target.files, "floorPlan", index)
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          disabled={directUploading === `floorPlan-${index}`}
                          onClick={() => floorPlanFileRefs.current[index]?.click()}
                        >
                          {directUploading === `floorPlan-${index}` ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          {config.floorPlanUrl ? "Replace upload" : "Upload"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={() => setMediaPicker({ kind: "floorPlan", index })}
                        >
                          <FolderOpen className="h-4 w-4" />
                          Media Library
                        </Button>
                        {config.floorPlanUrl ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => clearFloorPlanImage(index)}
                          >
                            Remove image
                          </Button>
                        ) : null}
                      </div>
                      <Input
                        type="url"
                        value={config.floorPlanUrl || ""}
                        onChange={(e) =>
                          handleUnitConfigChange(index, "floorPlanUrl", e.target.value)
                        }
                        placeholder="Or paste image URL (https://…)"
                        className="text-xs"
                      />
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-700">
                          Floor plan alt text
                        </label>
                        <Input
                          type="text"
                          value={config.floorPlanAlt || ""}
                          onChange={(e) =>
                            handleUnitConfigChange(index, "floorPlanAlt", e.target.value)
                          }
                          placeholder={
                            config.type
                              ? `${config.type} floor plan — ${formData.name || "project"}`
                              : "e.g. 3 BHK floor plan — Project name"
                          }
                          className="text-xs"
                        />
                      </div>
                      <p className="text-[11px] text-gray-500">
                        Upload a file, choose from Media Library, or paste a URL. Alt text helps SEO and accessibility. Save project after editing.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-gray-300 py-8 text-center text-gray-500">
            <p className="text-sm">No unit configurations yet</p>
            <p className="mt-1 text-xs">Add units to power the Floor Plans & Pricing section</p>
          </div>
        )}
        </div>

        <div
          id="admin-section-master-plan"
          className="space-y-3 border-t border-border/60 pt-4"
        >
          <MasterPlanEditor
            value={formData.masterPlan as ProjectMasterPlan}
            onChange={(masterPlan) =>
              setFormData((prev) => ({
                ...prev,
                masterPlan: masterPlan as Project["masterPlan"],
              }))
            }
          />
        </div>
      </AdminSectionShell>

      <AdminSectionShell step={4} id="admin-section-about" title="About" description="Project details section on the live page. Import from Google Doc fills this block.">
        <AdminProjectAboutEditor
          project={formData}
          description={formData.description || ""}
          aboutTitle={ds.about?.title || ""}
          aboutLead={ds.about?.lead || ""}
          aboutBodyExtra={ds.about?.body || ""}
          onDescriptionChange={(description) => setFormData((prev) => ({ ...prev, description }))}
          onAboutTitleChange={(v) => patchDetailSection("about", "title", v)}
          onAboutLeadChange={(v) => patchDetailSection("about", "lead", v)}
          onAboutBodyExtraChange={(v) => patchDetailSection("about", "body", v)}
        />
      </AdminSectionShell>

      <AdminSectionShell step={5} id="admin-section-amenities" title="Amenities" description="Tab icons + section copy. Why Choose cards are auto-generated from amenities.">
        <div>
          <label className="mb-2 block text-sm font-medium">Amenity list (comma separated)</label>
          <Textarea
            value={Array.isArray(formData.amenities) ? formData.amenities.join(", ") : ""}
            onChange={(e) => handleArrayChange("amenities", e.target.value)}
            placeholder="Swimming Pool, Gym, Clubhouse, …"
            rows={3}
          />
        </div>
        <AdminSectionCopyFields
          defaults={sectionDefaults.amenities}
          title={ds.amenities?.title ?? ""}
          lead={ds.amenities?.lead ?? ""}
          body={ds.amenities?.body ?? ""}
          onTitleChange={(v) => patchDetailSection("amenities", "title", v)}
          onLeadChange={(v) => patchDetailSection("amenities", "lead", v)}
          onBodyChange={(v) => patchDetailSection("amenities", "body", v)}
          richLead
        />
      </AdminSectionShell>

      <AdminSectionShell step={6} id="admin-section-location" title="Location and Neighbourhood" description="Map + nearby places. Location fields are in Section 1 (Hero).">
        <AdminSectionCopyFields
          defaults={sectionDefaults.location}
          title={ds.location?.title ?? ""}
          lead={ds.location?.lead ?? ""}
          body={ds.location?.body ?? ""}
          onTitleChange={(v) => patchDetailSection("location", "title", v)}
          onLeadChange={(v) => patchDetailSection("location", "lead", v)}
          onBodyChange={(v) => patchDetailSection("location", "body", v)}
          richLead
          bodyRows={8}
        />
        <ProjectLocationCmsFields formData={formData} setFormData={setFormData} />
      </AdminSectionShell>

      <AdminSectionShell step={7} id="admin-section-videos" title="Videos & Instagram" description="Only shown when at least one URL is set.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">YouTube URL</label>
            <Input type="url" name="youtubeUrl" value={formData.youtubeUrl || ""} onChange={handleChange} placeholder="https://youtube.com/watch?v=…" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Instagram reel URL</label>
            <Input type="url" name="instagramReelUrl" value={formData.instagramReelUrl || ""} onChange={handleChange} placeholder="https://instagram.com/reel/…" />
          </div>
        </div>
        <AdminSectionCopyFields
          defaults={sectionDefaults.videos}
          title={ds.videos?.title ?? ""}
          lead={ds.videos?.lead ?? ""}
          body={ds.videos?.body ?? ""}
          onTitleChange={(v) => patchDetailSection("videos", "title", v)}
          onLeadChange={(v) => patchDetailSection("videos", "lead", v)}
          onBodyChange={(v) => patchDetailSection("videos", "body", v)}
          showBody={false}
        />
      </AdminSectionShell>

      <AdminSectionShell step={8} id="admin-section-virtual-tour" title="360° virtual view" description="Optional — only shown when 360 image is set.">
        <div>
          <label className="mb-2 block text-sm font-medium">360° image</label>
          <div className="flex items-center gap-2">
            <Input type="url" name="virtualTour" value={formData.virtualTour || ""} onChange={handleChange} className="flex-1" placeholder="Media Library or paste URL" />
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setMediaPicker({ kind: "virtualTour" })}
            >
              <FolderOpen className="h-4 w-4" /> Media Library
            </Button>
          </div>
        </div>
        <AdminSectionCopyFields
          defaults={sectionDefaults.virtualTour}
          title={ds.virtualTour?.title ?? ""}
          lead={ds.virtualTour?.lead ?? ""}
          body={ds.virtualTour?.body ?? ""}
          onTitleChange={(v) => patchDetailSection("virtualTour", "title", v)}
          onLeadChange={(v) => patchDetailSection("virtualTour", "lead", v)}
          onBodyChange={(v) => patchDetailSection("virtualTour", "body", v)}
          showBody={false}
        />
      </AdminSectionShell>

      <AdminSectionShell step={9} id="admin-section-developer" title="Developer profile" description="Shown when developer name is set (Section 1).">
        {showSeoFields ? (
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium">Assigned developer profile</label>
            <Select value={String(formData.developerId || "") || "unassigned"} onValueChange={(v) => handleSelectChange("developerId", v === "unassigned" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Select developer" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {developerOptions.map((item) => (
                  <SelectItem key={item._id} value={item._id}>{item.name} (@{item.username})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <AdminSectionCopyFields
          defaults={sectionDefaults.developer}
          title={ds.developer?.title ?? ""}
          lead={ds.developer?.lead ?? ""}
          body={ds.developer?.body ?? ""}
          onTitleChange={(v) => patchDetailSection("developer", "title", v)}
          onLeadChange={(v) => patchDetailSection("developer", "lead", v)}
          onBodyChange={(v) => patchDetailSection("developer", "body", v)}
          richLead
          bodyRows={5}
        />
      </AdminSectionShell>

      <AdminSectionShell step={10} id="admin-section-expert" title="Expert opinion" description="Leave body empty to use auto-generated expert note.">
        <AdminSectionCopyFields
          defaults={sectionDefaults.expertOpinion}
          title={ds.expertOpinion?.title ?? ""}
          lead={ds.expertOpinion?.lead ?? ""}
          body={ds.expertOpinion?.body ?? ""}
          onTitleChange={(v) => patchDetailSection("expertOpinion", "title", v)}
          onLeadChange={(v) => patchDetailSection("expertOpinion", "lead", v)}
          onBodyChange={(v) => patchDetailSection("expertOpinion", "body", v)}
          showLead={false}
          bodyRows={6}
          bodyPlaceholder="Full expert note (3–5 sentences). Leave empty for auto text."
        />
      </AdminSectionShell>

      <AdminSectionShell step={11} id="admin-section-faq" title="FAQs" description="Section heading + Q&A accordion on the live page.">
        <AdminFaqSectionEditor
          project={formData}
          detailSections={ds}
          faqs={formData.faqs || []}
          onDetailSectionsChange={(detailSections) => setFormData((prev) => ({ ...prev, detailSections }))}
          onFaqsChange={(faqs) => setFormData((prev) => ({ ...prev, faqs }))}
        />
      </AdminSectionShell>

      <AdminSectionShell step={12} id="admin-section-similar" title="Similar projects" description="Projects are picked automatically — edit heading only if needed.">
        <AdminSectionCopyFields
          defaults={sectionDefaults.similarProjects}
          title={ds.similarProjects?.title ?? ""}
          lead={ds.similarProjects?.lead ?? ""}
          body={ds.similarProjects?.body ?? ""}
          onTitleChange={(v) => patchDetailSection("similarProjects", "title", v)}
          onLeadChange={(v) => patchDetailSection("similarProjects", "lead", v)}
          onBodyChange={(v) => patchDetailSection("similarProjects", "body", v)}
          showBody={false}
        />
      </AdminSectionShell>

      <AdminSectionShell
        step={14}
        id="admin-section-visibility"
        title="Visibility & homepage flags"
        description="Control homepage collections and publish state."
      >
        <ProjectVisibilityCmsFields formData={formData} setFormData={setFormData} />
      </AdminSectionShell>

      <AdminSectionShell
        step={15}
        id="admin-section-page-layout"
        title="Page layout (CMS)"
        description="Enterprise CMS blocks — reorder, edit, and publish a custom block layout for this project's public page. Legacy sections keep rendering until you publish."
      >
        <ProjectLayoutEditor
          value={formData.pageLayout as ProjectPageLayout}
          onChange={(pageLayout) => setFormData((prev) => ({ ...prev, pageLayout: pageLayout as Project["pageLayout"] }))}
          onSeedFromLegacy={handleSeedLayoutFromLegacy}
          onPublish={() => void handlePublishLayout()}
          onRollback={() => void handleRollbackLayout()}
          publishing={layoutPublishing}
        />
        {!projectId ? (
          <p className="text-xs text-muted-foreground">
            Save the project first to publish or roll back the block layout — editing and seeding work immediately.
          </p>
        ) : null}
      </AdminSectionShell>

      {showSeoFields ? (
        <AdminSectionShell step={13} id="admin-section-seo" title="SEO & publish" description="Meta tags + brochure files. Google Doc import fills SEO fields.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Public display name</label>
              <Input name="publicDisplayName" value={formData.publicDisplayName || ""} onChange={handleChange} placeholder="Short card label (optional)" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Approval status</label>
              <Select value={String(formData.approvalStatus || "draft")} onValueChange={(v) => handleSelectChange("approvalStatus", v as "draft" | "approved" | "rejected")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 border-t border-border/60 pt-4">
            <div>
              <label className="mb-2 block text-sm font-medium">Brochure PDF</label>
              <div className="flex flex-wrap gap-2">
                <Input
                  type="url"
                  name="brochureUrl"
                  value={formData.brochureUrl || ""}
                  onChange={handleChange}
                  placeholder="URL, upload, or Media Library"
                  className="min-w-[160px] flex-1"
                />
                <input
                  ref={brochurePdfFileRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void handleDirectDocUpload(e.target.files, "brochure")}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  disabled={directUploading === "brochure"}
                  onClick={() => brochurePdfFileRef.current?.click()}
                >
                  {directUploading === "brochure" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Upload
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  onClick={() => setMediaPicker({ kind: "brochure" })}
                >
                  <FolderOpen className="h-4 w-4" /> Media Library
                </Button>
              </div>
              {formData.brochureUrl ? (
                <a
                  href={formData.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  View current brochure
                </a>
              ) : null}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Cost sheet</label>
              <div className="flex flex-wrap gap-2">
                <Input
                  type="url"
                  name="costSheetUrl"
                  value={formData.costSheetUrl || ""}
                  onChange={handleChange}
                  placeholder="URL, upload, or Media Library"
                  className="min-w-[160px] flex-1"
                />
                <input
                  ref={costSheetFileRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void handleDirectDocUpload(e.target.files, "costSheet")}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  disabled={directUploading === "costSheet"}
                  onClick={() => costSheetFileRef.current?.click()}
                >
                  {directUploading === "costSheet" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Upload
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  onClick={() => setMediaPicker({ kind: "costSheet" })}
                >
                  <FolderOpen className="h-4 w-4" /> Media Library
                </Button>
              </div>
              {formData.costSheetUrl ? (
                <a
                  href={formData.costSheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  View current cost sheet
                </a>
              ) : null}
            </div>
          </div>
          <div className="space-y-3 border-t border-border/60 pt-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">SEO title</label>
              <Input name="seoTitle" value={formData.seoTitle || ""} onChange={handleChange} maxLength={200} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">SEO description</label>
              <Textarea name="seoDescription" value={formData.seoDescription || ""} onChange={handleChange} rows={3} maxLength={320} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">SEO keywords (comma separated)</label>
              <Input value={(formData.seoKeywords || []).join(", ")} onChange={(e) => handleArrayChange("seoKeywords", e.target.value)} />
            </div>
          </div>
          <ProjectSeoCmsFields formData={formData} setFormData={setFormData} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => setMediaPicker({ kind: "ogImage" })}
            >
              <FolderOpen className="h-4 w-4" /> Media Library (OG image)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => setMediaPicker({ kind: "favicon" })}
            >
              <FolderOpen className="h-4 w-4" /> Media Library (Favicon)
            </Button>
            {formData.favicon ? (
              <span className="self-center text-xs text-muted-foreground truncate max-w-[220px]">
                Favicon set
              </span>
            ) : null}
          </div>
        </AdminSectionShell>
      ) : (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <p className="text-sm font-medium">Brochure & cost sheet</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Brochure</label>
              <div className="flex flex-wrap gap-2">
                <div className="min-w-0 flex-1 rounded-md border bg-muted/30 px-3 py-2 text-sm text-muted-foreground truncate">
                  {formData.brochureUrl ? "Selected" : "Not selected"}
                </div>
                <input
                  ref={brochurePdfFileRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void handleDirectDocUpload(e.target.files, "brochure")}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  disabled={directUploading === "brochure"}
                  onClick={() => brochurePdfFileRef.current?.click()}
                >
                  {directUploading === "brochure" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Upload
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  onClick={() => setMediaPicker({ kind: "brochure" })}
                >
                  <FolderOpen className="h-4 w-4" /> Media Library
                </Button>
              </div>
              {formData.brochureUrl ? (
                <a
                  href={formData.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  View brochure
                </a>
              ) : null}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Cost sheet</label>
              <div className="flex flex-wrap gap-2">
                <div className="min-w-0 flex-1 rounded-md border bg-muted/30 px-3 py-2 text-sm text-muted-foreground truncate">
                  {formData.costSheetUrl ? "Selected" : "Not selected"}
                </div>
                <input
                  ref={costSheetFileRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void handleDirectDocUpload(e.target.files, "costSheet")}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  disabled={directUploading === "costSheet"}
                  onClick={() => costSheetFileRef.current?.click()}
                >
                  {directUploading === "costSheet" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Upload
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  onClick={() => setMediaPicker({ kind: "costSheet" })}
                >
                  <FolderOpen className="h-4 w-4" /> Media Library
                </Button>
              </div>
              {formData.costSheetUrl ? (
                <a
                  href={formData.costSheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  View cost sheet
                </a>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={isLoading} className="bg-blue-600">
          {isLoading ? "Saving..." : submitLabel}
        </Button>
      </div>

      <MediaPicker
        open={Boolean(mediaPicker)}
        onOpenChange={(open) => {
          if (!open) setMediaPicker(null);
        }}
        title="Choose media"
        description="Upload a new file or select one from the Media Library."
        allowUpload
        folder="projects"
        acceptTypes={
          mediaPicker?.kind === "brochure" || mediaPicker?.kind === "costSheet"
            ? ["document", "brochure", "image"]
            : mediaPicker?.kind === "favicon"
              ? ["image", "icon", "logo"]
              : ["image", "logo"]
        }
        onSelect={(asset) => {
          const url = asset.fileUrl;
          const kind = mediaPicker?.kind;
          if (!kind) return;
          if (kind === "cover") {
            setFormData((prev) => ({
              ...prev,
              image: url,
              imageAlt: prev.imageAlt || asset.altText || asset.title || prev.imageAlt,
            }));
          } else if (kind === "gallery") {
            setFormData((prev) => {
              const prevG = Array.isArray(prev.gallery) ? prev.gallery : [];
              const nextGallery = [...prevG, url];
              const nextAlts = alignGalleryAlts(nextGallery, prev.galleryAlts);
              const idx = nextGallery.length - 1;
              nextAlts[idx] = asset.altText || asset.title || nextAlts[idx] || "";
              return { ...prev, gallery: nextGallery, galleryAlts: nextAlts };
            });
          } else if (kind === "virtualTour") {
            setFormData((prev) => ({ ...prev, virtualTour: url }));
          } else if (kind === "brochure") {
            setFormData((prev) => ({ ...prev, brochureUrl: url }));
          } else if (kind === "costSheet") {
            setFormData((prev) => ({ ...prev, costSheetUrl: url }));
          } else if (kind === "favicon") {
            setFormData((prev) => ({ ...prev, favicon: url }));
          } else if (kind === "ogImage") {
            setFormData((prev) => ({ ...prev, ogImage: url }));
          } else if (kind === "floorPlan" && typeof mediaPicker.index === "number") {
            const unitIndex = mediaPicker.index;
            setFormData((prev) => ({
              ...prev,
              unitConfigs: (prev.unitConfigs || []).map((config, i) =>
                i === unitIndex
                  ? {
                      ...config,
                      floorPlanUrl: url,
                      floorPlanAlt:
                        asset.altText ||
                        asset.title ||
                        config.floorPlanAlt ||
                        "",
                    }
                  : config,
              ),
            }));
          }
          setMediaPicker(null);
        }}
      />

      <MediaPicker
        open={galleryPickerOpen}
        onOpenChange={setGalleryPickerOpen}
        multi
        max={60}
        title="Bulk add gallery images"
        description="Select multiple images from the Media Library to append to the gallery."
        acceptTypes={["image"]}
        folder="projects"
        onSelect={() => {}}
        onSelectMany={(assets) => {
          setFormData((prev) => {
            const prevG = Array.isArray(prev.gallery) ? prev.gallery : [];
            const newUrls = assets.map((a) => a.fileUrl).filter((url) => !prevG.includes(url));
            const nextGallery = [...prevG, ...newUrls];
            const nextAlts = alignGalleryAlts(nextGallery, prev.galleryAlts);
            assets.forEach((a, i) => {
              const idx = prevG.length + i;
              if (idx < nextGallery.length && !nextAlts[idx]) {
                nextAlts[idx] = a.altText || a.title || "";
              }
            });
            return { ...prev, gallery: nextGallery, galleryAlts: nextAlts };
          });
        }}
      />
    </form>
  );
};

export default ProjectForm;
