import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { CompareProvider } from "@/contexts/CompareContext";
import { ShortlistProvider } from "@/contexts/ShortlistContext";
import { SiteSettingsProvider } from "@/contexts/SiteSettingsContext";
import MobileContactBar from "@/components/MobileContactBar";
import HomeFloatingFooter from "@/components/HomeFloatingFooter";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import CustomSearchPromo from "@/components/leads/CustomSearchPromo";
import ScrollToTop from "@/components/ScrollToTop";
import MetaRouteTracker from "@/components/MetaRouteTracker";
import VisitorRouteTracker from "@/components/VisitorRouteTracker";
import TrailingSlashRedirect from "@/components/TrailingSlashRedirect";
import Navbar from "@/components/Navbar";
import RequireAdminRoute from "@/components/admin/RequireAdminRoute";
import RequireDeveloperRoute from "@/components/developer/RequireDeveloperRoute";

import Index from "./pages/Index";
const Projects = lazy(() => import("./pages/Projects"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const Compare = lazy(() => import("./pages/Compare"));
const Shortlist = lazy(() => import("./pages/Shortlist"));
import WhyPropz from "./pages/WhyPropz";
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Disclaimer = lazy(() => import("./pages/Disclaimer"));
const MyVisits = lazy(() => import("./pages/MyVisits"));
const Login = lazy(() => import("./pages/Login"));
const ThankYou = lazy(() => import("./pages/ThankYou"));
const SeoListingPage = lazy(() => import("./pages/SeoListingPage"));
import SeoListingCatchAll from "@/components/SeoListingCatchAll";
import { SEO_LISTINGS } from "@/lib/seoListings";
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Developers = lazy(() => import("./pages/Developers"));
const DeveloperProfile = lazy(() => import("./pages/DeveloperProfile"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const SitemapPage = lazy(() => import("./pages/Sitemap"));
// Admin Pages
const AdminLogin = lazy(() => import("./pages/admin/Login"));
const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminProjects = lazy(() => import("./pages/admin/Projects"));
const AdminAddProject = lazy(() => import("./pages/admin/AddProject"));
const AdminEditProject = lazy(() => import("./pages/admin/EditProject"));
const AdminUsers = lazy(() => import("./pages/admin/Users"));
const AdminActivities = lazy(() => import("./pages/admin/Activities"));
const AdminCallTracks = lazy(() => import("./pages/admin/CallTracks"));
const AdminVisitors = lazy(() => import("./pages/admin/Visitors"));
const AdminSettings = lazy(() => import("./pages/admin/Settings"));
const AdminMediaLibrary = lazy(() => import("./pages/admin/MediaLibrary"));
const AdminHomepageBuilder = lazy(() => import("./pages/admin/HomepageBuilder"));
const AdminPages = lazy(() => import("./pages/admin/Pages"));
const AdminPageEdit = lazy(() => import("./pages/admin/PageEdit"));
const AdminHeroSlides = lazy(() => import("./pages/admin/HeroSlides"));
const AdminDevelopers = lazy(() => import("./pages/admin/Developers"));
const AdminSheets = lazy(() => import("./pages/admin/Sheets"));
const AdminSeoPages = lazy(() => import("./pages/admin/SeoPages"));
const AdminBlogs = lazy(() => import("./pages/admin/Blogs"));
const AdminCmsPages = lazy(() => import("./pages/admin/CmsPages"));
const AdminCmsPageEdit = lazy(() => import("./pages/admin/CmsPageEdit"));
const CmsPageView = lazy(() => import("./pages/CmsPageView"));
const AdminMfaVerify = lazy(() => import("./pages/admin/MfaVerify"));
const DeveloperLogin = lazy(() => import("./pages/developer/Login"));
const DeveloperDashboard = lazy(() => import("./pages/developer/Dashboard"));

const queryClient = new QueryClient();

const AppChrome = () => {
  const location = useLocation();
  const hideNavbar = location.pathname.startsWith("/admin/") || location.pathname.startsWith("/developer/");

  return (
    <>
      {/* This resets scroll when page changes */}
      <ScrollToTop />
      <TrailingSlashRedirect />
      <MetaRouteTracker />
      <VisitorRouteTracker />
      {!hideNavbar && <Navbar />}
      <Suspense
        fallback={
          <div className="min-h-[40vh] flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        }
      >
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Index />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:area/:slug" element={<ProjectDetail />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/shortlist" element={<Shortlist />} />
          <Route path="/why-propz" element={<WhyPropz />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/disclaimer" element={<Disclaimer />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/sitemap" element={<SitemapPage />} />
          <Route path="/my-visits" element={<MyVisits />} />
          <Route path="/thank-you" element={<ThankYou />} />
          <Route path="/login" element={<Login />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/p/:slug" element={<CmsPageView />} />
          <Route path="/developers" element={<Developers />} />
          <Route path="/developers/:slug" element={<DeveloperProfile />} />
          <Route path="/developer/login" element={<DeveloperLogin />} />
          <Route
            path="/developer/dashboard"
            element={
              <RequireDeveloperRoute>
                <DeveloperDashboard />
              </RequireDeveloperRoute>
            }
          />
          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/mfa" element={<AdminMfaVerify />} />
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
            path="/admin/seo-pages"
            element={
              <RequireAdminRoute>
                <AdminSeoPages />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/blogs"
            element={
              <RequireAdminRoute>
                <AdminBlogs />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/cms-pages"
            element={
              <RequireAdminRoute>
                <AdminCmsPages />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/cms-pages/:id"
            element={
              <RequireAdminRoute>
                <AdminCmsPageEdit />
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
            path="/admin/activities"
            element={
              <RequireAdminRoute>
                <AdminActivities />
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
          <Route
            path="/admin/visitors"
            element={
              <RequireAdminRoute>
                <AdminVisitors />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/media"
            element={
              <RequireAdminRoute>
                <AdminMediaLibrary />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/homepage"
            element={
              <RequireAdminRoute>
                <AdminHomepageBuilder />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/pages"
            element={
              <RequireAdminRoute>
                <AdminPages />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/pages/:key"
            element={
              <RequireAdminRoute>
                <AdminPageEdit />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/hero-slides"
            element={
              <RequireAdminRoute>
                <AdminHeroSlides />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <RequireAdminRoute>
                <AdminSettings />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/developers"
            element={
              <RequireAdminRoute>
                <AdminDevelopers />
              </RequireAdminRoute>
            }
          />
          <Route
            path="/admin/sheets"
            element={
              <RequireAdminRoute>
                <AdminSheets />
              </RequireAdminRoute>
            }
          />

          {/* SEO landing pages (e.g. /2-bhk-flats-in-bangalore) */}
          {SEO_LISTINGS.map((listing) => (
            <Route key={listing.slug} path={listing.slug} element={<SeoListingPage />} />
          ))}

          {/* 404 — also handles SEO slugs if explicit routes miss */}
          <Route path="*" element={<SeoListingCatchAll />} />
        </Routes>
      </Suspense>

      <MobileContactBar />
      <HomeFloatingFooter />
      <CookieConsentBanner />
      <CustomSearchPromo />
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <SiteSettingsProvider>
      <CompareProvider>
        <ShortlistProvider>
          <Toaster />
          <Sonner />

          <BrowserRouter>
            <AppChrome />
          </BrowserRouter>
        </ShortlistProvider>
      </CompareProvider>
      </SiteSettingsProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;