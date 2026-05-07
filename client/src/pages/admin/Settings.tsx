import { useEffect, useRef, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, AlertCircle, Upload, Loader2, ImageIcon, Trash2 } from "lucide-react";
import { uploadLogo, updateAdminSettings } from "@/services/settingsService";
import { confirmAdminMfaSetup, disableAdminMfa, getAdminMfaStatus, startAdminMfaSetup } from "@/services/authService";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import PropzLogo from "@/assets/propz-logo.png";

export default function AdminSettings() {
  const { settings, reload } = useSiteSettings();

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [siteName, setSiteName] = useState(settings?.siteName ?? "Propz Realty");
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

  const currentLogo = settings?.logoUrl || PropzLogo;

  const refreshMfaStatus = async () => {
    try {
      const status = await getAdminMfaStatus();
      setMfaEnabled(Boolean(status.enabled));
    } catch {
      // ignore status failures in UI
    }
  };

  useEffect(() => {
    void refreshMfaStatus();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Only JPG, PNG, or WEBP images are accepted.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("File must be under 2 MB.");
      return;
    }

    setError("");
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleUploadLogo = async () => {
    if (!logoFile) return;
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      await uploadLogo(logoFile);
      reload();
      setSuccess("Logo updated successfully! It will appear on the site immediately.");
      setLogoFile(null);
      setLogoPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setError("Failed to upload logo. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = async () => {
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      await updateAdminSettings({ logoUrl: "" });
      reload();
      setSuccess("Logo removed. The default logo is now shown.");
    } catch {
      setError("Failed to remove logo.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveName = async () => {
    if (!siteName.trim()) return;
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      await updateAdminSettings({ siteName: siteName.trim() });
      reload();
      setSuccess("Site name updated.");
    } catch {
      setError("Failed to update site name.");
    } finally {
      setUploading(false);
    }
  };

  const handleStartMfaSetup = async () => {
    setMfaLoading(true);
    setError("");
    setSuccess("");
    try {
      const data = await startAdminMfaSetup();
      setSetupSecret(data.secret || "");
      setSetupOtpAuthUrl(data.otpauthUrl || "");
      setBackupCodes([]);
      setSuccess("MFA setup started. Add the secret in your authenticator app and confirm with a code.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start MFA setup.");
    } finally {
      setMfaLoading(false);
    }
  };

  const handleConfirmMfaSetup = async () => {
    setMfaLoading(true);
    setError("");
    setSuccess("");
    try {
      const data = await confirmAdminMfaSetup(setupCode);
      setBackupCodes(Array.isArray(data.backupCodes) ? data.backupCodes : []);
      setSetupCode("");
      setSetupSecret("");
      setSetupOtpAuthUrl("");
      setMfaEnabled(true);
      setSuccess("MFA enabled successfully. Save your backup codes now.");
      await refreshMfaStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to confirm MFA setup.");
    } finally {
      setMfaLoading(false);
    }
  };

  const handleDisableMfa = async () => {
    setMfaLoading(true);
    setError("");
    setSuccess("");
    try {
      await disableAdminMfa({
        code: disableCode.trim(),
        backupCode: disableBackupCode.trim(),
      });
      setMfaEnabled(false);
      setDisableCode("");
      setDisableBackupCode("");
      setBackupCodes([]);
      setSuccess("MFA disabled successfully.");
      await refreshMfaStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to disable MFA.");
    } finally {
      setMfaLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Site Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your website logo and branding.</p>
        </div>

        {success && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700">{success}</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Logo section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-primary" />
              Website Logo
            </CardTitle>
            <CardDescription>
              Upload a new logo (JPG, PNG, or WEBP — max 2 MB). It will appear in the top navbar across the entire site.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Current logo preview */}
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">Current logo</p>
              <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-muted/30 px-5 py-4">
                <img
                  src={currentLogo}
                  alt="Current logo"
                  className="h-12 max-w-[180px] object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).src = PropzLogo; }}
                />
                {settings?.logoUrl && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-auto gap-2 text-destructive hover:border-destructive/50 hover:bg-destructive/5"
                    onClick={() => void handleRemoveLogo()}
                    disabled={uploading}
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </Button>
                )}
              </div>
            </div>

            {/* Upload new logo */}
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">Upload new logo</p>
              <div
                className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border/60 bg-muted/20 px-6 py-8 text-center transition-colors hover:border-primary/40 hover:bg-primary/5"
                onClick={() => fileInputRef.current?.click()}
              >
                {logoPreview ? (
                  <img src={logoPreview} alt="Preview" className="h-14 max-w-[200px] object-contain" />
                ) : (
                  <Upload className="h-8 w-8 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {logoPreview ? logoFile?.name : "Click to choose a file"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">JPG, PNG, WEBP · max 2 MB</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            </div>

            <Button
              onClick={() => void handleUploadLogo()}
              disabled={!logoFile || uploading}
              className="gap-2"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploading ? "Uploading…" : "Upload Logo"}
            </Button>
          </CardContent>
        </Card>

        {/* Site name section */}
        <Card>
          <CardHeader>
            <CardTitle>Site Name</CardTitle>
            <CardDescription>
              Displayed as the alt text for the logo and in browser tabs.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Input
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder="Propz Realty"
              className="max-w-xs"
            />
            <Button onClick={() => void handleSaveName()} disabled={uploading || !siteName.trim()}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Admin MFA Security</CardTitle>
            <CardDescription>
              Add an authenticator app second-factor for admin login only. This does not affect the public website UI.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Current status: <span className="font-medium text-foreground">{mfaEnabled ? "Enabled" : "Disabled"}</span>
            </p>

            {!mfaEnabled && (
              <div className="space-y-3 rounded-lg border border-border/60 p-4">
                <Button onClick={() => void handleStartMfaSetup()} disabled={mfaLoading}>
                  {mfaLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Start MFA Setup
                </Button>
                {setupSecret && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Secret key (add to authenticator app):</p>
                    <Input value={setupSecret} readOnly />
                    {setupOtpAuthUrl ? (
                      <a className="text-xs text-primary underline" href={setupOtpAuthUrl}>
                        otpauth link
                      </a>
                    ) : null}
                    <Input
                      placeholder="Enter 6-digit code from app"
                      value={setupCode}
                      onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                    <Button onClick={() => void handleConfirmMfaSetup()} disabled={mfaLoading || setupCode.length !== 6}>
                      Confirm and Enable MFA
                    </Button>
                  </div>
                )}
              </div>
            )}

            {mfaEnabled && (
              <div className="space-y-3 rounded-lg border border-border/60 p-4">
                <p className="text-sm text-muted-foreground">To disable MFA, verify with authenticator code or backup code.</p>
                <Input
                  placeholder="Authenticator code (6 digits)"
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
                <Input
                  placeholder="Backup code (optional)"
                  value={disableBackupCode}
                  onChange={(e) => setDisableBackupCode(e.target.value)}
                />
                <Button variant="destructive" onClick={() => void handleDisableMfa()} disabled={mfaLoading}>
                  Disable MFA
                </Button>
              </div>
            )}

            {backupCodes.length > 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
                <p className="mb-2 text-sm font-medium text-amber-800">Save these backup codes in a safe place:</p>
                <div className="grid grid-cols-2 gap-2">
                  {backupCodes.map((code) => (
                    <code key={code} className="rounded bg-white px-2 py-1 text-xs text-amber-900">{code}</code>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
