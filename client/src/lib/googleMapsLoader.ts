let mapsApiPromise: Promise<void> | null = null;

type GoogleMapsWindow = Window & {
  google?: {
    maps?: {
      importLibrary?: (name: string) => Promise<unknown>;
      visualization?: { HeatmapLayer?: unknown };
      geometry?: unknown;
    };
  };
};

function getGoogle(): GoogleMapsWindow["google"] {
  return (window as GoogleMapsWindow).google;
}

async function waitForImportLibrary(timeoutMs = 8000): Promise<NonNullable<GoogleMapsWindow["google"]>["maps"]> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const maps = getGoogle()?.maps;
    if (maps?.importLibrary) return maps;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error("Google Maps API loaded but importLibrary is unavailable");
}

async function importRequiredLibraries(maps: NonNullable<GoogleMapsWindow["google"]>["maps"]) {
  if (!maps?.importLibrary) {
    throw new Error("Google Maps importLibrary is unavailable");
  }
  await maps.importLibrary("maps");
  await maps.importLibrary("geometry");
  try {
    await maps.importLibrary("visualization");
  } catch {
    // HeatmapLayer removed from many Maps channels after May 2026 — non-fatal.
  }
}

/**
 * Load Maps JS once, then import libraries via `importLibrary`
 * (required with `loading=async` — script onload alone does not attach libs).
 */
export function loadGoogleMapsApi(apiKey: string): Promise<void> {
  if (!apiKey) return Promise.reject(new Error("Google Maps API key is missing"));
  if (mapsApiPromise) return mapsApiPromise;

  mapsApiPromise = (async () => {
    const existingMaps = getGoogle()?.maps;
    if (existingMaps?.importLibrary) {
      await importRequiredLibraries(existingMaps);
      return;
    }

    await new Promise<void>((resolve, reject) => {
      const prior = document.querySelector<HTMLScriptElement>("script[data-propz-google-maps]");
      if (prior) {
        if (getGoogle()?.maps?.importLibrary) {
          resolve();
          return;
        }
        const onLoad = () => {
          prior.removeEventListener("load", onLoad);
          prior.removeEventListener("error", onError);
          resolve();
        };
        const onError = () => {
          prior.removeEventListener("load", onLoad);
          prior.removeEventListener("error", onError);
          reject(new Error("Google Maps failed to load"));
        };
        prior.addEventListener("load", onLoad);
        prior.addEventListener("error", onError);
        return;
      }

      const script = document.createElement("script");
      script.dataset.propzGoogleMaps = "1";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&v=weekly`;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Google Maps failed to load"));
      document.head.appendChild(script);
    });

    const maps = await waitForImportLibrary();
    await importRequiredLibraries(maps);
  })().catch((err) => {
    mapsApiPromise = null;
    throw err;
  });

  return mapsApiPromise;
}

/** True when Google's native HeatmapLayer is still present on this Maps version. */
export function hasNativeHeatmapLayer(): boolean {
  return Boolean(getGoogle()?.maps?.visualization?.HeatmapLayer);
}
