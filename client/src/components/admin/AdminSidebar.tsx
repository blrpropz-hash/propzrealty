import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { clearAuthSession } from "@/services/authService";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Plus,
  LogOut,
  UserCircle,
  Phone,
  Settings,
  UserPlus,
  Table2,
  Activity,
  FileText,
  BookOpen,
  Globe,
  Images,
  FolderOpen,
  LayoutTemplate,
  Files,
  Layers,
} from "lucide-react";

const navItems = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/projects", label: "Projects", icon: Package },
  { to: "/admin/media", label: "Media Library", icon: FolderOpen },
  { to: "/admin/homepage", label: "Homepage Builder", icon: LayoutTemplate },
  { to: "/admin/pages", label: "Pages", icon: Files },
  { to: "/admin/cms-pages", label: "CMS Pages", icon: Layers },
  { to: "/admin/hero-slides", label: "Homepage Banners", icon: Images },
  { to: "/admin/seo-pages", label: "SEO Pages", icon: FileText },
  { to: "/admin/blogs", label: "Blog", icon: BookOpen },
  { to: "/admin/add-project", label: "Add Project", icon: Plus },
  { to: "/admin/sheets", label: "Google Sheets", icon: Table2 },
  { to: "/admin/users", label: "Users", icon: UserCircle },
  { to: "/admin/activities", label: "User Actions", icon: Activity },
  { to: "/admin/developers", label: "Builders", icon: UserPlus },
  { to: "/admin/visitors", label: "Visitors", icon: Globe },
  { to: "/admin/call-tracks", label: "Call clicks", icon: Phone },
  { to: "/admin/settings", label: "Website Settings", icon: Settings },
] as const;

const AdminSidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    clearAuthSession();
    navigate("/admin/login");
  };

  const isActive = (path: string) => {
    const isExactMatch = location.pathname === path;
    const isNestedProjectEdit = path === "/admin/projects" && location.pathname.startsWith("/admin/edit-project/");
    const isNestedPagesEdit = path === "/admin/pages" && location.pathname.startsWith("/admin/pages/");
    const isNestedCmsPagesEdit =
      path === "/admin/cms-pages" && location.pathname.startsWith("/admin/cms-pages/");
    return isExactMatch || isNestedProjectEdit || isNestedPagesEdit || isNestedCmsPagesEdit;
  };

  return (
    <aside className="sticky top-0 z-20 flex h-screen w-64 shrink-0 flex-col border-r border-border/60 bg-card/85 shadow-soft backdrop-blur-xl">
      <div className="border-b border-border/60 px-5 py-6">
        <h1 className="text-lg font-semibold tracking-tight">Propz Realty Admin</h1>
        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">Projects, banners, SEO, blogs & more</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to}>
            <Button
              variant="ghost"
              className={cn(
                "h-10 w-full justify-start gap-3 rounded-xl px-3 font-normal transition-colors duration-200",
                isActive(to)
                  ? "bg-muted font-medium text-foreground shadow-none hover:bg-muted"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {label}
            </Button>
          </Link>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <Button onClick={handleLogout} variant="outline" className="w-full justify-start gap-2 text-muted-foreground">
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
          Sign out
        </Button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
