import { useEffect, useRef, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminFaqEditor from "@/components/admin/AdminFaqEditor";
import AdminNavLinksEditor from "@/components/admin/AdminNavLinksEditor";
import MediaPicker from "@/components/admin/MediaPicker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle,
  AlertCircle,
  Upload,
  Loader2,
  ImageIcon,
  Trash2,
  ChevronUp,
  ChevronDown,
  Images,
  Plus,
  FolderOpen,
} from "lucide-react";
import {
  uploadLogo,
  updateAdminSettings,
  uploadHeroBanner,
  uploadSettingsAsset,
  type HomeHeroBanner,
} from "@/services/settingsService";
import { confirmAdminMfaSetup, disableAdminMfa, getAdminMfaStatus, startAdminMfaSetup } from "@/services/authService";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import PropzLogo from "@/assets/propz-logo.png";
import { DEFAULT_HOME_FAQS, normalizeFaqInputs } from "@/lib/projectFaqs";
import {
  DEFAULT_CONTACT,
  DEFAULT_DESKTOP_LINKS,
  DEFAULT_FOOTER,
  DEFAULT_FOOTER_COLUMNS,
  DEFAULT_HEADER_CTAS,
  mergeContact,
  mergeFooter,
  mergeNavigation,
  type SiteBrandingSettings,
  type SiteContactSettings,
  type SiteFooterColumn,
  type SiteFooterSettings,
  type SiteNavCta,
  type SiteNavigationSettings,
} from "@/lib/siteSettings";

const MAX_HERO_BANNERS = 6;

