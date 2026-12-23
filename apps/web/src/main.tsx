import { lazy, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Boundary } from "./components/ui/common";
import { Library } from "./components/Categories";
import { JoinPage } from "./components/Join";
import { Home } from "./pages/Home";
import { Shell } from "./layouts/Shell";
import "./styles/main.css";

const Information = lazy(() => import("./pages/Information"));
const client = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boundary>
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Home />} />
              <Route path="tests" element={<Library />} />
              <Route path="join" element={<JoinPage />} />
              <Route path="*" element={<Information />} />
            </Route>
            <Route element={<Shell app />}>
              {[
                "dashboard",
                "classrooms",
                "admin",
                "create",
                "ai-studio",
                "arena",
              ].map((path) => (
                <Route path={path} key={path} element={<Information />} />
              ))}
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </Boundary>
  </StrictMode>,
);
