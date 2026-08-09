// Guarded service worker registration. Only runs in production on the real
// published site — never in Lovable preview, iframes, or dev.
const SW_PATH = "/sw.js";

function isPreviewHost(host: string) {
  return (
    host.startsWith("id-preview--") ||
    host.startsWith("preview--") ||
    host === "lovableproject.com" ||
    host.endsWith(".lovableproject.com") ||
    host === "lovableproject-dev.com" ||
    host.endsWith(".lovableproject-dev.com") ||
    host === "beta.lovable.dev" ||
    host.endsWith(".beta.lovable.dev")
  );
}

async function unregisterSelf() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      regs
        .filter((r) => r.active?.scriptURL.endsWith(SW_PATH))
        .map((r) => r.unregister()),
    );
  } catch {
    /* ignore */
  }
}

export function registerPwa() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  const params = new URLSearchParams(window.location.search);
  const inIframe = window.self !== window.top;
  const host = window.location.hostname;
  const refused =
    !import.meta.env.PROD ||
    inIframe ||
    isPreviewHost(host) ||
    params.get("sw") === "off";

  if (refused) {
    void unregisterSelf();
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register(SW_PATH).catch(() => {
      /* ignore */
    });
  });
}