function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function AdminSettings() {
  const { settings, contact: ctxContact, branding: ctxBranding, navigation: ctxNav, footer: ctxFooter, reload } =
    useSiteSettings();

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [homeFaqs, setHomeFaqs] = useState(() => normalizeFaqInputs(settings?.homeFaqs));
  const [heroBanners, setHeroBanners] = useState<HomeHeroBanner[]>(() => settings?.homeHeroBanners || []);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaLoading, setMfaLoading] = useState(false);
  const [setupSecret, setSetupSecret] = useState("");
  const [setupOtpAuthUrl, setSetupOtpAuthUrl] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [disableCode, setDisableCode] = useState("");
  const [disableBackupCode, setDisableBackupCode] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const darkLogoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const seoImageInputRef = useRef<HTMLInputElement>(null);
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);
  const [brandingPickerField, setBrandingPickerField] = useState<
    null | "darkLogoUrl" | "faviconUrl" | "defaultSeoImageUrl"
  >(null);

  const [contact, setContact] = useState<SiteContactSettings>(() => mergeContact(ctxContact));
  const [branding, setBranding] = useState<SiteBrandingSettings>(() => ({ ...ctxBranding }));
  const [navigation, setNavigation] = useState<SiteNavigationSettings>(() => mergeNavigation(ctxNav));
  const [footer, setFooter] = useState<SiteFooterSettings>(() => mergeFooter(ctxFooter));

  const currentLogo = branding.logoUrl || settings?.logoUrl || PropzLogo;

  useEffect(() => {
    setHomeFaqs(normalizeFaqInputs(settings?.homeFaqs));
    setHeroBanners(settings?.homeHeroBanners || []);
    setContact(mergeContact(settings?.contact || ctxContact));
    setBranding({
      siteName: settings?.branding?.siteName || settings?.siteName || "Propz Realty",
      logoUrl: settings?.branding?.logoUrl || settings?.logoUrl || "",
      darkLogoUrl: settings?.branding?.darkLogoUrl || "",
      faviconUrl: settings?.branding?.faviconUrl || "",
      defaultSeoImageUrl: settings?.branding?.defaultSeoImageUrl || "",
    });
    setNavigation(mergeNavigation(settings?.navigation || ctxNav));
    setFooter(mergeFooter(settings?.footer || ctxFooter));
  }, [settings]);

  const refreshMfaStatus = async () => {
    try {
      const status = await getAdminMfaStatus();
      setMfaEnabled(Boolean(status.enabled));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void refreshMfaStatus();
  }, []);

  const flash = (ok: string) => {
    setSuccess(ok);
    setError("");
  };
  const fail = (msg: string) => {
    setError(msg);
    setSuccess("");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/x-icon", "image/vnd.microsoft.icon"];
    if (!allowed.includes(file.type) && !file.name.endsWith(".ico")) {
      fail("Only JPG, PNG, WEBP, or ICO images are accepted.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      fail("File must be under 2 MB.");
      return;
    }
    setError("");
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleUploadLogo = async () => {
    if (!logoFile) return;
    setUploading(true);
    try {
      await uploadLogo(logoFile);
      reload();
      flash("Logo updated successfully.");
      setLogoFile(null);
      setLogoPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      fail("Failed to upload logo.");
    } finally {
      setUploading(false);
    }
  };

  const uploadBrandingAsset = async (
    file: File | undefined,
    field: keyof Pick<SiteBrandingSettings, "darkLogoUrl" | "faviconUrl" | "defaultSeoImageUrl">,
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadSettingsAsset(file);
      const next = { ...branding, [field]: url };
      setBranding(next);
      await updateAdminSettings({ branding: next, logoUrl: next.logoUrl, siteName: next.siteName });
      reload();
      flash("Asset uploaded and saved.");
    } catch {
      fail("Failed to upload asset.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveContact = async () => {
    setUploading(true);
    try {
      await updateAdminSettings({ contact });
      reload();
      flash("Contact settings saved.");
    } catch {
      fail("Failed to save contact settings.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveBranding = async () => {
    setUploading(true);
    try {
      await updateAdminSettings({
        branding,
        siteName: branding.siteName,
        logoUrl: branding.logoUrl,
      });
      reload();
      flash("Branding settings saved.");
    } catch {
      fail("Failed to save branding.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveNavigation = async () => {
    setUploading(true);
    try {
      await updateAdminSettings({ navigation });
      reload();
      flash("Navigation settings saved.");
    } catch {
      fail("Failed to save navigation.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveFooter = async () => {
    setUploading(true);
    try {
      await updateAdminSettings({ footer });
      reload();
      flash("Footer settings saved.");
    } catch {
      fail("Failed to save footer.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = async () => {
    setUploading(true);
    try {
      await updateAdminSettings({ logoUrl: "", branding: { ...branding, logoUrl: "" } });
      reload();
      flash("Logo removed. Default logo is shown.");
    } catch {
      fail("Failed to remove logo.");
    } finally {
      setUploading(false);
    }
  };

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      fail("Only JPG, PNG, or WEBP images are accepted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      fail("Banner must be under 5 MB.");
      return;
    }
    if (heroBanners.length >= MAX_HERO_BANNERS) {
      fail(`Maximum ${MAX_HERO_BANNERS} hero banners allowed.`);
      return;
    }
    setError("");
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const handleUploadBanner = async () => {
    if (!bannerFile) return;
    setUploading(true);
    try {
      const updated = await uploadHeroBanner(bannerFile);
      setHeroBanners(updated.homeHeroBanners || []);
      reload();
      flash("Hero banner uploaded.");
      setBannerFile(null);
      setBannerPreview(null);
      if (bannerInputRef.current) bannerInputRef.current.value = "";
    } catch {
      fail("Failed to upload hero banner.");
    } finally {
      setUploading(false);
    }
  };

  const persistHeroBanners = async (next: HomeHeroBanner[]) => {
    setUploading(true);
    try {
      const updated = await updateAdminSettings({ homeHeroBanners: next });
      setHeroBanners(updated.homeHeroBanners || next);
      reload();
      flash("Homepage banners updated.");
    } catch {
      fail("Failed to update homepage banners.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveHomeFaqs = async () => {
    setUploading(true);
    try {
      await updateAdminSettings({ homeFaqs: normalizeFaqInputs(homeFaqs) });
      reload();
      flash("Homepage FAQs updated.");
    } catch {
      fail("Failed to save homepage FAQs.");
    } finally {
      setUploading(false);
    }
  };

  const handleStartMfaSetup = async () => {
    setMfaLoading(true);
    try {
      const data = await startAdminMfaSetup();
      setSetupSecret(data.secret || "");
      setSetupOtpAuthUrl(data.otpauthUrl || "");
      setBackupCodes([]);
      flash("MFA setup started. Confirm with authenticator code.");
    } catch (err) {
      fail(err instanceof Error ? err.message : "Failed to start MFA setup.");
    } finally {
      setMfaLoading(false);
    }
  };

  const handleConfirmMfaSetup = async () => {
    setMfaLoading(true);
    try {
      const data = await confirmAdminMfaSetup(setupCode);
      setBackupCodes(Array.isArray(data.backupCodes) ? data.backupCodes : []);
      setSetupCode("");
      setSetupSecret("");
      setSetupOtpAuthUrl("");
      setMfaEnabled(true);
      flash("MFA enabled. Save your backup codes.");
      await refreshMfaStatus();
    } catch (err) {
      fail(err instanceof Error ? err.message : "Failed to confirm MFA setup.");
    } finally {
      setMfaLoading(false);
    }
  };

  const handleDisableMfa = async () => {
    setMfaLoading(true);
    try {
      await disableAdminMfa({ code: disableCode.trim(), backupCode: disableBackupCode.trim() });
      setMfaEnabled(false);
      setDisableCode("");
      setDisableBackupCode("");
      setBackupCodes([]);
      flash("MFA disabled.");
      await refreshMfaStatus();
    } catch (err) {
      fail(err instanceof Error ? err.message : "Failed to disable MFA.");
    } finally {
      setMfaLoading(false);
    }
  };

  const updateCta = (index: number, patch: Partial<SiteNavCta>) => {
    setNavigation((prev) => ({
      ...prev,
      headerCtas: prev.headerCtas.map((c, i) => (i === index ? { ...c, ...patch } : c)),
    }));
  };

  const updateFooterColumn = (index: number, patch: Partial<SiteFooterColumn>) => {
    setFooter((prev) => ({
      ...prev,
      columns: prev.columns.map((c, i) => (i === index ? { ...c, ...patch } : c)),
    }));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Website Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Global contact, branding, navigation, and footer — single source of truth for the public site.
          </p>
        </div>

        {success ? (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700">{success}</AlertDescription>
          </Alert>
        ) : null}
        {error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Tabs defaultValue="contact" className="space-y-4">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="contact">Contact</TabsTrigger>
            <TabsTrigger value="branding">Branding</TabsTrigger>
            <TabsTrigger value="navigation">Navigation</TabsTrigger>
            <TabsTrigger value="footer">Footer</TabsTrigger>
            <TabsTrigger value="homepage">Homepage</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <TabsContent value="contact" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Contact Settings</CardTitle>
                <CardDescription>Phones, WhatsApp, email, address, hours, and social links used site-wide.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input value={contact.phonePrimary} onChange={(e) => setContact({ ...contact, phonePrimary: e.target.value })} />
                    <p className="text-[11px] text-muted-foreground">Site-wide number (8951615151). Secondary is not used.</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>WhatsApp Number</Label>
                    <Input value={contact.whatsapp} onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Email</Label>
                    <Input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Office Address</Label>
                  <Textarea rows={3} value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Google Maps Link</Label>
                    <Input value={contact.mapsUrl} onChange={(e) => setContact({ ...contact, mapsUrl: e.target.value })} placeholder="https://maps.google.com/…" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Business Hours</Label>
                    <Input value={contact.businessHours} onChange={(e) => setContact({ ...contact, businessHours: e.target.value })} />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      ["instagram", "Instagram"],
                      ["facebook", "Facebook"],
                      ["linkedin", "LinkedIn"],
                      ["youtube", "YouTube"],
                      ["x", "X"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="space-y-1.5">
                      <Label>{label}</Label>
                      <Input
                        value={contact.social[key] || ""}
                        onChange={(e) =>
                          setContact({
                            ...contact,
                            social: { ...contact.social, [key]: e.target.value },
                          })
                        }
                        placeholder="https://"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => void handleSaveContact()} disabled={uploading}>
                    {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Save Contact
                  </Button>
                  <Button type="button" variant="outline" disabled={uploading} onClick={() => setContact({ ...DEFAULT_CONTACT })}>
                    Reset to defaults
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="branding" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5 text-primary" />
                  Branding
                </CardTitle>
                <CardDescription>Site name, logos, favicon, and default SEO image (upload via Media Library–compatible URLs).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-1.5">
                  <Label>Site Name</Label>
                  <Input value={branding.siteName} onChange={(e) => setBranding({ ...branding, siteName: e.target.value })} className="max-w-md" />
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium">Primary Logo</p>
                  <div className="mb-3 flex items-center gap-4 rounded-xl border border-border/60 bg-muted/30 px-5 py-4">
                    <img src={currentLogo} alt="Logo" className="h-12 max-w-[180px] object-contain" onError={(e) => { (e.target as HTMLImageElement).src = PropzLogo; }} />
                    {(branding.logoUrl || settings?.logoUrl) ? (
                      <Button variant="outline" size="sm" className="ml-auto gap-2 text-destructive" onClick={() => void handleRemoveLogo()} disabled={uploading}>
                        <Trash2 className="h-4 w-4" /> Remove
                      </Button>
                    ) : null}
                  </div>
                  <div
                    className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border/60 bg-muted/20 px-6 py-8 text-center hover:border-primary/40"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {logoPreview ? <img src={logoPreview} alt="Preview" className="h-14 max-w-[200px] object-contain" /> : <Upload className="h-8 w-8 text-muted-foreground" />}
                    <p className="text-sm font-medium">{logoPreview ? logoFile?.name : "Click to choose logo"}</p>
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleFileChange} />
                  </div>
                  <Button className="mt-3 gap-2" onClick={() => void handleUploadLogo()} disabled={!logoFile || uploading}>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    Upload Logo
                  </Button>
                  <Button type="button" variant="outline" className="mt-3 ml-2 gap-2" disabled={uploading} onClick={() => setLogoPickerOpen(true)}>
                    <FolderOpen className="h-4 w-4" />
                    Choose from Media Library
                  </Button>
                </div>

                {(
                  [
                    ["darkLogoUrl", "Dark Logo", darkLogoInputRef],
                    ["faviconUrl", "Favicon", faviconInputRef],
                    ["defaultSeoImageUrl", "Default SEO Image", seoImageInputRef],
                  ] as const
                ).map(([field, label, ref]) => (
                  <div key={field} className="space-y-2">
                    <Label>{label}</Label>
                    {branding[field] ? (
                      <div className="flex items-center gap-3 rounded-lg border border-border/60 p-3">
                        <img src={branding[field]} alt={label} className="h-10 max-w-[120px] object-contain" />
                        <Input value={branding[field]} onChange={(e) => setBranding({ ...branding, [field]: e.target.value })} />
                        <Button type="button" variant="outline" size="sm" onClick={() => setBranding({ ...branding, [field]: "" })}>
                          Clear
                        </Button>
                      </div>
                    ) : (
                      <Input value={branding[field]} onChange={(e) => setBranding({ ...branding, [field]: e.target.value })} placeholder="https://… or upload below" />
                    )}
                    <input
                      ref={ref}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp,image/x-icon,.ico"
                      className="hidden"
                      onChange={(e) => void uploadBrandingAsset(e.target.files?.[0], field)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => ref.current?.click()}>
                        Upload {label}
                      </Button>
                      <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => setBrandingPickerField(field)}>
                        <FolderOpen className="mr-1 h-3.5 w-3.5" />
                        Library
                      </Button>
                    </div>
                  </div>
                ))}

                <Button onClick={() => void handleSaveBranding()} disabled={uploading || !branding.siteName.trim()}>
                  {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save Branding
                </Button>
              </CardContent>
            </Card>

            <MediaPicker
              open={logoPickerOpen}
              onOpenChange={setLogoPickerOpen}
              title="Choose logo"
              acceptTypes={["image", "logo", "icon"]}
              folder="branding"
              onSelect={(asset) => {
                setBranding((prev) => ({ ...prev, logoUrl: asset.fileUrl }));
                void updateAdminSettings({
                  logoUrl: asset.fileUrl,
                  branding: { ...branding, logoUrl: asset.fileUrl },
                }).then(() => {
                  reload();
                  flash("Logo selected from Media Library.");
                }).catch(() => fail("Failed to apply logo from library."));
              }}
            />
            <MediaPicker
              open={Boolean(brandingPickerField)}
              onOpenChange={(open) => {
                if (!open) setBrandingPickerField(null);
              }}
              title="Choose branding asset"
              acceptTypes={["image", "logo", "icon"]}
              onSelect={(asset) => {
                if (!brandingPickerField) return;
                const field = brandingPickerField;
                setBranding((prev) => ({ ...prev, [field]: asset.fileUrl }));
                setBrandingPickerField(null);
              }}
            />
          </TabsContent>

          <TabsContent value="navigation" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Desktop Menu</CardTitle>
                <CardDescription>Order, visibility, and internal/external links for the desktop navbar.</CardDescription>
              </CardHeader>
              <CardContent>
                <AdminNavLinksEditor
                  links={navigation.desktopLinks}
                  disabled={uploading}
                  onChange={(desktopLinks) => setNavigation({ ...navigation, desktopLinks })}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Mobile Menu</CardTitle>
                <CardDescription>Links shown in the mobile drawer. Leave empty to mirror desktop.</CardDescription>
              </CardHeader>
              <CardContent>
                <AdminNavLinksEditor
                  links={navigation.mobileLinks}
                  disabled={uploading}
                  onChange={(mobileLinks) => setNavigation({ ...navigation, mobileLinks })}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Header CTAs</CardTitle>
                <CardDescription>
                  Call / WhatsApp / link / action buttons. Tel uses secondary phone when set, otherwise primary.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {navigation.headerCtas.map((cta, index) => (
                  <div key={cta.id || index} className="grid gap-2 rounded-lg border border-border/60 p-3 sm:grid-cols-4">
                    <Input value={cta.label} disabled={uploading} onChange={(e) => updateCta(index, { label: e.target.value })} placeholder="Label" />
                    <select
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                      value={cta.type}
                      disabled={uploading}
                      onChange={(e) => updateCta(index, { type: e.target.value as SiteNavCta["type"] })}
                    >
                      <option value="tel">Call (tel)</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="link">Link</option>
                      <option value="action">Action</option>
                    </select>
                    <Input
                      value={cta.href || cta.action || ""}
                      disabled={uploading}
                      onChange={(e) =>
                        updateCta(index, cta.type === "action" ? { action: e.target.value } : { href: e.target.value })
                      }
                      placeholder={cta.type === "action" ? "custom_search" : "Optional href"}
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={cta.enabled !== false}
                          disabled={uploading}
                          onChange={(e) => updateCta(index, { enabled: e.target.checked })}
                        />
                        Visible
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={uploading}
                        onClick={() =>
                          setNavigation({
                            ...navigation,
                            headerCtas: navigation.headerCtas.filter((_, i) => i !== index),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  disabled={uploading}
                  onClick={() =>
                    setNavigation({
                      ...navigation,
                      headerCtas: [
                        ...navigation.headerCtas,
                        { id: newId("cta"), type: "tel", label: "Call", enabled: true, order: navigation.headerCtas.length },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4" /> Add CTA
                </Button>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={navigation.showAreasMenu !== false}
                    disabled={uploading}
                    onChange={(e) => setNavigation({ ...navigation, showAreasMenu: e.target.checked })}
                  />
                  Show Areas menu
                </label>
                <div className="flex gap-2">
                  <Button onClick={() => void handleSaveNavigation()} disabled={uploading}>
                    {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Save Navigation
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploading}
                    onClick={() =>
                      setNavigation({
                        desktopLinks: DEFAULT_DESKTOP_LINKS,
                        mobileLinks: DEFAULT_DESKTOP_LINKS,
                        headerCtas: DEFAULT_HEADER_CTAS,
                        showAreasMenu: true,
                      })
                    }
                  >
                    Reset defaults
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="footer" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Footer Manager</CardTitle>
                <CardDescription>Company copy, columns, legal text, and contact/social visibility.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Company Description</Label>
                  <Textarea rows={3} value={footer.companyDescription} onChange={(e) => setFooter({ ...footer, companyDescription: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Copyright (optional — leave blank for auto year + site name)</Label>
                  <Input value={footer.copyrightText} onChange={(e) => setFooter({ ...footer, copyrightText: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Disclaimer</Label>
                  <Textarea rows={4} value={footer.disclaimerText} onChange={(e) => setFooter({ ...footer, disclaimerText: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>RERA Text</Label>
                  <Textarea rows={2} value={footer.reraText} onChange={(e) => setFooter({ ...footer, reraText: e.target.value })} />
                </div>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={footer.showContact !== false} onChange={(e) => setFooter({ ...footer, showContact: e.target.checked })} />
                    Show contact section
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={footer.showSocial !== false} onChange={(e) => setFooter({ ...footer, showSocial: e.target.checked })} />
                    Show social links
                  </label>
                </div>

                {footer.columns.map((col, index) => (
                  <div key={col.id || index} className="space-y-3 rounded-xl border border-border/60 p-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="space-y-1.5">
                        <Label>Column title</Label>
                        <Input value={col.title} onChange={(e) => updateFooterColumn(index, { title: e.target.value })} />
                      </div>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={col.enabled !== false}
                          onChange={(e) => updateFooterColumn(index, { enabled: e.target.checked })}
                        />
                        Visible
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setFooter({ ...footer, columns: footer.columns.filter((_, i) => i !== index) })}
                      >
                        Remove column
                      </Button>
                    </div>
                    <AdminNavLinksEditor
                      links={col.links}
                      disabled={uploading}
                      onChange={(links) => updateFooterColumn(index, { links })}
                    />
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() =>
                    setFooter({
                      ...footer,
                      columns: [
                        ...footer.columns,
                        { id: newId("col"), title: "Links", enabled: true, order: footer.columns.length, links: [] },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4" /> Add column
                </Button>
                <div className="flex gap-2">
                  <Button onClick={() => void handleSaveFooter()} disabled={uploading}>
                    {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Save Footer
                  </Button>
                  <Button type="button" variant="outline" disabled={uploading} onClick={() => setFooter({ ...DEFAULT_FOOTER, columns: DEFAULT_FOOTER_COLUMNS })}>
                    Reset defaults
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="homepage" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Images className="h-5 w-5 text-primary" />
                  Homepage Hero Banners
                </CardTitle>
                <CardDescription>3–6 wide banner images for the homepage slider.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {heroBanners.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {heroBanners.map((banner, index) => (
                      <div key={`${banner.url}-${index}`} className="overflow-hidden rounded-xl border border-border/60 bg-muted/20">
                        <div className="aspect-[21/8] overflow-hidden bg-muted">
                          <img src={banner.url} alt={banner.alt || `Banner ${index + 1}`} className="h-full w-full object-cover" />
                        </div>
                        <div className="flex items-center justify-between gap-2 p-3">
                          <span className="text-xs font-medium text-muted-foreground">Banner {index + 1}</span>
                          <div className="flex items-center gap-1">
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={uploading || index === 0} onClick={() => void persistHeroBanners((() => { const next = [...heroBanners]; const [item] = next.splice(index, 1); next.splice(index - 1, 0, item); return next; })())}>
                              <ChevronUp className="h-4 w-4" />
                            </Button>
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={uploading || index === heroBanners.length - 1} onClick={() => void persistHeroBanners((() => { const next = [...heroBanners]; const [item] = next.splice(index, 1); next.splice(index + 1, 0, item); return next; })())}>
                              <ChevronDown className="h-4 w-4" />
                            </Button>
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8 text-destructive" disabled={uploading} onClick={() => void persistHeroBanners(heroBanners.filter((_, i) => i !== index))}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No custom banners yet.</p>
                )}
                <div
                  className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border/60 px-6 py-8 ${heroBanners.length >= MAX_HERO_BANNERS ? "pointer-events-none opacity-50" : ""}`}
                  onClick={() => bannerInputRef.current?.click()}
                >
                  {bannerPreview ? <img src={bannerPreview} alt="Preview" className="max-h-32 w-full max-w-md rounded-lg object-cover" /> : <Upload className="h-8 w-8 text-muted-foreground" />}
                  <p className="text-sm font-medium">{bannerPreview ? bannerFile?.name : "Click to choose a banner"}</p>
                  <input ref={bannerInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleBannerFileChange} />
                </div>
                <Button onClick={() => void handleUploadBanner()} disabled={!bannerFile || uploading || heroBanners.length >= MAX_HERO_BANNERS} className="gap-2">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  Upload Banner
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Homepage FAQs (SEO)</CardTitle>
                <CardDescription>Homepage FAQ rich results. Empty = built-in defaults.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <AdminFaqEditor faqs={homeFaqs} onChange={setHomeFaqs} maxItems={12} onLoadSuggested={() => setHomeFaqs([...DEFAULT_HOME_FAQS])} suggestedLabel="Load default homepage FAQs" />
                <Button onClick={() => void handleSaveHomeFaqs()} disabled={uploading}>
                  {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save homepage FAQs
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle>Admin MFA Security</CardTitle>
                <CardDescription>Authenticator second-factor for admin login only.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Current status: <span className="font-medium text-foreground">{mfaEnabled ? "Enabled" : "Disabled"}</span>
                </p>
                {!mfaEnabled ? (
                  <div className="space-y-3 rounded-lg border border-border/60 p-4">
                    <Button onClick={() => void handleStartMfaSetup()} disabled={mfaLoading}>
                      {mfaLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Start MFA Setup
                    </Button>
                    {setupSecret ? (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Secret key:</p>
                        <Input value={setupSecret} readOnly />
                        {setupOtpAuthUrl ? <a className="text-xs text-primary underline" href={setupOtpAuthUrl}>otpauth link</a> : null}
                        <Input placeholder="6-digit code" value={setupCode} onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                        <Button onClick={() => void handleConfirmMfaSetup()} disabled={mfaLoading || setupCode.length !== 6}>
                          Confirm and Enable MFA
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-3 rounded-lg border border-border/60 p-4">
                    <Input placeholder="Authenticator code" value={disableCode} onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                    <Input placeholder="Backup code (optional)" value={disableBackupCode} onChange={(e) => setDisableBackupCode(e.target.value)} />
                    <Button variant="destructive" onClick={() => void handleDisableMfa()} disabled={mfaLoading}>
                      Disable MFA
                    </Button>
                  </div>
                )}
                {backupCodes.length > 0 ? (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
                    <p className="mb-2 text-sm font-medium text-amber-800">Save these backup codes:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {backupCodes.map((code) => (
                        <code key={code} className="rounded bg-white px-2 py-1 text-xs text-amber-900">{code}</code>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
