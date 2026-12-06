import { Navigate, useLocation } from "react-router-dom";
import { isCoreLoggedIn, getCoreUser } from "../api/coreClient.js";
import { coreRoleHomePath } from "../api/coreAuth.js";

// Route guard for the enterprise portals. `projects` limits a route to one or
// more project DBs (training / medical / core); `roles` limits it to specific
// role keys. A Super Admin always passes (mirrors the backend rule).
export function RequireCoreAuth({ children, projects, roles }) {
  const location = useLocation();

  if (!isCoreLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const user = getCoreUser();
  const role = String(user?.role || "").toLowerCase();
  const project = String(user?.project || "").toLowerCase();
  const isSuper = Boolean(user?.isSuperAdmin) || role === "superadmin";

  if (roles && roles.length && !isSuper && !roles.map((r) => r.toLowerCase()).includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (projects && projects.length && !isSuper && !projects.map((p) => p.toLowerCase()).includes(project)) {
    return <Navigate to={coreRoleHomePath(user)} replace />;
  }

  return children;
}

export default RequireCoreAuth;
