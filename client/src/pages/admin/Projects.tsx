import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import ProjectTable from "@/components/admin/ProjectTable";
import { getAdminProjects, deleteProject, Project } from "@/services/projectService";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const Projects: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [workflowStatus, setWorkflowStatus] = useState<"all" | "draft" | "approved" | "rejected">("all");

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      const response = await getAdminProjects(
        1,
        3000,
        "",
        workflowStatus === "all" ? "" : workflowStatus
      );
      setProjects(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setError("Failed to load projects");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchProjects();
  }, [workflowStatus]);

  const handleEdit = (id: string) => {
    navigate(`/admin/edit-project/${id}`);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProject(id);
      setSuccess("Project deleted successfully!");
      setProjects(projects.filter((p) => p._id !== id));
      setProjectToDelete(null);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError("Failed to delete project");
      console.error(err);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">All Projects View</h1>
          <select
            value={workflowStatus}
            onChange={(e) => setWorkflowStatus(e.target.value as "all" | "draft" | "approved" | "rejected")}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
            {success}
          </div>
        )}

        {/* Projects Table */}
        {isLoading ? (
          <div className="bg-white p-8 rounded-lg text-center">
            <p className="text-gray-500">Loading projects...</p>
          </div>
        ) : (
          <ProjectTable
            projects={projects}
            onEdit={handleEdit}
            onDelete={(id) => setProjectToDelete(id)}
          />
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!projectToDelete}>
          <AlertDialogContent>
            <AlertDialogTitle>Delete Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this project? This action cannot be undone.
            </AlertDialogDescription>
            <div className="flex gap-3">
              <AlertDialogCancel onClick={() => setProjectToDelete(null)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => projectToDelete && handleDelete(projectToDelete)}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
};

export default Projects;
