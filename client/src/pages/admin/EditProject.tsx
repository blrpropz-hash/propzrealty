import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import ProjectForm from "@/components/admin/ProjectForm";
import { getAdminProjectById, updateProject, Project } from "@/services/projectService";
import { useToast } from "@/hooks/use-toast";

const EditProject: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProject = async () => {
      try {
        if (!id) throw new Error("Project ID not found");
        setIsLoading(true);
        const data = await getAdminProjectById(id);
        setProject(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load project");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProject();
  }, [id]);

  const handleSubmit = async (data: Project) => {
    try {
      if (!id) throw new Error("Project ID not found");
      setIsLoading(true);
      const saved = await updateProject(id, data);
      setProject(saved);
      toast({
        title: "Success",
        description: "Project saved. Public site updates after visitors refresh the project page.",
      });
    } catch (err) {
      console.error("Error updating project:", err);
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update project",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Edit Project</h1>
          <p className="text-gray-600 mt-1">
            Update property details — scroll to the highlighted{" "}
            <a href="#admin-project-details" className="text-primary font-medium underline">
              About
            </a>{" "}
            ,{" "}
            <a href="#admin-floor-plans-section" className="text-primary font-medium underline">
              Floor plans
            </a>
            , and{" "}
            <a href="#admin-project-extras" className="text-primary font-medium underline">
              Developer &amp; FAQs
            </a>{" "}
            for headings, highlights, and FAQ Q&amp;A. After saving, hard-refresh the public project page.
            The listing must be <strong>published</strong> to appear on the site.
          </p>
          {project?.isPublished === false ? (
            <p className="mt-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              This project is not published — visitors will not see your edits until you publish it.
            </p>
          ) : null}
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="bg-white p-8 rounded-lg text-center">
            <p className="text-gray-500">Loading project...</p>
          </div>
        ) : project ? (
          <div className="bg-white p-6 rounded-lg">
            <ProjectForm
              initialData={project}
              onSubmit={handleSubmit}
              isLoading={isLoading}
            />
          </div>
        ) : (
          <div className="bg-white p-8 rounded-lg text-center">
            <p className="text-gray-500">Project not found</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default EditProject;
