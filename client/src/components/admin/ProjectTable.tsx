import React from "react";
import { Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Project } from "@/services/projectService";

interface ProjectTableProps {
  projects: Project[];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const ProjectTable: React.FC<ProjectTableProps> = ({
  projects,
  onEdit,
  onDelete,
}) => {
  const getLifecycleStatus = (project: Project) => {
    const value = String(project.approvalStatus || "").toLowerCase();
    if (value === "approved") return "approved";
    if (value === "rejected") return "rejected";
    if (value === "draft") return "draft";
    return "approved";
  };

  const getBadgeClass = (status: string) => {
    if (status === "draft") return "bg-amber-100 text-amber-800";
    if (status === "rejected") return "bg-red-100 text-red-800";
    return "bg-green-100 text-green-800";
  };

  return (
    <div className="border rounded-lg bg-white">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="font-semibold">Project Name</TableHead>
            <TableHead className="font-semibold">Developer</TableHead>
            <TableHead className="font-semibold">Location</TableHead>
            <TableHead className="font-semibold">Type</TableHead>
            <TableHead className="font-semibold">Status</TableHead>
            <TableHead className="font-semibold">Price Range</TableHead>
            <TableHead className="font-semibold">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                No projects found
              </TableCell>
            </TableRow>
          ) : (
            projects.map((project) => (
              <TableRow key={project._id} className="border-b hover:bg-gray-50">
                <TableCell className="font-medium">{project.name}</TableCell>
                <TableCell>{typeof project.developerId === "object" ? (project.developerId?.name || project.developer) : project.developer}</TableCell>
                <TableCell>{project.location}</TableCell>
                <TableCell>
                  <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                    {project.type}
                  </span>
                </TableCell>
                <TableCell>
                  <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getBadgeClass(getLifecycleStatus(project))}`}>
                    {getLifecycleStatus(project)}
                  </span>
                </TableCell>
                <TableCell>{project.priceRange}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(project._id!)}
                      className="text-blue-600 hover:bg-blue-100"
                    >
                      <Edit2 size={18} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(project._id!)}
                      className="text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={18} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default ProjectTable;
