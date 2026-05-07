import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";
import { startActivityHeartbeat } from "@/services/authService";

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
registerSW({ immediate: true });
startActivityHeartbeat();

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
