import { createContext, useContext, useState, ReactNode } from "react";
import type { Project } from "@/services/projectService";
import { trackUserActivity } from "@/services/authService";

interface CompareContextType {
  compareList: Project[];
  addToCompare: (project: Project) => boolean;
  removeFromCompare: (projectId: string) => void;
  isInCompare: (projectId: string) => boolean;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextType | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareList, setCompareList] = useState<Project[]>([]);

  const addToCompare = (project: Project): boolean => {
    let didAdd = false;
    let nextCount = compareList.length;
    let nextNames: string[] = [];
    let nextIds: string[] = [];

    setCompareList((prev) => {
      if (prev.length >= 3) {
        return prev;
      }

      if (prev.find((p) => p.id === project.id)) {
        return prev;
      }

      didAdd = true;
      const next = [...prev, project];
      nextCount = next.length;
      nextNames = next.map((item) => item.name || item.id);
      nextIds = next.map((item) => item.id);
      return next;
    });

    if (!didAdd) {
      return false;
    }

    void trackUserActivity({
      action: "compare.add",
      entityType: "project",
      entityId: project.id,
      entityName: project.name,
      details: `Added ${project.name} to compare`,
      metadata: {
        compareCount: nextCount,
        compareProjectIds: nextIds,
        compareProjectNames: nextNames,
      },
    });

    return true;
  };

  const removeFromCompare = (projectId: string) => {
    let removedProjectName = projectId;
    let didRemove = false;
    let nextCount = compareList.length;
    let nextNames: string[] = [];
    let nextIds: string[] = [];

    setCompareList((prev) => {
      const found = prev.find((p) => p.id === projectId);
      if (!found) {
        return prev;
      }

      didRemove = true;
      removedProjectName = found.name || projectId;
      const next = prev.filter((p) => p.id !== projectId);
      nextCount = next.length;
      nextNames = next.map((item) => item.name || item.id);
      nextIds = next.map((item) => item.id);
      return next;
    });

    if (!didRemove) {
      return;
    }

    void trackUserActivity({
      action: "compare.remove",
      entityType: "project",
      entityId: projectId,
      entityName: removedProjectName,
      details: `Removed ${removedProjectName} from compare`,
      metadata: {
        compareCount: nextCount,
        compareProjectIds: nextIds,
        compareProjectNames: nextNames,
      },
    });
  };

  const isInCompare = (projectId: string) => compareList.some((p) => p.id === projectId);

  const clearCompare = () => {
    const previousCompareNames = compareList.map((item) => item.name || item.id);
    const previousCompareIds = compareList.map((item) => item.id);

    void trackUserActivity({
      action: "compare.clear",
      entityType: "compare",
      details: "Cleared compare list",
      metadata: {
        previousCompareCount: compareList.length,
        previousCompareIds,
        previousCompareNames,
      },
    });

    setCompareList([]);
  };

  return (
    <CompareContext.Provider value={{ compareList, addToCompare, removeFromCompare, isInCompare, clearCompare }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within CompareProvider");
  return ctx;
}
