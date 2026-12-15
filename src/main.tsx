import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { queryClient } from "./lib/query-client";
import { initProductionLogger } from "./lib/logger";

initProductionLogger();

// Route pages are lazy chunks. After a deploy, an open tab may ask for a chunk
// hash that no longer exists; reload once to pick up the new build instead of
// showing the error boundary. The session flag stops a reload loop if the new
// build is itself broken.
const CHUNK_RELOAD_KEY = "endebeto:chunk-reload";
window.addEventListener("vite:preloadError", (event) => {
  if (sessionStorage.getItem(CHUNK_RELOAD_KEY)) return;
  sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
  event.preventDefault();
  window.location.reload();
});
window.addEventListener("load", () => {
  // A full load succeeded, so a later stale chunk may reload again.
  setTimeout(() => sessionStorage.removeItem(CHUNK_RELOAD_KEY), 10_000);
});

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </HelmetProvider>
);
