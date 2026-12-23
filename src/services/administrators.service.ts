import { api } from "./api";

export interface Admin {
  id: number;
  publicId: string;
  fullName: string | null;
  email: string;
  phone: string;
  role: "ADMIN";
  isBlocked: boolean;
  isSuperAdmin: boolean;
  createdAt: string;
}

export interface AdminPermission {
  id: number;
  key: string;
  module: string;
  action: string;
  description: string | null;
  isActive?: boolean;
}

export interface CreateAdminInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface AssignPermissionsInput {
  permissionIds: number[];
}

interface ListResponse<T> {
  items: T[];
  total?: number;
}

function extractList<T>(data: T[] | ListResponse<T>): T[] {
  if (Array.isArray(data)) {
    return data;
  }

  if (data && Array.isArray((data as ListResponse<T>).items)) {
    return (data as ListResponse<T>).items;
  }

  return [];
}

export const adminAdministratorsService = {
  async listAdmins(): Promise<Admin[]> {
    const response = await api.get<ListResponse<Admin> | Admin[]>(
      "/admin/users/admins"
    );

    return extractList(response.data);
  },

  async createAdmin(input: CreateAdminInput): Promise<Admin> {
    const response = await api.post<Admin | { admin: Admin }>(
      "/admin/users/admins",
      input
    );

    const data = response.data;

    return "admin" in data ? data.admin : data;
  },

  async listPermissions(): Promise<AdminPermission[]> {
    const response = await api.get<
      ListResponse<AdminPermission> | AdminPermission[]
    >("/admin/permissions/catalog");

    return extractList(response.data);
  },

  async syncPermissionCatalog(): Promise<void> {
    await api.post("/admin/permissions/catalog/sync");
  },

  async getAdminPermissions(adminId: number): Promise<AdminPermission[]> {
    const response = await api.get<
      | AdminPermission[]
      | ListResponse<AdminPermission>
      | { permissions: AdminPermission[] }
    >(`/admin/permissions/${adminId}`);

    const data = response.data;

    if (Array.isArray(data)) {
      return data;
    }

    if ("permissions" in data && Array.isArray(data.permissions)) {
      return data.permissions;
    }

    if ("items" in data && Array.isArray(data.items)) {
      return data.items;
    }

    return [];
  },

  async assignPermissions(
    adminId: number,
    input: AssignPermissionsInput
  ): Promise<void> {
    await api.put(`/admin/permissions/${adminId}`, input);
  },
};
