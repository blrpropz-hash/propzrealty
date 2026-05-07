import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, KeyRound, Loader2 } from "lucide-react";
import { clearAdminMfaTicket, getAdminMfaTicket, verifyAdminMfaLogin } from "@/services/authService";

const MfaVerify: React.FC = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    if (!getAdminMfaTicket()) {
      navigate("/admin/login", { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!code.trim() && !backupCode.trim()) {
      setError("Enter MFA code or backup code");
      return;
    }

    try {
      setIsLoading(true);
      await verifyAdminMfaLogin(code, backupCode);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "MFA verification failed";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    clearAdminMfaTicket();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-mesh p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-glass-lg">
          <CardHeader className="space-y-2">
            <CardTitle className="font-display text-2xl">Admin MFA Verification</CardTitle>
            <CardDescription>Enter your authenticator code (or backup code) to continue.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Verification Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-medium text-foreground">Authenticator code</label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6-digit code"
                    className="pl-10"
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-foreground">Backup code (optional)</label>
                <Input
                  value={backupCode}
                  onChange={(e) => setBackupCode(e.target.value)}
                  placeholder="XXXX-XXXX"
                  disabled={isLoading}
                />
              </div>

              <Button type="submit" disabled={isLoading} className="h-11 w-full font-semibold">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify and Continue"
                )}
              </Button>

              <Button type="button" variant="ghost" className="w-full" onClick={handleBackToLogin} disabled={isLoading}>
                Back to login
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MfaVerify;
