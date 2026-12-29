import { lazy, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { Boundary } from "./components/ui/common";
import { Library } from "./components/Categories";
import { JoinPage } from "./components/Join";
import { Home } from "./pages/Home";
import { Shell } from "./layouts/Shell";
import "./styles/main.css";

const Information = lazy(() => import("./pages/Information"));
import { client } from "./lib/session";
import "./styles/account.css";
const Exam = lazy(() => import("./exam/Exam"));
const Live = lazy(() => import("./live/Live"));
const Studio = lazy(() => import("./studio/Studio"));
const AIStudio = lazy(() => import("./ai/AIStudio"));
const Arena = lazy(() => import("./arena/Arena"));
const Practice = lazy(() => import("./practice/Practice"));
const Staff = lazy(() => import("./pages/Staff"));
const Auth = lazy(() => import("./pages/Auth"));
const Account = lazy(() => import("./pages/Account"));
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boundary>
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Home />} />
              <Route path="tests" element={<Library />} />
              {[
                "login",
                "register",
                "forgot-password",
                "admin/forgot-password",
                "resend",
                "verify-email",
                "reset-password",
              ].map((path) => (
                <Route
                  key={path}
                  path={path}
                  caseSensitive
                  element={<Auth key={path} />}
                />
              ))}
              <Route path="join" element={<JoinPage />} />
              <Route path="*" element={<Information />} />
            </Route>
            <Route element={<Shell app />}>
              <Route path="admin/login" element={<Staff key="login" />} />
              <Route
                path="admin/enroll"
                element={<Staff key="enroll" mode="enroll" />}
              />
              <Route
                path="admin/security"
                element={<Staff key="rotate" mode="rotate" />}
              />
              {["rooms", "rooms/new/:release", "room/:id"].map((path) => (
                <Route key={path} path={path} element={<Live />} />
              ))}
              {["exam/:id", "history", "results/:work"].map((path) => (
                <Route key={path} path={path} element={<Exam />} />
              ))}
              {[
                "dashboard",
                "settings",
                "admin",
                "analytics",
                "analytics/subjects",
                "goals",
                "progress",
                "revision",
                "bookmarks",
              ].map((path) => (
                <Route
                  key={path}
                  path={path}
                  caseSensitive
                  element={<Account key={path} />}
                />
              ))}
              {[
                "create",
                "create/:id",
                "bank",
                "moderation",
                "share/:id",
                "library",
              ].map((path) => (
                <Route path={path} key={path} element={<Studio />} />
              ))}
              <Route path="ai-studio" element={<AIStudio />} />
              {[
                "practice",
                "practice/new",
                "practice/session/:id",
                "practice/shared",
              ].map((path) => (
                <Route key={path} path={path} element={<Practice />} />
              ))}
              <Route path="arena/:id?" element={<Arena />} />
              {["classrooms"].map((path) => (
                <Route path={path} key={path} element={<Information />} />
              ))}
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </Boundary>
  </StrictMode>,
);
