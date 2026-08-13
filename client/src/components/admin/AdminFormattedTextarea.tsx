import { useRef } from "react";
import { Bold, Link2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { PROJECT_PAGE_LINK_TARGETS } from "@/lib/formattedText";

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  label?: string;
  hint?: string;
  showLinkTools?: boolean;
};

function wrapSelectionWithBold(textarea: HTMLTextAreaElement): { value: string; cursor: number } {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const current = textarea.value;
  const selected = current.slice(start, end);
  const insertion = selected ? `**${selected}**` : "**bold text**";
  const value = current.slice(0, start) + insertion + current.slice(end);
  const cursor = selected ? start + insertion.length : start + 2;
  return { value, cursor };
}

function wrapSelectionWithLink(
  textarea: HTMLTextAreaElement,
  href: string,
): { value: string; cursor: number } | null {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const current = textarea.value;
  const selected = current.slice(start, end).trim();
  const label = selected || "link text";
  const insertion = `[${label}](${href})`;
  const value = current.slice(0, start) + insertion + current.slice(end);
  const cursor = start + insertion.length;
  return { value, cursor };
}

export default function AdminFormattedTextarea({
  id,
  value,
  onChange,
  placeholder,
  rows = 8,
  required,
  label,
  hint = "Bold: **text** · Link: [words](#unit-configuration) or [words](/projects)",
  showLinkTools = true,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyEdit = (next: { value: string; cursor: number }) => {
    onChange(next.value);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.cursor, next.cursor);
    });
  };

  const applyBold = () => {
    const el = textareaRef.current;
    if (!el) return;
    applyEdit(wrapSelectionWithBold(el));
  };

  const applyLink = (href: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const next = wrapSelectionWithLink(el, href);
    if (next) applyEdit(next);
  };

  const applyCustomLink = () => {
    const el = textareaRef.current;
    if (!el) return;
    const href = window.prompt(
      "Link URL — examples:\n#unit-configuration (floor plans on this page)\n#amenities\n/projects\nhttps://example.com",
      "#unit-configuration",
    );
    if (!href?.trim()) return;
    const next = wrapSelectionWithLink(el, href.trim());
    if (next) applyEdit(next);
  };

  return (
    <div className="space-y-2">
      {label ? <label className="block text-sm font-medium">{label}</label> : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={applyBold}
        >
          <Bold className="h-3.5 w-3.5" aria-hidden />
          Bold
        </Button>
        {showLinkTools ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={applyCustomLink}
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden />
              Link
            </Button>
            <div className="flex flex-wrap gap-1">
              {PROJECT_PAGE_LINK_TARGETS.map((target) => (
                <button
                  key={target.href}
                  type="button"
                  onClick={() => applyLink(target.href)}
                  className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[10px] font-medium text-gray-600 hover:border-primary/40 hover:text-primary"
                >
                  {target.label}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>
      <p className="text-[11px] text-gray-500">{hint}</p>
      <Textarea
        id={id}
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        required={required}
        className="font-mono text-sm leading-relaxed"
      />
    </div>
  );
}
