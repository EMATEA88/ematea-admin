
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAdminPermissions } from "../../contexts/AdminPermissionsContext";

interface PermissionRouteProps {
  module: string;
  children: ReactNode;
}

export default function PermissionRoute({
  module,
  children,
}: PermissionRouteProps) {
  const { loading, isSuperAdmin, hasPermission } =
    useAdminPermissions();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-gray-400">
        A verificar permissões...
      </div>
    );
  }

  if (isSuperAdmin || hasPermission(`${module}.view`)) {
    return <>{children}</>;
  }

  return <Navigate to="/admin" replace />;
}
