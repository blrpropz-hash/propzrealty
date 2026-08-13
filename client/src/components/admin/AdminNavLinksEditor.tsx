import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type { SiteNavLink } from "@/lib/siteSettings";

type Props = {
  links: SiteNavLink[];
  onChange: (next: SiteNavLink[]) => void;
  disabled?: boolean;
};

function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function AdminNavLinksEditor({ links, onChange, disabled }: Props) {
  const update = (index: number, patch: Partial<SiteNavLink>) => {
    onChange(links.map((link, i) => (i === index ? { ...link, ...patch } : link)));
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next.map((link, i) => ({ ...link, order: i })));
  };

  return (
    <div className="space-y-3">
      {links.map((link, index) => (
        <div
          key={link.id || index}
          className="grid gap-2 rounded-lg border border-border/60 bg-muted/20 p-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <div className="space-y-1">
            <Label className="text-xs">Label</Label>
            <Input
              value={link.label}
              disabled={disabled}
              onChange={(e) => update(index, { label: e.target.value })}
              placeholder="Label"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">URL / path</Label>
            <Input
              value={link.href}
              disabled={disabled}
              onChange={(e) => update(index, { href: e.target.value })}
              placeholder="/projects or https://…"
            />
          </div>
          <div className="flex flex-wrap items-end gap-2 sm:justify-end">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={Boolean(link.external)}
                disabled={disabled}
                onChange={(e) => update(index, { external: e.target.checked })}
              />
              External
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={link.enabled !== false}
                disabled={disabled}
                onChange={(e) => update(index, { enabled: e.target.checked })}
              />
              Visible
            </label>
            <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={disabled || index === 0} onClick={() => move(index, -1)}>
              <ChevronUp className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={disabled || index === links.length - 1}
              onClick={() => move(index, 1)}
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 text-destructive"
              disabled={disabled}
              onClick={() => onChange(links.filter((_, i) => i !== index).map((l, i) => ({ ...l, order: i })))}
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
        disabled={disabled}
        onClick={() =>
          onChange([
            ...links,
            {
              id: newId("link"),
              label: "New link",
              href: "/",
              enabled: true,
              order: links.length,
            },
          ])
        }
      >
        <Plus className="h-4 w-4" />
        Add link
      </Button>
    </div>
  );
}
