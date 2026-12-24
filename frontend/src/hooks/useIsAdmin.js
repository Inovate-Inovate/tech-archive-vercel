import { useEffect, useState } from "react";
import { getCurrentUser } from "../utils/api";
import { cacheAuthRole, isAdminCached } from "../utils/auth";

let pendingRoleRequest = null;

function fetchCurrentRole() {
  if (!pendingRoleRequest) {
    pendingRoleRequest = getCurrentUser()
      .then((response) => {
        const role = response?.data?.role;
        cacheAuthRole(role);
        return role;
      })
      .catch(() => isAdminCached())
      .finally(() => {
        pendingRoleRequest = null;
      });
  }

  return pendingRoleRequest;
}

// Used only to decide whether navigation links are shown. The backend still
// enforces admin access on every /api/admin request.
export default function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(() => isAdminCached());

  useEffect(() => {
    if (!localStorage.getItem("auth_token")) return undefined;

    let cancelled = false;
    fetchCurrentRole().then((role) => {
      if (!cancelled) setIsAdmin(role === "ADMIN");
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return isAdmin;
}
