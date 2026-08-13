import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import type { ContentBlock, ProjectPageLayout } from "@/cms/types";
import { emptyPageLayout } from "@/cms/types";
import {
  BLOCK_REGISTRY,
  createEmptyBlock,
  getBlockMeta,
  makeBlockId,
} from "@/cms/blockRegistry";
import { cn } from "@/lib/utils";

type Props = {
  value?: ProjectPageLayout | null;
  onChange: (next: ProjectPageLayout) => void;
  onSeedFromLegacy?: () => void;
  onPublish?: () => void;
  onRollback?: () => void;
  publishing?: boolean;
};

const HEADING_LEVELS = ["h1", "h2", "h3", "h4", "h5", "h6", "p"] as const;

export default function ProjectLayoutEditor({
  value,
  onChange,
  onSeedFromLegacy,
  onPublish,
  onRollback,
  publishing,
}: Props) {
  const layout: ProjectPageLayout = value?.mode
    ? { ...emptyPageLayout(), ...value, blocks: Array.isArray(value.blocks) ? (value.blocks as ContentBlock[]) : [] }
    : emptyPageLayout();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addType, setAddType] = useState("richText");

  const blocks = useMemo(
    () => [...(layout.blocks || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [layout.blocks],
  );
  const selected = blocks.find((b) => b.id === selectedId) || null;
  const h1Count = blocks.filter((b) => {
    if (b.enabled === false) return false;
    const level = String(b.headingLevel || (b.type === "hero" ? "h1" : "")).toLowerCase();
    return level === "h1";
  }).length;

  const commit = (nextBlocks: ContentBlock[], patch?: Partial<ProjectPageLayout>) => {
    onChange({
      ...layout,
      ...patch,
      version: 1,
      blocks: nextBlocks.map((b, i) => ({ ...b, order: i })),
    });
  };

  const updateBlock = (id: string, patch: Partial<ContentBlock>) => {
    commit(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const move = (id: string, dir: -1 | 1) => {
    const idx = blocks.findIndex((b) => b.id === id);
    const next = idx + dir;
    if (idx < 0 || next < 0 || next >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(next, 0, item);
    commit(copy);
  };

  const duplicate = (id: string) => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const copy = [...blocks];
    const clone = { ...blocks[idx], id: makeBlockId() };
    copy.splice(idx + 1, 0, clone);
    commit(copy);
    setSelectedId(clone.id);
  };

  const remove = (id: string) => {
    commit(blocks.filter((b) => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-muted/20 p-3">
        <Badge variant={layout.mode === "blocks" ? "default" : "secondary"}>
          Mode: {layout.mode}
        </Badge>
        {h1Count !== 1 ? (
          <Badge variant="destructive">{h1Count} H1s — aim for exactly 1</Badge>
        ) : (
          <Badge variant="outline">1 H1 ✓</Badge>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          {onSeedFromLegacy ? (
            <Button type="button" variant="outline" size="sm" onClick={onSeedFromLegacy}>
              Seed from current page
            </Button>
          ) : null}
          {onRollback ? (
            <Button type="button" variant="outline" size="sm" onClick={onRollback} disabled={publishing}>
              Rollback to legacy
            </Button>
          ) : null}
          {onPublish ? (
            <Button type="button" size="sm" onClick={onPublish} disabled={publishing || !blocks.length}>
              Publish layout (blocks mode)
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-2 rounded-lg border border-border/60 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Blocks</p>
          <ul className="max-h-[420px] space-y-1 overflow-y-auto">
            {blocks.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm",
                    selectedId === b.id ? "bg-primary/10 text-foreground" : "hover:bg-muted",
                    b.enabled === false && "opacity-50",
                  )}
                >
                  <span className="truncate font-medium">{b.title || getBlockMeta(b.type)?.label || b.type}</span>
                  <span className="ml-auto text-[10px] uppercase text-muted-foreground">{b.type}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 border-t border-border/50 pt-2">
            <Select value={addType} onValueChange={setAddType}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {BLOCK_REGISTRY.map((m) => (
                  <SelectItem key={m.type} value={m.type}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="icon"
              variant="secondary"
              onClick={() => {
                const block = createEmptyBlock(addType, blocks.length);
                commit([...blocks, block]);
                setSelectedId(block.id);
              }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-border/60 p-4">
          {!selected ? (
            <p className="text-sm text-muted-foreground">Select a block to edit title, heading level, and enable state.</p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{getBlockMeta(selected.type)?.label || selected.type}</p>
                <div className="ml-auto flex gap-1">
                  <Button type="button" size="icon" variant="ghost" onClick={() => move(selected.id, -1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="ghost" onClick={() => move(selected.id, 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="ghost" onClick={() => duplicate(selected.id)}><Copy className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="ghost" onClick={() => remove(selected.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label>Enabled</Label>
                <Switch
                  checked={selected.enabled !== false}
                  onCheckedChange={(v) => updateBlock(selected.id, { enabled: v })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Eyebrow (optional)</Label>
                  <Input
                    value={selected.eyebrow || ""}
                    onChange={(e) => updateBlock(selected.id, { eyebrow: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Heading level</Label>
                  <Select
                    value={selected.headingLevel || "h2"}
                    onValueChange={(v) => updateBlock(selected.id, { headingLevel: v as ContentBlock["headingLevel"] })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {HEADING_LEVELS.map((h) => (
                        <SelectItem key={h} value={h}>{h.toUpperCase()}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Title</Label>
                <Input
                  value={selected.title || ""}
                  onChange={(e) => updateBlock(selected.id, { title: e.target.value })}
                />
              </div>
              <div>
                <Label>Subtitle / lead</Label>
                <Input
                  value={selected.subtitle || ""}
                  onChange={(e) => updateBlock(selected.id, { subtitle: e.target.value })}
                />
              </div>
              <div>
                <Label>Body</Label>
                <Textarea
                  rows={5}
                  value={selected.body || ""}
                  onChange={(e) => updateBlock(selected.id, { body: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2 rounded-lg border border-border/60 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nav labels</p>
        {(layout.nav || []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No custom nav — public page uses defaults until you seed or add items.</p>
        ) : (
          <div className="space-y-2">
            {layout.nav.map((item, index) => (
              <div key={item.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input
                  value={item.label}
                  onChange={(e) => {
                    const nav = layout.nav.map((n, i) => (i === index ? { ...n, label: e.target.value } : n));
                    onChange({ ...layout, nav });
                  }}
                  placeholder="Label"
                />
                <Input
                  value={item.targetSectionId}
                  onChange={(e) => {
                    const nav = layout.nav.map((n, i) =>
                      i === index ? { ...n, targetSectionId: e.target.value } : n,
                    );
                    onChange({ ...layout, nav });
                  }}
                  placeholder="Section id"
                />
                <Switch
                  checked={item.enabled !== false}
                  onCheckedChange={(v) => {
                    const nav = layout.nav.map((n, i) => (i === index ? { ...n, enabled: v } : n));
                    onChange({ ...layout, nav });
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
