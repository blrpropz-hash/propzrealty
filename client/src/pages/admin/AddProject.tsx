import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import ProjectForm from "@/components/admin/ProjectForm";
import { createProject, Project } from "@/services/projectService";
import { useToast } from "@/hooks/use-toast";

const AddProject: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: Project) => {
    try {
      setIsLoading(true);
      await createProject(data);
      toast({
        title: "Success",
        description: "Project created successfully!",
      });
      // Redirect after a brief delay to show the toast
      setTimeout(() => {
        navigate("/admin/projects");
      }, 1000);
    } catch (err) {
      console.error("Error creating project:", err);
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to create project",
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
          <h1 className="text-3xl font-bold">Add New Project</h1>
          <p className="text-gray-600 mt-1">Create a new property listing</p>
        </div>

        <div className="bg-white p-6 rounded-lg">
          <ProjectForm onSubmit={handleSubmit} isLoading={isLoading} />
        </div>
      </div>
    </AdminLayout>
  );
};

export default AddProject;
