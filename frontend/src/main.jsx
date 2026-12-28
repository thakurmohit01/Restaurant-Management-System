import { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/home.css";
import "./styles/menu.css";
import "./styles/floor-map.css";
import "./styles/admin.css";
import "./styles/skeleton.css";
import { App } from "./App";
import { LoadingScreen } from "./components/common/LoadingScreen";

const AdminPage = lazy(() =>
  import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })),
);

const path = location.pathname.replace(/\/$/, "");

createRoot(document.getElementById("app")).render(
  path === "/admin" ? (
    <Suspense fallback={<LoadingScreen variant="admin" />}>
      <AdminPage />
    </Suspense>
  ) : (
    <App />
  ),
);
