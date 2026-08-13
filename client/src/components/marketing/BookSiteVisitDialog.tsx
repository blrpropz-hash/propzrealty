import { useState } from "react";
import { CalendarRange, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createPublicLead } from "@/services/publicLeadService";
import { toast } from "sonner";
import { DataConsentField, validateDataConsent } from "@/components/marketing/DataConsentField";

type BookSiteVisitDialogProps = {
  /** Optional project name to pre-fill interest */
  projectName?: string;
  triggerClassName?: string;
};

export default function BookSiteVisitDialog({ projectName = "", triggerClassName }: BookSiteVisitDialogProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [project, setProject] = useState(projectName);
  const [visitWindow, setVisitWindow] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [dataConsent, setDataConsent] = useState(false);

  const reset = () => {
    setName("");
    setPhone("");
    setEmail("");
    setProject(projectName);
    setVisitWindow("");
    setHoneypot("");
    setDataConsent(false);
  };

  const submit = async () => {
    const n = name.trim();
    const digits = phone.replace(/\D/g, "").slice(-10);
    const fieldErrors: Record<string, string> = {};
    if (!n) {
      toast.error("Name is required.");
      return;
    }
    if (digits.length !== 10) {
      toast.error("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!validateDataConsent(dataConsent, fieldErrors)) {
      toast.error(fieldErrors.consent || "Please accept the privacy notice to continue.");
      return;
    }

    const note = [
      "Site visit booking request",
      visitWindow.trim() ? `Preferred timing: ${visitWindow.trim()}` : "Preferred timing: not specified",
      project.trim() ? `Project interest: ${project.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    setSaving(true);
    try {
      await createPublicLead({
        name: n,
        phone: digits,
        source: "Site Visit",
        projectInterested: project.trim(),
        email: email.trim() || undefined,
        note,
        website: honeypot,
      });
      toast.success("We will call you shortly to confirm your visit.");
      setOpen(false);
      reset();
    } catch (e: unknown) {
      const msg =
        typeof e === "object" && e !== null && "response" in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : null;
      toast.error(typeof msg === "string" ? msg : "Could not submit. Try again later.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          size="lg"
          className={triggerClassName ?? "rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90"}
        >
          <CalendarRange className="mr-2 h-5 w-5" />
          Book a site visit
        </Button>
      </DialogTrigger>
      <DialogContent className="liquid-glass-panel max-h-[min(90vh,560px)] overflow-y-auto border-0 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Book a site visit</DialogTitle>
          <DialogDescription>
            Share your details and preferred timing. Our team will confirm your visit.
          </DialogDescription>
        </DialogHeader>

        <input
          type="text"
          name="company"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="sr-only"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
        />

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="sv-name">Full name *</Label>
            <Input id="sv-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl" autoComplete="name" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sv-phone">Mobile *</Label>
            <Input
              id="sv-phone"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-xl"
              autoComplete="tel"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sv-email">Email</Label>
            <Input
              id="sv-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl"
              autoComplete="email"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sv-project">Project / development</Label>
            <Input
              id="sv-project"
              value={project}
              onChange={(e) => setProject(e.target.value)}
              placeholder="Which project are you interested in?"
              className="rounded-xl"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sv-when">Preferred visit window</Label>
            <Textarea
              id="sv-when"
              value={visitWindow}
              onChange={(e) => setVisitWindow(e.target.value)}
              placeholder="e.g. Weekend morning, 15 Apr afternoon"
              rows={3}
              className="resize-y rounded-xl"
            />
          </div>
          <DataConsentField
            id="site-visit-dialog-consent"
            checked={dataConsent}
            onCheckedChange={setDataConsent}
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="button" className="rounded-xl" disabled={saving} onClick={() => void submit()}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : (
              "Submit request"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
