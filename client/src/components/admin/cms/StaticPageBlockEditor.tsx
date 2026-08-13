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
import type { ContentBlock } from "@/cms/types";
import {
  BLOCK_REGISTRY,
  createEmptyBlock,
  getBlockMeta,
  makeBlockId,
} from "@/cms/blockRegistry";
import { cn } from "@/lib/utils";

type Props = {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
};

const HEADING_LEVELS = ["h1", "h2", "h3", "h4", "h5", "h6", "p"] as const;

const STATIC_PAGE_BLOCKS = BLOCK_REGISTRY.filter((b) => !b.projectOnly);

export default function StaticPageBlockEditor({ blocks, onChange }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addType, setAddType] = useState("richText");

  const sorted = useMemo(
    () => [...blocks].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [blocks],
  );
  const selected = sorted.find((b) => b.id === selectedId) || null;

  const update = (next: ContentBlock[]) => onChange(next);

  const patchBlock = (id: string, patch: Partial<ContentBlock>) => {
    update(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const addBlock = () => {
    const maxOrder = blocks.reduce((m, b) => Math.max(m, b.order ?? 0), 0);
    const newBlock = createEmptyBlock(addType, maxOrder + 1);
    update([...blocks, newBlock]);
    setSelectedId(newBlock.id);
  };

  const removeBlock = (id: string) => {
    update(blocks.filter((b) => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const duplicateBlock = (id: string) => {
    const src = blocks.find((b) => b.id === id);
    if (!src) return;
    const dup = { ...src, id: makeBlockId(), order: (src.order ?? 0) + 0.5 };
    const next = [...blocks, dup]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((b, i) => ({ ...b, order: i }));
    update(next);
    setSelectedId(dup.id);
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    const idx = sorted.findIndex((b) => b.id === id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const reordered = [...sorted];
    [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
    update(reordered.map((b, i) => ({ ...b, order: i })));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      {/* Block list */}
      <div className="space-y-2 rounded-lg border p-3">
        <p className="text-xs font-semibold uppercase text-muted-foreground">Sections</p>
        {sorted.map((block) => {
          const meta = getBlockMeta(block.type);
          return (
            <div
              key={block.id}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-sm transition-colors",
                selectedId === block.id ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                !block.enabled && "opacity-50",
              )}
              onClick={() => setSelectedId(block.id)}
            >
              <span className="flex-1 truncate">{block.title || meta?.label || block.type}</span>
              {!block.enabled && <Badge variant="outline" className="text-[10px]">off</Badge>}
            </div>
          );
        })}
        <div className="flex gap-1 pt-2">
          <Select value={addType} onValueChange={setAddType}>
            <SelectTrigger className="h-8 flex-1 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATIC_PAGE_BLOCKS.map((b) => (
                <SelectItem key={b.type} value={b.type}>
                  {b.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={addBlock}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Block editor */}
      <div className="rounded-lg border p-4">
        {selected ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">{getBlockMeta(selected.type)?.label || selected.type}</h3>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => moveBlock(selected.id, -1)}>
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => moveBlock(selected.id, 1)}>
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => duplicateBlock(selected.id)}>
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeBlock(selected.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={selected.enabled} onCheckedChange={(enabled) => patchBlock(selected.id, { enabled })} />
              Enabled
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Heading level</Label>
                <Select
                  value={selected.headingLevel || "h2"}
                  onValueChange={(v) => patchBlock(selected.id, { headingLevel: v as ContentBlock["headingLevel"] })}
                >
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {HEADING_LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Eyebrow</Label>
                <Input className="h-8 text-xs" value={selected.eyebrow || ""} onChange={(e) => patchBlock(selected.id, { eyebrow: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Title</Label>
              <Input value={selected.title || ""} onChange={(e) => patchBlock(selected.id, { title: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Subtitle</Label>
              <Input value={selected.subtitle || ""} onChange={(e) => patchBlock(selected.id, { subtitle: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Body (markdown)</Label>
              <Textarea
                rows={8}
                value={selected.body || ""}
                onChange={(e) => patchBlock(selected.id, { body: e.target.value })}
              />
            </div>
            {/* Props for specific block types */}
            {selected.type === "team" && (
              <TeamBlockProps block={selected} onPatch={(p) => patchBlock(selected.id, p)} />
            )}
            {selected.type === "stats" && (
              <StatsBlockProps block={selected} onPatch={(p) => patchBlock(selected.id, p)} />
            )}
            {selected.type === "values" && (
              <ValuesBlockProps block={selected} onPatch={(p) => patchBlock(selected.id, p)} />
            )}
            {selected.type === "testimonials" && (
              <TestimonialsBlockProps block={selected} onPatch={(p) => patchBlock(selected.id, p)} />
            )}
            {selected.type === "partners" && (
              <PartnersBlockProps block={selected} onPatch={(p) => patchBlock(selected.id, p)} />
            )}
            {(selected.type === "image" || selected.type === "hero") && (
              <div className="space-y-1">
                <Label className="text-xs">Image URL</Label>
                <Input
                  value={String((selected.props as Record<string, unknown>)?.imageUrl || "")}
                  onChange={(e) => patchBlock(selected.id, { props: { ...selected.props, imageUrl: e.target.value } })}
                />
              </div>
            )}
            {selected.type === "cta" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Button text</Label>
                  <Input
                    value={String((selected.props as Record<string, unknown>)?.buttonText || "")}
                    onChange={(e) => patchBlock(selected.id, { props: { ...selected.props, buttonText: e.target.value } })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Button link</Label>
                  <Input
                    value={String((selected.props as Record<string, unknown>)?.buttonLink || "")}
                    onChange={(e) => patchBlock(selected.id, { props: { ...selected.props, buttonLink: e.target.value } })}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Select a section from the list to edit, or add a new one.
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------- Block-specific prop editors ---------- */

type BlockPropEditorProps = {
  block: ContentBlock;
  onPatch: (patch: Partial<ContentBlock>) => void;
};

function TeamBlockProps({ block, onPatch }: BlockPropEditorProps) {
  const members = ((block.props as Record<string, unknown>)?.members as Array<{ name: string; role: string; photo: string; bio: string }>) || [];
  const setMembers = (next: typeof members) => onPatch({ props: { ...block.props, members: next } });

  return (
    <div className="space-y-2">
      <Label className="text-xs font-semibold">Team Members</Label>
      {members.map((m, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded border p-2">
          <Input placeholder="Name" value={m.name} onChange={(e) => { const n = [...members]; n[i] = { ...n[i], name: e.target.value }; setMembers(n); }} className="h-7 text-xs" />
          <Input placeholder="Role" value={m.role} onChange={(e) => { const n = [...members]; n[i] = { ...n[i], role: e.target.value }; setMembers(n); }} className="h-7 text-xs" />
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setMembers(members.filter((_, idx) => idx !== i))}><Trash2 className="h-3 w-3" /></Button>
          <Input placeholder="Photo URL" value={m.photo} onChange={(e) => { const n = [...members]; n[i] = { ...n[i], photo: e.target.value }; setMembers(n); }} className="col-span-2 h-7 text-xs" />
          <Input placeholder="Bio" value={m.bio || ""} onChange={(e) => { const n = [...members]; n[i] = { ...n[i], bio: e.target.value }; setMembers(n); }} className="col-span-3 h-7 text-xs" />
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => setMembers([...members, { name: "", role: "", photo: "", bio: "" }])}>
        <Plus className="mr-1 h-3 w-3" /> Add member
      </Button>
    </div>
  );
}

function StatsBlockProps({ block, onPatch }: BlockPropEditorProps) {
  const items = ((block.props as Record<string, unknown>)?.items as Array<{ value: string; label: string }>) || [];
  const setItems = (next: typeof items) => onPatch({ props: { ...block.props, items: next } });

  return (
    <div className="space-y-2">
      <Label className="text-xs font-semibold">Stats</Label>
      {items.map((item, i) => (
        <div key={i} className="flex gap-2">
          <Input placeholder="Value (e.g. 500+)" value={item.value} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], value: e.target.value }; setItems(n); }} className="h-7 flex-1 text-xs" />
          <Input placeholder="Label" value={item.label} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], label: e.target.value }; setItems(n); }} className="h-7 flex-1 text-xs" />
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setItems(items.filter((_, idx) => idx !== i))}><Trash2 className="h-3 w-3" /></Button>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => setItems([...items, { value: "", label: "" }])}>
        <Plus className="mr-1 h-3 w-3" /> Add stat
      </Button>
    </div>
  );
}

function ValuesBlockProps({ block, onPatch }: BlockPropEditorProps) {
  const items = ((block.props as Record<string, unknown>)?.items as Array<{ icon: string; title: string; description: string }>) || [];
  const setItems = (next: typeof items) => onPatch({ props: { ...block.props, items: next } });

  return (
    <div className="space-y-2">
      <Label className="text-xs font-semibold">Values / Pillars</Label>
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-[80px_1fr_auto] gap-2 rounded border p-2">
          <Input placeholder="Icon" value={item.icon} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], icon: e.target.value }; setItems(n); }} className="h-7 text-xs" />
          <Input placeholder="Title" value={item.title} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], title: e.target.value }; setItems(n); }} className="h-7 text-xs" />
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setItems(items.filter((_, idx) => idx !== i))}><Trash2 className="h-3 w-3" /></Button>
          <Textarea placeholder="Description" value={item.description} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], description: e.target.value }; setItems(n); }} className="col-span-3 text-xs" rows={2} />
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => setItems([...items, { icon: "", title: "", description: "" }])}>
        <Plus className="mr-1 h-3 w-3" /> Add value
      </Button>
    </div>
  );
}

