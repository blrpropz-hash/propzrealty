import { useEffect, useState } from "react";
import PropzLogo from "@/assets/propz-logo.png";
import { processImageSrc } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";

type Props = {
  src?: string | null;
  alt?: string;
  className?: string;
};

/**
 * Site logo with CMS URL support. Falls back to bundled asset when the remote
 * logo is missing or returns a non-image (common with stale hostnames).
 */
export default function BrandLogo({ src, alt = "Propz Realty", className }: Props) {
  const [errored, setErrored] = useState(false);
  const remote = String(src || "").trim();
  const resolved = remote ? processImageSrc(remote) || remote : "";
  const logoSrc = !errored && resolved ? resolved : PropzLogo;

  useEffect(() => {
    setErrored(false);
  }, [resolved]);

  return (
    <img
      src={logoSrc}
      alt={alt}
      className={cn(className)}
      onError={() => setErrored(true)}
    />
  );
}
