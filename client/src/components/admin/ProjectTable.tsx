import React from "react";
import {
  Check,
  Copy,
  Download,
  Edit2,
  Trash2,
  X,
  FileEdit,
  MapPinned,
  EyeOff,
  Rocket,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Project } from "@/services/projectService";
import { getProjectUrl } from "@/lib/projectUrl";
import { computeProjectCompleteness } from "@/lib/projectCompleteness";

interface ProjectTableProps {
  projects: Project[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onClone?: (id: string) => void;
  onPublish?: (id: string) => void;
  onUnpublish?: (id: string) => void;
  onReject?: (id: string) => void;
  onDraft?: (id: string) => void;
}

const workflowLabel = (project: Project): "draft" | "approved" | "rejected" => {
  const v = String(project.approvalStatus || "").toLowerCase();
  if (v === "draft") return "draft";
  if (v === "rejected") return "rejected";
  return "approved";
};

const isLiveOnSite = (project: Project): boolean =>
  workflowLabel(project) === "approved" && project.isPublished !== false;

const ProjectTable: React.FC<ProjectTableProps> = ({
  projects,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onEdit,
  onDelete,
  onClone,
  onPublish,
  onUnpublish,
  onReject,
  onDraft,
}) => {
  const workflowBadge = (w: ReturnType<typeof workflowLabel>) => {
    if (w === "draft") return "bg-amber-100 text-amber-900 border-amber-200";
    if (w === "rejected") return "bg-red-100 text-red-900 border-red-200";
    return "bg-emerald-100 text-emerald-900 border-emerald-200";
  };

  const allSelected = projects.length > 0 && projects.every((p) => p._id && selectedIds.includes(p._id));

  return (
    <TooltipProvider delayDuration={200}>
      <div className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-10">
                  <Checkbox checked={allSelected} onCheckedChange={() => onToggleSelectAll()} aria-label="Select all" />
                </TableHead>
                <TableHead className="font-semibold min-w-[160px]">Project</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Score</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Developer</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Review</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">On site</TableHead>
                <TableHead className="font-semibold min-w-[140px]">Location</TableHead>
                <TableHead className="font-semibold">Type</TableHead>
                <TableHead className="font-semibold">Price</TableHead>
                <TableHead className="font-semibold">Files</TableHead>
                <TableHead className="font-semibold text-right min-w-[220px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                    No projects found
                  </TableCell>
                </TableRow>
              ) : (
                projects.map((project) => {
                  const wf = workflowLabel(project);
                  const live = isLiveOnSite(project);
                  const id = project._id!;
                  const publicUrl = getProjectUrl(project);
                  const score = project.completeness?.score ?? computeProjectCompleteness(project).score;
                  const selected = selectedIds.includes(id);

                  return (
                    <TableRow key={id} className="border-b border-border/40 hover:bg-muted/30">
                      <TableCell className="align-middle">
                        <Checkbox checked={selected} onCheckedChange={() => onToggleSelect(id)} aria-label={`Select ${project.name}`} />
                      </TableCell>
                      <TableCell className="align-top">
                        <p className="font-medium text-foreground">{project.name}</p>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {project.isFeatured ? <span className="rounded bg-muted px-1 text-[10px]">Featured</span> : null}
                          {project.isTrending ? <span className="rounded bg-muted px-1 text-[10px]">Trending</span> : null}
                          {project.isLuxury ? <span className="rounded bg-muted px-1 text-[10px]">Luxury</span> : null}
                          {project.status ? (
                            <span className="text-[11px] text-muted-foreground">{project.status}</span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="align-top">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            score >= 80
                              ? "bg-emerald-100 text-emerald-900"
                              : score >= 50
                                ? "bg-amber-100 text-amber-900"
                                : "bg-red-100 text-red-900"
                          }`}
                        >
                          {score}%
                        </span>
                      </TableCell>
                      <TableCell className="text-sm align-top">
                        {typeof project.developerId === "object"
                          ? project.developerId?.name || project.developer
                          : project.developer}
                        <p className="text-[10px] text-muted-foreground mt-0.5 capitalize">
                          {project.createdBy || "admin"}
                        </p>
                      </TableCell>
                      <TableCell className="align-top">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${workflowBadge(wf)}`}
                        >
                          {wf}
                        </span>
                      </TableCell>
                      <TableCell className="align-top">
                        {live ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            Live
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Hidden
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm align-top max-w-[200px]">
                        <p className="line-clamp-2">{project.location}</p>
                        {project.locationLink ? (
                          <a
                            href={project.locationLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline mt-1"
                          >
                            <MapPinned size={12} />
                            Map
                          </a>
                        ) : null}
                      </TableCell>
                      <TableCell className="align-top">
                        <span className="inline-block rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium capitalize text-primary">
                          {project.type}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm align-top whitespace-nowrap">{project.priceRange}</TableCell>
                      <TableCell className="align-top">
                        <div className="flex flex-wrap gap-1.5">
                          {project.brochureUrl ? (
                            <a
                              href={project.brochureUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-800 hover:bg-blue-100"
                            >
                              <Download size={12} />
                              PDF
                            </a>
                          ) : null}
                          {project.costSheetUrl ? (
                            <a
                              href={project.costSheetUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-purple-200 bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-800 hover:bg-purple-100"
                            >
                              <Download size={12} />
                              Cost
                            </a>
                          ) : null}
                          {!project.brochureUrl && !project.costSheetUrl ? (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="align-top text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          {live ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <a
                                  href={publicUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              </TooltipTrigger>
                              <TooltipContent>Open public listing</TooltipContent>
                            </Tooltip>
                          ) : null}

                          {onPublish && !live ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                  onClick={() => onPublish(id)}
                                >
                                  <Rocket className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Publish — approve &amp; show on site</TooltipContent>
                            </Tooltip>
                          ) : null}

                          {onUnpublish && live ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => onUnpublish(id)}
                                >
                                  <EyeOff className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Take offline (hide from site)</TooltipContent>
                            </Tooltip>
                          ) : null}

                          {onDraft && wf !== "draft" ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => onDraft(id)}
                                >
                                  <FileEdit className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Move to draft (unpublish)</TooltipContent>
                            </Tooltip>
                          ) : null}

                          {onReject && wf !== "rejected" ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 border-orange-200 text-orange-700 hover:bg-orange-50"
                                  onClick={() => onReject(id)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Reject listing</TooltipContent>
                            </Tooltip>
                          ) : null}

                          {onClone ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => onClone(id)}
                                >
                                  <Copy className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Clone as draft</TooltipContent>
                            </Tooltip>
                          ) : null}

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => onEdit(id)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit</TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 border-destructive/30 text-destructive hover:bg-destructive/10"
                                onClick={() => onDelete(id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Delete permanently</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        <p className="border-t border-border/40 bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
          <strong>Publish</strong> = approved + visible. <strong>Clone</strong> creates a draft copy. Select rows for bulk actions.
        </p>
      </div>
    </TooltipProvider>
  );
};

export default ProjectTable;
