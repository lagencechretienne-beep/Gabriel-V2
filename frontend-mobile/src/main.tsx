import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "./styles.css";
import { App } from "./App";
import { LiveAnalysisProvider } from "./data/analysis-context";

const queryClient = new QueryClient();
const root = document.getElementById("gabriel-mobile-root") ?? document.getElementById("root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <LiveAnalysisProvider>
          <App />
        </LiveAnalysisProvider>
      </QueryClientProvider>
    </StrictMode>,
  );
}
