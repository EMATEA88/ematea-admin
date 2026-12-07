
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../services/api";

interface AdminPermissionsData {
  fullName: string | null;
  email: string | null;
  role: string | null;
  isSuperAdmin: boolean;
  permissions: string[];
}

interface AdminPermissionsContextType extends AdminPermissionsData {
  loading: boolean;
  error: string | null;
  hasPermission: (permission: string) => boolean;
  reloadPermissions: () => Promise<void>;
}

const AdminPermissionsContext =
  createContext<AdminPermissionsContextType | null>(null);

export function AdminPermissionsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [fullName, setFullName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadPermissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data } = await api.get<AdminPermissionsData>(
        "/admin/permissions/me"
      );

      setFullName(data.fullName || null);
      setEmail(data.email || null);
      setRole(data.role || null);
      setIsSuperAdmin(data.isSuperAdmin === true);

      setPermissions(
        Array.isArray(data.permissions) ? data.permissions : []
      );
    } catch (err: any) {
      setFullName(null);
      setEmail(null);
      setRole(null);
      setIsSuperAdmin(false);
      setPermissions([]);

      setError(
        err?.response?.data?.error ||
          "Não foi possível carregar os dados do administrador."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadPermissions();
  }, [reloadPermissions]);

  const hasPermission = useCallback(
    (permission: string) => {
      return isSuperAdmin || permissions.includes(permission);
    },
    [isSuperAdmin, permissions]
  );

  return (
    <AdminPermissionsContext.Provider
      value={{
        fullName,
        email,
        role,
        isSuperAdmin,
        permissions,
        loading,
        error,
        hasPermission,
        reloadPermissions,
      }}
    >
      {children}
    </AdminPermissionsContext.Provider>
  );
}

export function useAdminPermissions() {
  const context = useContext(AdminPermissionsContext);

  if (!context) {
    throw new Error(
      "useAdminPermissions deve ser usado dentro de AdminPermissionsProvider."
    );
  }

  return context;
}
