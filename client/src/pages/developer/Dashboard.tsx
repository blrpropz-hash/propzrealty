import React, { useCallback, useEffect, useMemo, useState } from "react";
import ProjectForm from "@/components/admin/ProjectForm";
import type { Project } from "@/services/projectService";
import {
  createDeveloperProject,
  getDeveloperProjects,
  getStoredDeveloper,
  logoutDeveloper,
  updateDeveloperProject,
  uploadDeveloperFile,
  extractFromBrochure,
} from "@/services/developerService";

const badgeClass = (status?: string) => {
  if (status === "approved") return "bg-green-100 text-green-700";
  if (status === "rejected") return "bg-red-100 text-red-700";
  return "bg-yellow-100 text-yellow-700";
};

const DeveloperDashboard: React.FC = () => {
  const developer = getStoredDeveloper();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "draft" | "approved" | "rejected">("all");
  const [showForm, setShowForm] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadProjects = useCallback(async () => {
    try {
      const data = await getDeveloperProjects(activeTab === "all" ? undefined : activeTab);
      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects");
    }
  }, [activeTab]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const onSubmit = async (data: Project) => {
    setLoading(true);
    try {
      if (editProject?._id) {
        await updateDeveloperProject(editProject._id, data);
      } else {
        await createDeveloperProject(data);
      }
      setShowForm(false);
      setEditProject(null);
      await loadProjects();
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    if (activeTab === "all") return projects;
    return projects.filter((item) => item.approvalStatus === activeTab);
  }, [projects, activeTab]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Developer Dashboard</h1>
          <p className="text-sm text-gray-600">Welcome, {developer?.name || "Developer"}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutDeveloper();
            window.location.href = "/developer/login";
          }}
          className="text-sm rounded border px-3 py-2"
        >
          Logout
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["all", "draft", "approved", "rejected"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded px-3 py-1.5 text-sm border ${activeTab === tab ? "bg-black text-white" : "bg-white"}`}
          >
            {tab[0].toUpperCase() + tab.slice(1)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setEditProject(null);
            setShowForm(true);
          }}
          className="ml-auto rounded bg-blue-600 px-4 py-2 text-white text-sm"
        >
          Add Project
        </button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="space-y-3">
        {filtered.map((project) => (
          <div key={project._id} className="rounded border p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{project.name || project.title}</p>
              <p className="text-sm text-gray-600">{project.location} · {project.priceRange || project.price}</p>
              {(project.brochureUrl || project.costSheetUrl) ? (
                <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
                  {project.brochureUrl ? (
                    <a
                      href={project.brochureUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Brochure
                    </a>
                  ) : null}
                  {project.costSheetUrl ? (
                    <a
                      href={project.costSheetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Cost Sheet
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <span className={`rounded px-2 py-1 text-xs font-medium ${badgeClass(project.approvalStatus)}`}>
                {project.approvalStatus || "draft"}
              </span>
              <button
                type="button"
                disabled={project.approvalStatus !== "draft"}
                onClick={() => {
                  setEditProject(project);
                  setShowForm(true);
                }}
                className="rounded border px-3 py-1 text-sm disabled:opacity-40"
              >
                Edit
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 ? <p className="text-sm text-gray-500">No projects found.</p> : null}
      </div>

      {showForm ? (
        <div className="rounded border bg-white p-4">
          <ProjectForm
            initialData={editProject || undefined}
            onSubmit={onSubmit}
            isLoading={loading}
            showSeoFields={false}
            submitLabel={editProject ? "Update Draft" : "Submit Project"}
            onUploadAsset={uploadDeveloperFile}
            onExtractBrochure={extractFromBrochure}
          />
        </div>
      ) : null}
    </div>
  );
};

export default DeveloperDashboard;
