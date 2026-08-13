import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import AppErrorBoundary from "./components/AppErrorBoundary.tsx";
import "./index.css";
import { scheduleDeferredAnalytics } from "@/lib/loadAnalytics";
import { runWhenIdle } from "@/lib/deferIdle";
import { startActivityHeartbeat } from "@/services/authService";

if (typeof window !== "undefined") {
  scheduleDeferredAnalytics();
}

const restoreSpaPathFromFallback = () => {
  const url = new URL(window.location.href);
  const fallbackPath = url.searchParams.get("__spa_path__");
  if (!fallbackPath) return;

  url.searchParams.delete("__spa_path__");
  const cleanedQuery = url.searchParams.toString();
  const baseUrl = `${url.pathname}${cleanedQuery ? `?${cleanedQuery}` : ""}${url.hash}`;
  const nextUrl = fallbackPath.startsWith("/") ? fallbackPath : `/${fallbackPath}`;
  window.history.replaceState(null, "", nextUrl || baseUrl);
};

restoreSpaPathFromFallback();

runWhenIdle(() => startActivityHeartbeat());

// Keep prerendered hero/SEO HTML visible until React paints (improves LCP on mobile + desktop).
const rootEl = document.getElementById("root");

createRoot(rootEl!).render(
  <HelmetProvider>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </HelmetProvider>
);
