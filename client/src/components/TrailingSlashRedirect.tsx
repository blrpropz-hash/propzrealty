import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Client-side fallback: strip trailing slashes (except "/") so /compare/ and /compare
 * resolve to one URL when the host does not 301 at the edge yet.
 */
export default function TrailingSlashRedirect() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (pathname.length > 1 && pathname.endsWith("/")) {
      const normalized = pathname.replace(/\/+$/, "");
      navigate(`${normalized}${search}${hash}`, { replace: true });
    }
  }, [pathname, search, hash, navigate]);

  return null;
}
