import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CompareProvider } from "@/contexts/CompareContext";
import { ShortlistProvider } from "@/contexts/ShortlistContext";
import MobileContactBar from "@/components/MobileContactBar";
import CompareBar from "@/components/CompareBar";
import PropzAdvisor from "@/components/PropzAdvisor";
import ScrollToTop from "@/components/ScrollToTop";
import RequireAdminRoute from "@/components/admin/RequireAdminRoute";

import Index from "./pages/Index";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Compare from "./pages/Compare";
import Shortlist from "./pages/Shortlist";
import NotFound from "./pages/NotFound";
import WhyPropz from "./pages/WhyPropz";
import About from "./pages/About";
import MyVisits from "./pages/MyVisits";
import Login from "./pages/Login";
import Developers from "./pages/Developers";
import DeveloperProfile from "./pages/DeveloperProfile";
// Admin Pages
import AdminLogin from "./pages/admin/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminProjects from "./pages/admin/Projects";
import AdminAddProject from "./pages/admin/AddProject";
import AdminEditProject from "./pages/admin/EditProject";
import AdminUsers from "./pages/admin/Users";
import AdminCallTracks from "./pages/admin/CallTracks";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CompareProvider>
        <ShortlistProvider>
          <Toaster />
          <Sonner />

          <BrowserRouter>

            {/* This resets scroll when page changes */}
            <ScrollToTop />

            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Index />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/shortlist" element={<Shortlist />} />
              <Route path="/why-propz" element={<WhyPropz />} />
              <Route path="/about" element={<About />} />
              <Route path="/my-visits" element={<MyVisits />} />
              <Route path="/login" element={<Login />} />
              <Route path="/developers" element={<Developers />} />
              <Route path="/developers/:slug" element={<DeveloperProfile />} />
              {/* Admin Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin/dashboard"
                element={
                  <RequireAdminRoute>
                    <AdminDashboard />
                  </RequireAdminRoute>
                }
              />
              <Route
                path="/admin/projects"
                element={
                  <RequireAdminRoute>
                    <AdminProjects />
                  </RequireAdminRoute>
                }
              />
              <Route
                path="/admin/add-project"
                element={
                  <RequireAdminRoute>
                    <AdminAddProject />
                  </RequireAdminRoute>
                }
              />
              <Route
                path="/admin/edit-project/:id"
                element={
                  <RequireAdminRoute>
                    <AdminEditProject />
                  </RequireAdminRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RequireAdminRoute>
                    <AdminUsers />
                  </RequireAdminRoute>
                }
              />
              <Route
                path="/admin/call-tracks"
                element={
                  <RequireAdminRoute>
                    <AdminCallTracks />
                  </RequireAdminRoute>
                }
              />

              {/* 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>

            <MobileContactBar />
            <CompareBar />
            <PropzAdvisor />

          </BrowserRouter>
        </ShortlistProvider>
      </CompareProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;