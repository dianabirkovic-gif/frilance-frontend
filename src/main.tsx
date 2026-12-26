import { QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { queryClient } from "./api/queryClient";
import { AuthProvider } from "./hooks/AuthProvider";
import { LocaleProvider } from "./i18n/LocaleProvider";
import { router } from "./router";
import { UpdateBanner } from "./molecules/UpdateBanner/UpdateBanner";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./theme/tokens.css";
import "./theme/global.css";
import { IS_NATIVE_APP } from "./config/platform";

// The iPhone app gets its own small set of touch rules (global.css, `.native-app`).
if (IS_NATIVE_APP) document.body.classList.add("native-app");

function renderApp() {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LocaleProvider>
            <AuthProvider>
              <RouterProvider router={router} />
              <UpdateBanner />
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </React.StrictMode>,
  );
}

// Screenshot builds only (`ios-demo`): invented data instead of the server, and a short walk
// through the main screens. Every other build leaves this branch out entirely.
if (import.meta.env.VITE_DEMO === "true") {
  void import("./demo/demoApi").then(({ installDemoApi, startDemoTour }) => {
    installDemoApi();
    renderApp();
    startDemoTour((path) => void router.navigate(path));
  });
} else {
  renderApp();
}