function TestimonialsBlockProps({ block, onPatch }: BlockPropEditorProps) {
  const items = ((block.props as Record<string, unknown>)?.items as Array<{ name: string; quote: string; photo: string }>) || [];
  const setItems = (next: typeof items) => onPatch({ props: { ...block.props, items: next } });

  return (
    <div className="space-y-2">
      <Label className="text-xs font-semibold">Testimonials</Label>
      {items.map((item, i) => (
        <div key={i} className="space-y-1 rounded border p-2">
          <div className="flex gap-2">
            <Input placeholder="Name" value={item.name} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], name: e.target.value }; setItems(n); }} className="h-7 flex-1 text-xs" />
            <Input placeholder="Photo URL" value={item.photo || ""} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], photo: e.target.value }; setItems(n); }} className="h-7 flex-1 text-xs" />
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setItems(items.filter((_, idx) => idx !== i))}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <Textarea placeholder="Quote" value={item.quote} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], quote: e.target.value }; setItems(n); }} className="text-xs" rows={2} />
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => setItems([...items, { name: "", quote: "", photo: "" }])}>
        <Plus className="mr-1 h-3 w-3" /> Add testimonial
      </Button>
    </div>
  );
}

function PartnersBlockProps({ block, onPatch }: BlockPropEditorProps) {
  const items = ((block.props as Record<string, unknown>)?.items as Array<{ name: string; logoUrl: string; link: string }>) || [];
  const setItems = (next: typeof items) => onPatch({ props: { ...block.props, items: next } });

  return (
    <div className="space-y-2">
      <Label className="text-xs font-semibold">Partners / Logos</Label>
      {items.map((item, i) => (
        <div key={i} className="flex gap-2">
          <Input placeholder="Name" value={item.name} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], name: e.target.value }; setItems(n); }} className="h-7 flex-1 text-xs" />
          <Input placeholder="Logo URL" value={item.logoUrl} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], logoUrl: e.target.value }; setItems(n); }} className="h-7 flex-1 text-xs" />
          <Input placeholder="Link" value={item.link || ""} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], link: e.target.value }; setItems(n); }} className="h-7 flex-1 text-xs" />
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setItems(items.filter((_, idx) => idx !== i))}><Trash2 className="h-3 w-3" /></Button>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => setItems([...items, { name: "", logoUrl: "", link: "" }])}>
        <Plus className="mr-1 h-3 w-3" /> Add partner
      </Button>
    </div>
  );
}
