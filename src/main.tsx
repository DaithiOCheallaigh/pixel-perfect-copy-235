import { createRoot, hydrateRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";

const container = document.getElementById("root")!;
const app = (
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
// Route shells ship a prerendered body (src/prerender): hydrate it; the bare index.html still mounts fresh.
if (container.firstElementChild) hydrateRoot(container, app);
else createRoot(container).render(app);
