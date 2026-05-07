import React, { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import * as pdfjsLib from "pdfjs-dist";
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
import { Project } from "@/services/projectService";
import { generateProjectSeoWithClaude, extractProjectFromBrochure } from "@/services/seoService";
import { apiClient } from "@/lib/apiClient";
import { parseGoogleMapLocation } from "@/lib/mapLocation";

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
      developer: "",
      location: "",
      locationLink: "",
      area: "",
      type: "apartment" as const,
      status: "New Launch" as const,
      priceRange: "",
      pricePerSqft: "",
      sizes: "",
      units: "",
      description: "",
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
      favicon: "",
      unitConfigs: [] as { type: string; size: string; price: string }[],
      phone: "",
      whatsapp: "",
      virtualTour: "",
      brochureUrl: "",
      costSheetUrl: "",
      developerId: "",
    };

    if (!data) {
      return defaults;
    }

    return {
      ...data,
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
      unitConfigs: Array.isArray(data.unitConfigs)
        ? data.unitConfigs
        : Array.isArray(data.unitConfigs) === false && data.unitConfigs
        ? [data.unitConfigs]
        : [],
    };
  };

  const [formData, setFormData] = useState<Project>(normalizeData(initialData));

  useEffect(() => {
    if (initialData) {
      setFormData(normalizeData(initialData));
    }
  }, [initialData]);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadingVirtualTour, setUploadingVirtualTour] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingBrochureAsset, setUploadingBrochureAsset] = useState(false);
  const [uploadingCostSheetAsset, setUploadingCostSheetAsset] = useState(false);
  const [generatingSeo, setGeneratingSeo] = useState(false);
  const [extractingBrochure, setExtractingBrochure] = useState(false);
  const [developerOptions, setDeveloperOptions] = useState<DeveloperOption[]>([]);
  const MAX_PDF_PAGES_FOR_GALLERY = 8;
  const coverFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const virtualTourFileRef = useRef<HTMLInputElement>(null);
  const brochureFileRef = useRef<HTMLInputElement>(null);
  const brochureAssetRef = useRef<HTMLInputElement>(null);
  const costSheetAssetRef = useRef<HTMLInputElement>(null);
  const faviconFileRef = useRef<HTMLInputElement>(null);

  const uploadImage = async (file: File, altText: string): Promise<string> => {
    if (onUploadAsset) return onUploadAsset(file, altText);
    const fd = new FormData();
    fd.append("file", file);
    if (altText) fd.append("altText", altText);
    const res = await apiClient.post("/admin/upload", fd);
    return res.data.data.fileUrl as string;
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

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadImage(file, formData.imageAlt || "");
      setFormData((prev) => ({ ...prev, image: url }));
    } catch {
      setError("Cover image upload failed. Please try again.");
    } finally {
      setUploadingCover(false);
      if (coverFileRef.current) coverFileRef.current.value = "";
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingGallery(true);
    try {
      const urls = await Promise.all(files.map((f) => uploadImage(f, "")));
      setFormData((prev) => {
        const prevG = Array.isArray(prev.gallery) ? prev.gallery : [];
        const nextGallery = [...prevG, ...urls];
        return {
          ...prev,
          gallery: nextGallery,
          galleryAlts: alignGalleryAlts(nextGallery, prev.galleryAlts),
        };
      });
    } catch {
      setError("Gallery upload failed. Please try again.");
    } finally {
      setUploadingGallery(false);
      if (galleryFileRef.current) galleryFileRef.current.value = "";
    }
  };

  const handleFaviconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFavicon(true);
    try {
      const url = await uploadImage(file, `${formData.name || "Project"} favicon`);
      setFormData((prev) => ({ ...prev, favicon: url }));
    } catch {
      setError("Favicon upload failed. Please try again.");
    } finally {
      setUploadingFavicon(false);
      if (faviconFileRef.current) faviconFileRef.current.value = "";
    }
  };

  const handleVirtualTourUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingVirtualTour(true);
    try {
      const url = await uploadImage(file, `${formData.name || "Project"} 360 view`);
      setFormData((prev) => ({ ...prev, virtualTour: url }));
    } catch {
      setError("360 image upload failed. Please try again.");
    } finally {
      setUploadingVirtualTour(false);
      if (virtualTourFileRef.current) virtualTourFileRef.current.value = "";
    }
  };

  const handleBrochureAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBrochureAsset(true);
    try {
      const url = await uploadImage(file, `${formData.name || "Project"} brochure`);
      setFormData((prev) => ({ ...prev, brochureUrl: url }));
    } catch {
      setError("Brochure upload failed. Please try again.");
    } finally {
      setUploadingBrochureAsset(false);
      if (brochureAssetRef.current) brochureAssetRef.current.value = "";
    }
  };

  const handleCostSheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCostSheetAsset(true);
    try {
      const url = await uploadImage(file, `${formData.name || "Project"} cost sheet`);
      setFormData((prev) => ({ ...prev, costSheetUrl: url }));
    } catch {
      setError("Cost sheet upload failed. Please try again.");
    } finally {
      setUploadingCostSheetAsset(false);
      if (costSheetAssetRef.current) costSheetAssetRef.current.value = "";
    }
  };

  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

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
    setFormData((prev) => ({
      ...prev,
      locationLink: link,
      // Do not overwrite user-entered fields; fill only when empty.
      location: prev.location?.trim() ? prev.location : parsed.location || prev.location,
      area: prev.area?.trim() ? prev.area : parsed.area || prev.area,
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
        { type: "", size: "", price: "" },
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
    field: keyof { type: string; size: string; price: string },
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      unitConfigs: (prev.unitConfigs || []).map((config, i) =>
        i === index ? { ...config, [field]: value } : config
      ),
    }));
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
      // Make sure unitConfigs is included
      const g = Array.isArray(formData.gallery) ? formData.gallery : [];
      const submitData = {
        ...formData,
        gallery: g,
        galleryAlts: alignGalleryAlts(g, formData.galleryAlts),
        unitConfigs: formData.unitConfigs && formData.unitConfigs.length > 0 
          ? formData.unitConfigs 
          : [],
      };
      
      await onSubmit(submitData);
      setSuccess("Project saved successfully!");
    } catch (err) {
      setError(getApiErrorMessage(err, "Error saving project"));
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {/* Brochure Auto-Extract */}
      <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-blue-900">
              Auto-fill from Brochure (PDF / Image)
            </h3>
            <p className="text-xs text-blue-700 mt-1">
              Upload your project brochure — Claude reads it and fills all fields automatically:
              name, price, amenities, unit configs, and more.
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Project Name */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Project Name *
          </label>
          <Input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g., DSR EVOQ"
            required
          />
        </div>

        {/* Developer */}
        <div>
          <label className="block text-sm font-medium mb-2">Developer *</label>
          <Input
            type="text"
            name="developer"
            value={formData.developer}
            onChange={handleChange}
            placeholder="e.g., DSR Group"
            required
          />
        </div>

        {showSeoFields ? (
          <div>
            <label className="block text-sm font-medium mb-2">Assigned Developer</label>
            <Select
              value={String(formData.developerId || "") || "unassigned"}
              onValueChange={(value) =>
                handleSelectChange("developerId", value === "unassigned" ? "" : value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a developer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {developerOptions.map((item) => (
                  <SelectItem key={item._id} value={item._id}>
                    {item.name} (@{item.username})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        {/* Location */}
        <div>
          <label className="block text-sm font-medium mb-2">Location *</label>
          <Input
            type="text"
            name="location"
            value={formData.location}
            onChange={handleChange}
            placeholder="e.g., Whitefield, Bangalore"
            required
          />
        </div>

        {/* Location Link */}
        <div>
          <label className="block text-sm font-medium mb-2">Google Maps Link</label>
          <div className="flex gap-2">
            <Input
              type="url"
              name="locationLink"
              value={formData.locationLink || ""}
              onChange={(e) => applyMapLinkSuggestion(e.target.value)}
              placeholder="Paste Google Maps link"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => applyMapLinkSuggestion(formData.locationLink || "")}
            >
              Use Link
            </Button>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Paste a Google Maps URL and we auto-fill Location + Area (you can still edit manually).
          </p>
        </div>

        {/* Area */}
        <div>
          <label className="block text-sm font-medium mb-2">Area *</label>
          <Input
            type="text"
            name="area"
            value={formData.area}
            onChange={handleChange}
            placeholder="e.g., Whitefield"
            required
          />
        </div>

        {/* Type */}
        <div>
          <label className="block text-sm font-medium mb-2">Type *</label>
          <Select value={formData.type} onValueChange={(value) => handleSelectChange("type", value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="apartment">Apartment</SelectItem>
              <SelectItem value="villa">Villa</SelectItem>
              <SelectItem value="plot">Plot</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium mb-2">Status *</label>
          <Select value={formData.status} onValueChange={(value) => handleSelectChange("status", value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Ready to Move">Ready to Move</SelectItem>
              <SelectItem value="Under Construction">Under Construction</SelectItem>
              <SelectItem value="New Launch">New Launch</SelectItem>
              <SelectItem value="Upcoming">Upcoming</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Approval Status */}
        {showSeoFields ? (
          <div>
            <label className="block text-sm font-medium mb-2">Approval Status</label>
            <Select
              value={String(formData.approvalStatus || "draft")}
              onValueChange={(value) =>
                handleSelectChange("approvalStatus", value as "draft" | "approved" | "rejected")
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : null}

        {/* Price Range */}
        <div>
          <label className="block text-sm font-medium mb-2">Price Range *</label>
          <Input
            type="text"
            name="priceRange"
            value={formData.priceRange}
            onChange={handleChange}
            placeholder="e.g., ₹1.23 Cr"
            required
          />
        </div>

        {/* Price Per SqFt */}
        <div>
          <label className="block text-sm font-medium mb-2">Price Per Sq.ft *</label>
          <Input
            type="text"
            name="pricePerSqft"
            value={formData.pricePerSqft}
            onChange={handleChange}
            placeholder="e.g., ₹8,500/sq.ft"
            required
          />
        </div>

        {/* Sizes */}
        <div>
          <label className="block text-sm font-medium mb-2">Sizes *</label>
          <Input
            type="text"
            name="sizes"
            value={formData.sizes}
            onChange={handleChange}
            placeholder="e.g., 2, 3, 4 BHK"
            required
          />
        </div>

        {/* Units */}
        <div>
          <label className="block text-sm font-medium mb-2">Units *</label>
          <Input
            type="text"
            name="units"
            value={formData.units}
            onChange={handleChange}
            placeholder="e.g., 700+ units"
            required
          />
        </div>

        {/* Possession */}
        <div>
          <label className="block text-sm font-medium mb-2">Possession *</label>
          <Input
            type="text"
            name="possession"
            value={formData.possession}
            onChange={handleChange}
            placeholder="e.g., 2028"
            required
          />
        </div>

        {/* RERA */}
        <div>
          <label className="block text-sm font-medium mb-2">RERA *</label>
          <Input
            type="text"
            name="rera"
            value={formData.rera}
            onChange={handleChange}
            placeholder="RERA Registration Number"
            required
          />
        </div>

        {/* Phone */}
        <div>
          <label className="block text-sm font-medium mb-2">Phone</label>
          <Input
            type="text"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Contact phone number"
          />
        </div>

        {/* WhatsApp */}
        <div>
          <label className="block text-sm font-medium mb-2">WhatsApp</label>
          <Input
            type="text"
            name="whatsapp"
            value={formData.whatsapp}
            onChange={handleChange}
            placeholder="WhatsApp number"
          />
        </div>

        {/* 360 Image URL */}
        <div>
          <label className="block text-sm font-medium mb-2">360 Image URL</label>
          <div className="flex gap-2 items-center">
            <Input
              type="url"
              name="virtualTour"
              value={formData.virtualTour || ""}
              onChange={handleChange}
              placeholder="https://your-domain.com/uploads/project-360.jpg or upload below"
              className="flex-1"
            />
            <input
              ref={virtualTourFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleVirtualTourUpload}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => virtualTourFileRef.current?.click()}
              disabled={uploadingVirtualTour}
              className="shrink-0"
            >
              {uploadingVirtualTour ? "Uploading…" : "Upload File"}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-1">Use the uploaded 360 image URL (no third-party embed links).</p>
          {formData.virtualTour && (
            <img
              src={formData.virtualTour}
              alt={`${formData.name || "Project"} 360 preview`}
              className="mt-2 h-28 w-full rounded object-cover border"
            />
          )}
        </div>

        {/* Brochure PDF URL / Upload */}
        <div>
          <label className="block text-sm font-medium mb-2">Brochure</label>
          <div className="flex gap-2 items-center">
            {showSeoFields ? (
              <Input
                type="url"
                name="brochureUrl"
                value={formData.brochureUrl || ""}
                onChange={handleChange}
                placeholder="https://example.com/brochure.pdf"
              />
            ) : (
              <div className="flex-1 rounded-md border border-input bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                {formData.brochureUrl ? "Brochure uploaded" : "Upload brochure file"}
              </div>
            )}
            <input
              ref={brochureAssetRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={handleBrochureAssetUpload}
            />
            <Button type="button" variant="outline" onClick={() => brochureAssetRef.current?.click()} disabled={uploadingBrochureAsset}>
              {uploadingBrochureAsset ? "Uploading..." : "Upload"}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {showSeoFields ? "Publicly accessible PDF link for download" : "Upload brochure directly (no URL needed)."}
          </p>
          {!showSeoFields && formData.brochureUrl ? (
            <a
              href={formData.brochureUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-xs text-primary underline underline-offset-2"
            >
              View uploaded brochure
            </a>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Cost Sheet URL</label>
          <div className="flex gap-2 items-center">
            {showSeoFields ? (
              <Input
                type="url"
                name="costSheetUrl"
                value={formData.costSheetUrl || ""}
                onChange={handleChange}
                placeholder="https://example.com/cost-sheet.pdf"
              />
            ) : (
              <div className="flex-1 rounded-md border border-input bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                {formData.costSheetUrl ? "Cost sheet uploaded" : "Upload cost sheet file"}
              </div>
            )}
            <input
              ref={costSheetAssetRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={handleCostSheetUpload}
            />
            <Button type="button" variant="outline" onClick={() => costSheetAssetRef.current?.click()} disabled={uploadingCostSheetAsset}>
              {uploadingCostSheetAsset ? "Uploading..." : "Upload"}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {showSeoFields ? "Attach cost sheet PDF/image for admin review." : "Upload cost sheet directly (no URL needed)."}
          </p>
          {!showSeoFields && formData.costSheetUrl ? (
            <a
              href={formData.costSheetUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-xs text-primary underline underline-offset-2"
            >
              View uploaded cost sheet
            </a>
          ) : null}
        </div>

        {/* Cover Image */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">Cover Image *</label>
          <div className="flex gap-2 items-center">
            <Input
              type="url"
              name="image"
              value={formData.image}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg or upload below"
              required
              className="flex-1"
            />
            <input
              ref={coverFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleCoverUpload}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => coverFileRef.current?.click()}
              disabled={uploadingCover}
              className="shrink-0"
            >
              {uploadingCover ? "Uploading…" : "Upload File"}
            </Button>
          </div>
          {formData.image && (
            <img src={formData.image} alt={formData.imageAlt || formData.name || "preview"} className="mt-2 h-28 w-auto rounded object-cover border" />
          )}
          <div className="mt-2">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Image alt text <span className="text-gray-400">(SEO — below this cover image only)</span>
            </label>
            <Input
              type="text"
              name="imageAlt"
              value={formData.imageAlt || ""}
              onChange={handleChange}
              placeholder="e.g. 3 BHK apartment exterior view at Whitefield Bangalore"
              maxLength={200}
            />
            <p className="text-[11px] text-gray-500 mt-1">
              {(formData.imageAlt || "").length}/200 · Aim for a clear, specific description (often ~80–125 characters).
            </p>
          </div>
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium mb-2">Description *</label>
        <Textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Project description"
          rows={4}
          required
        />
      </div>

      {/* SEO Metadata — brochure upload fills these in the same AI pass; use Auto Fill only to regenerate from current form */}
      {showSeoFields ? (
      <div className="grid grid-cols-1 gap-4 border border-gray-200 rounded-lg p-4 bg-gray-50">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">SEO & search preview</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Brochure upload can fill these automatically, or use “Auto Fill SEO”. Each gallery image has its own alt field below that image.
            </p>
          </div>
        </div>

        {(() => {
          const gallery = Array.isArray(formData.gallery) ? formData.gallery : [];
          const alts = alignGalleryAlts(gallery, formData.galleryAlts);
          const missingCoverAlt = Boolean((formData.image || "").trim()) && !(formData.imageAlt || "").trim();
          const missingGalleryAltIdx = gallery
            .map((url, i) => (!(alts[i] || "").trim() ? i + 1 : null))
            .filter((x): x is number => x != null);
          if (!missingCoverAlt && missingGalleryAltIdx.length === 0) return null;
          return (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <span className="font-medium">Image SEO:</span>{" "}
              {missingCoverAlt ? "Add alt text under the cover image. " : ""}
              {missingGalleryAltIdx.length > 0
                ? `Gallery image(s) #${missingGalleryAltIdx.join(", ")} need alt text (fields are below each thumbnail).`
                : null}
            </div>
          );
        })()}

        <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-2">Search result preview</p>
          <p className="text-sm text-blue-700 truncate">
            {(formData.seoTitle || formData.name || "Project title").slice(0, 70)}
            {(formData.seoTitle || formData.name || "").length > 70 ? "…" : ""}
          </p>
          <p className="text-xs text-emerald-800 truncate mt-0.5">
            {(formData.name || "yoursite").toLowerCase().replace(/\s+/g, "")}.com › projects › …
          </p>
          <p className="text-xs text-gray-600 line-clamp-2 mt-1">
            {(formData.seoDescription || formData.description || "Meta description will appear here.").slice(0, 160)}
            {((formData.seoDescription || formData.description || "").length > 160 ? "…" : "")}
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">SEO title</label>
          <Input
            type="text"
            name="seoTitle"
            value={formData.seoTitle || ""}
            onChange={handleChange}
            placeholder="Up to ~60 characters"
            maxLength={200}
          />
          <p className="text-[11px] text-gray-500 mt-1">
            {(formData.seoTitle || "").length} chars · Target roughly 50–60 for Google title display.
          </p>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">SEO description</label>
          <Textarea
            name="seoDescription"
            value={formData.seoDescription || ""}
            onChange={handleChange}
            placeholder="140-160 characters meta description"
            rows={3}
            maxLength={320}
          />
          <p className="text-[11px] text-gray-500 mt-1">
            {(formData.seoDescription || "").length} chars · Target roughly 140–160 for the snippet.
          </p>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">SEO Keywords (comma separated)</label>
          <Input
            type="text"
            value={(formData.seoKeywords || []).join(", ")}
            onChange={(e) => handleArrayChange("seoKeywords", e.target.value)}
            placeholder="whitefield apartments, luxury flats bangalore, ..."
          />
        </div>

        {/* Favicon */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Project Favicon
            <span className="ml-1 font-normal text-gray-400">(shown in browser tab when viewing this project)</span>
          </label>
          <div className="flex items-center gap-3">
            {formData.favicon ? (
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
                <img src={formData.favicon} alt="favicon preview" className="h-6 w-6 object-contain" />
                <span className="text-xs text-gray-500 max-w-[160px] truncate">{formData.favicon.split("/").pop()}</span>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, favicon: "" }))}
                  className="ml-1 text-gray-400 hover:text-red-500 text-xs"
                >
                  ✕
                </button>
              </div>
            ) : (
              <span className="text-xs text-gray-400">No favicon set — default site favicon will be used</span>
            )}
            <input
              ref={faviconFileRef}
              type="file"
              accept="image/png,image/x-icon,image/svg+xml,image/jpeg,image/webp"
              className="hidden"
              onChange={handleFaviconUpload}
            />
            <button
              type="button"
              disabled={uploadingFavicon}
              onClick={() => faviconFileRef.current?.click()}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {uploadingFavicon ? "Uploading…" : formData.favicon ? "Change" : "Upload"}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-gray-400">
            Recommended: 32×32 or 64×64 PNG or ICO file. Square images work best.
          </p>
        </div>
      </div>
      ) : null}

      {/* Amenities */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Amenities <span className="text-gray-500">(comma separated)</span>
        </label>
        <Textarea
          value={
            Array.isArray(formData.amenities)
              ? formData.amenities.join(", ")
              : typeof formData.amenities === "string"
              ? formData.amenities
              : ""
          }
          onChange={(e) => handleArrayChange("amenities", e.target.value)}
          placeholder="Swimming Pool, Gym, Yoga Studio, Clubhouse, etc."
          rows={3}
          className="font-normal"
        />
        <p className="text-xs text-gray-500 mt-1">
          Enter each amenity separated by a comma
        </p>
      </div>

      {/* Gallery */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Gallery Images
        </label>
        {/* File upload */}
        <div className="flex gap-2 items-center mb-2">
          <input
            ref={galleryFileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleGalleryUpload}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => galleryFileRef.current?.click()}
            disabled={uploadingGallery}
          >
            {uploadingGallery ? "Uploading…" : "Upload Gallery Images"}
          </Button>
          <span className="text-xs text-gray-500">Select multiple files at once</span>
        </div>
        {/* Per-image preview + alt directly under each thumbnail */}
        {Array.isArray(formData.gallery) && formData.gallery.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
            {formData.gallery.map((url, i) => (
              <div
                key={`gallery-${i}-${url.slice(-24)}`}
                className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm space-y-2"
              >
                <div className="relative group inline-block max-w-full">
                  <img
                    src={url}
                    alt={(alignGalleryAlts(formData.gallery, formData.galleryAlts)[i] || "").trim() || `Gallery image ${i + 1}`}
                    className="h-32 w-full max-w-xs object-cover rounded border"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => {
                        const g = (prev.gallery as string[]).filter((_, idx) => idx !== i);
                        const a = (prev.galleryAlts || []).filter((_, idx) => idx !== i);
                        return { ...prev, gallery: g, galleryAlts: alignGalleryAlts(g, a) };
                      })
                    }
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-7 h-7 text-xs flex items-center justify-center opacity-90 hover:opacity-100 shadow"
                    aria-label={`Remove gallery image ${i + 1}`}
                  >
                    ✕
                  </button>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 mb-1">
                    Alt text (SEO) — image {i + 1}
                  </label>
                  <Input
                    type="text"
                    value={(alignGalleryAlts(formData.gallery, formData.galleryAlts)[i] || "")}
                    onChange={(e) => updateGalleryAltAt(i, e.target.value)}
                    placeholder="Describe this photo only (e.g. clubhouse pool at dusk)"
                    maxLength={200}
                  />
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {(alignGalleryAlts(formData.gallery, formData.galleryAlts)[i] || "").length}/200
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
        {/* URL fallback */}
        <Textarea
          value={
            Array.isArray(formData.gallery)
              ? formData.gallery.join(", ")
              : typeof formData.gallery === "string"
              ? formData.gallery
              : ""
          }
          onChange={(e) => handleArrayChange("gallery", e.target.value)}
          placeholder="Or paste image URLs separated by commas (then set each alt under its thumbnail above)"
          rows={2}
          className="font-normal"
        />
        <p className="text-xs text-gray-500 mt-1">
          Pasting URLs updates the list order; alt fields above stay aligned by position. New slots start with empty alt until you fill them.
        </p>
      </div>

      {/* Unit Configurations */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <label className="block text-sm font-medium">
            Unit Configurations <span className="text-gray-500">(optional)</span>
          </label>
          <button
            type="button"
            onClick={handleAddUnitConfig}
            className="text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded"
          >
            + Add Unit
          </button>
        </div>

        {formData.unitConfigs && formData.unitConfigs.length > 0 ? (
          <div className="space-y-3 border border-gray-200 p-4 rounded bg-gray-50">
            {formData.unitConfigs.map((config, index) => (
              <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end border-b pb-3">
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">
                    Type (e.g., 2 BHK)
                  </label>
                  <Input
                    type="text"
                    value={config.type || ""}
                    onChange={(e) =>
                      handleUnitConfigChange(index, "type", e.target.value)
                    }
                    placeholder="2 BHK"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">
                    Size (e.g., 1,200 sq.ft)
                  </label>
                  <Input
                    type="text"
                    value={config.size || ""}
                    onChange={(e) =>
                      handleUnitConfigChange(index, "size", e.target.value)
                    }
                    placeholder="1,200 sq.ft"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">
                    Price
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      value={config.price || ""}
                      onChange={(e) =>
                        handleUnitConfigChange(index, "price", e.target.value)
                      }
                      placeholder="₹1.5 Cr"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveUnitConfig(index)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 border border-dashed border-gray-300 rounded text-gray-500">
            <p>No unit configurations added yet</p>
            <p className="text-xs mt-1">Click "Add Unit" to add unit configurations</p>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isLoading} className="bg-blue-600">
          {isLoading ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
};

export default ProjectForm;
