import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AdminFormattedTextarea from "@/components/admin/AdminFormattedTextarea";
import type { ProjectFaqInput } from "@/lib/projectFaqs";

type AdminFaqEditorProps = {
  faqs: ProjectFaqInput[];
  onChange: (faqs: ProjectFaqInput[]) => void;
  maxItems?: number;
  onLoadSuggested?: () => void;
  suggestedLabel?: string;
};

export default function AdminFaqEditor({
  faqs,
  onChange,
  maxItems = 20,
  onLoadSuggested,
  suggestedLabel = "Load suggested FAQs",
}: AdminFaqEditorProps) {
  const updateRow = (index: number, field: keyof ProjectFaqInput, value: string) => {
    const next = faqs.map((row, i) => (i === index ? { ...row, [field]: value } : row));
    onChange(next);
  };

  const addRow = () => {
    if (faqs.length >= maxItems) return;
    onChange([...faqs, { question: "", answer: "" }]);
  };

  const removeRow = (index: number) => {
    onChange(faqs.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={faqs.length >= maxItems}>
          <Plus className="mr-1 h-4 w-4" />
          Add FAQ
        </Button>
        {onLoadSuggested ? (
          <Button type="button" variant="secondary" size="sm" onClick={onLoadSuggested}>
            {suggestedLabel}
          </Button>
        ) : null}
        <span className="text-xs text-muted-foreground">
          {faqs.length}/{maxItems} · Shown on the live page & FAQ schema when saved
        </span>
      </div>

      {faqs.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-muted/30 px-3 py-4 text-sm text-muted-foreground">
          No custom FAQs yet. Add rows here, or leave empty to use auto-generated defaults on the project page.
        </p>
      ) : null}

      {faqs.map((faq, index) => (
        <div key={index} className="rounded-lg border border-border bg-background p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">FAQ {index + 1}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-destructive hover:text-destructive"
              onClick={() => removeRow(index)}
              aria-label={`Remove FAQ ${index + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Question</label>
            <Input
              value={faq.question}
              onChange={(e) => updateRow(index, "question", e.target.value)}
              placeholder="e.g. What is the starting price of this project?"
              maxLength={300}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Answer</label>
            <AdminFormattedTextarea
              value={faq.answer}
              onChange={(v) => updateRow(index, "answer", v)}
              placeholder="Clear, factual answer. You can use **bold** and [text](#unit-configuration) links for interlinking."
              rows={3}
              showLinkTools
              label={undefined}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
