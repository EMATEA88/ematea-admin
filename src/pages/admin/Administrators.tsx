
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Users,
  UserPlus,
  RefreshCw,
  Save,
  Search,
  Lock,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAdminPermissions } from "../../contexts/AdminPermissionsContext";
import {
  adminAdministratorsService,
  type Admin,
  type AdminPermission,
  type CreateAdminInput,
} from "../../services/administrators.service";

const emptyForm: CreateAdminInput = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
};

export default function AdministratorsPage() {
  const { isSuperAdmin } = useAdminPermissions();

  const [admins, setAdmins] = useState<Admin[]>([]);
  const [catalog, setCatalog] = useState<AdminPermission[]>([]);
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<CreateAdminInput>(emptyForm);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingPermissions, setLoadingPermissions] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [adminList, permissionList] = await Promise.all([
        adminAdministratorsService.listAdmins(),
        adminAdministratorsService.listPermissions(),
      ]);

      setAdmins(adminList);
      setCatalog(permissionList);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.error ||
          error?.message ||
          "Não foi possível carregar os administradores."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      void loadData();
    }
  }, [isSuperAdmin, loadData]);

  const modules = useMemo(() => {
    return catalog.reduce<Record<string, AdminPermission[]>>(
      (result, permission) => {
        if (!result[permission.module]) {
          result[permission.module] = [];
        }

        result[permission.module].push(permission);
        return result;
      },
      {}
    );
  }, [catalog]);

  const filteredAdmins = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return admins;

    return admins.filter((admin) => {
      return (
        (admin.fullName || "").toLowerCase().includes(term) ||
        (admin.email || "").toLowerCase().includes(term) ||
        (admin.phone || "").toLowerCase().includes(term)
      );
    });
  }, [admins, search]);

  async function createAdmin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setCreating(true);

      await adminAdministratorsService.createAdmin({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
      });

      setForm(emptyForm);

      // Recarrega a lista diretamente da base de dados.
      await loadData();

      toast.success("Administrador criado com sucesso.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.error ||
          error?.message ||
          "Não foi possível criar o administrador."
      );
    } finally {
      setCreating(false);
    }
  }

  async function selectAdmin(admin: Admin) {
    if (admin.isSuperAdmin) {
      toast.error("O Admin Geral não pode ter permissões alteradas.");
      return;
    }

    setSelectedAdmin(admin);
    setSelectedPermissions([]);
    setLoadingPermissions(true);

    try {
      const permissions =
        await adminAdministratorsService.getAdminPermissions(admin.id);

      setSelectedPermissions(
        [...new Set(permissions.map((permission) => permission.id))]
      );
    } catch (error: any) {
      setSelectedAdmin(null);

      toast.error(
        error?.response?.data?.error ||
          "Não foi possível carregar as permissões deste administrador."
      );
    } finally {
      setLoadingPermissions(false);
    }
  }

  function togglePermission(permissionId: number) {
    setSelectedPermissions((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId]
    );
  }

  function toggleModule(module: string) {
    const modulePermissions = modules[module] || [];
    const moduleIds = modulePermissions.map((permission) => permission.id);

    const allSelected = moduleIds.every((id) =>
      selectedPermissions.includes(id)
    );

    setSelectedPermissions((current) =>
      allSelected
        ? current.filter((id) => !moduleIds.includes(id))
        : [...new Set([...current, ...moduleIds])]
    );
  }

  async function savePermissions() {
    if (!selectedAdmin) return;

    try {
      setSaving(true);

      await adminAdministratorsService.assignPermissions(
        selectedAdmin.id,
        { permissionIds: selectedPermissions }
      );

      toast.success("Permissões atualizadas com sucesso.");

      // Confirma os dados persistidos no backend.
      const savedPermissions =
        await adminAdministratorsService.getAdminPermissions(
          selectedAdmin.id
        );

      setSelectedPermissions(
        savedPermissions.map((permission) => permission.id)
      );
    } catch (error: any) {
      toast.error(
        error?.response?.data?.error ||
          "Não foi possível guardar as permissões."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!isSuperAdmin) {
    return (
      <div className="p-8 text-center text-neutral-400">
        <Lock size={36} className="mx-auto mb-3" />

        <h2 className="text-lg font-semibold text-white">
          Acesso restrito
        </h2>

        <p>Esta área está disponível apenas para o Admin Geral.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-white">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-amber-400" size={28} />

            <h1 className="text-2xl font-bold">
              Gestão de Administradores
            </h1>
          </div>

          <p className="text-sm text-neutral-400 mt-2">
            Criação de contas administrativas e controlo de acessos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-neutral-700 hover:bg-neutral-800 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Atualizar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#151A20] border border-[#252B33] rounded-xl p-5">
          <Users className="text-blue-400 mb-3" />

          <p className="text-sm text-neutral-400">Administradores</p>

          <h2 className="text-3xl font-bold mt-1">
            {admins.length}
          </h2>
        </div>

        <div className="bg-[#151A20] border border-[#252B33] rounded-xl p-5">
          <ShieldCheck className="text-amber-400 mb-3" />

          <p className="text-sm text-neutral-400">
            Permissões disponíveis
          </p>

          <h2 className="text-3xl font-bold mt-1">
            {catalog.length}
          </h2>
        </div>

        <div className="bg-[#151A20] border border-[#252B33] rounded-xl p-5">
          <Check className="text-emerald-400 mb-3" />

          <p className="text-sm text-neutral-400">Módulos disponíveis</p>

          <h2 className="text-3xl font-bold mt-1">
            {Object.keys(modules).length}
          </h2>
        </div>
      </div>

      <section className="bg-[#151A20] border border-[#252B33] rounded-xl p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-6">
          <UserPlus className="text-amber-400" />

          <div>
            <h2 className="font-semibold text-lg">
              Criar administrador
            </h2>

            <p className="text-xs text-neutral-400">
              A nova conta será criada sem permissões atribuídas.
            </p>
          </div>
        </div>

        <form
          onSubmit={createAdmin}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <input
            required
            minLength={2}
            placeholder="Nome completo"
            value={form.fullName}
            onChange={(e) =>
              setForm({ ...form, fullName: e.target.value })
            }
            className="bg-[#0B0E11] border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
          />

          <input
            required
            type="email"
            placeholder="E-mail"
            value={form.email}
            onChange={(e) =>
              setForm({ ...form, email: e.target.value })
            }
            className="bg-[#0B0E11] border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
          />

          <input
            required
            placeholder="Telefone"
            value={form.phone}
            onChange={(e) =>
              setForm({ ...form, phone: e.target.value })
            }
            className="bg-[#0B0E11] border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
          />

          <input
            required
            type="password"
            minLength={8}
            placeholder="Palavra-passe (mínimo 8 caracteres)"
            value={form.password}
            onChange={(e) =>
              setForm({ ...form, password: e.target.value })
            }
            className="bg-[#0B0E11] border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
          />

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="flex items-center gap-2 px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-black font-semibold disabled:opacity-50"
            >
              <UserPlus size={17} />

              {creating ? "A criar..." : "Criar administrador"}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-[#151A20] border border-[#252B33] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold">
              Administradores registados
            </h2>

            <p className="text-sm text-neutral-400">
              Selecione um administrador para gerir as permissões.
            </p>
          </div>

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-3 text-neutral-500"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar administrador..."
              className="bg-[#0B0E11] border border-neutral-700 rounded-lg pl-10 pr-4 py-2.5 outline-none focus:border-amber-500 w-full sm:w-72"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-neutral-400 py-8 text-center">
            A carregar administradores...
          </p>
        ) : filteredAdmins.length === 0 ? (
          <p className="text-neutral-400 py-8 text-center">
            Nenhum administrador encontrado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-neutral-400 border-b border-neutral-800 text-left">
                  <th className="py-3 pr-4">Nome</th>
                  <th className="py-3 pr-4">E-mail</th>
                  <th className="py-3 pr-4">Telefone</th>
                  <th className="py-3 pr-4">Estado</th>
                  <th className="py-3 text-right">Ação</th>
                </tr>
              </thead>

              <tbody>
                {filteredAdmins.map((admin) => (
                  <tr
                    key={admin.id}
                    className="border-b border-neutral-800/70"
                  >
                    <td className="py-4 pr-4 font-medium">
                      {admin.fullName || "Sem nome"}

                      {admin.isSuperAdmin && (
                        <span className="block text-xs text-amber-400 mt-1">
                          Admin Geral
                        </span>
                      )}
                    </td>

                    <td className="py-4 pr-4 text-neutral-400">
                      {admin.email}
                    </td>

                    <td className="py-4 pr-4 text-neutral-400">
                      {admin.phone}
                    </td>

                    <td className="py-4 pr-4">
                      <span
                        className={
                          admin.isBlocked
                            ? "text-red-400"
                            : "text-emerald-400"
                        }
                      >
                        {admin.isBlocked ? "Bloqueado" : "Ativo"}
                      </span>
                    </td>

                    <td className="py-4 text-right">
                      {admin.isSuperAdmin ? (
                        <span className="text-xs text-neutral-500">
                          Acesso total
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void selectAdmin(admin)}
                          className="px-3 py-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
                        >
                          Gerir permissões
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedAdmin && (
        <section className="bg-[#151A20] border border-[#252B33] rounded-xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-semibold">
                Permissões de {selectedAdmin.fullName}
              </h2>

              <p className="text-sm text-neutral-400">
                {selectedAdmin.email}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm text-neutral-400">
                {selectedPermissions.length} selecionadas
              </span>

              <button
                type="button"
                onClick={() => void savePermissions()}
                disabled={saving || loadingPermissions}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
              >
                <Save size={16} />

                {saving ? "A guardar..." : "Guardar permissões"}
              </button>
            </div>
          </div>

          {loadingPermissions ? (
            <p className="text-center py-8 text-neutral-400">
              A carregar permissões...
            </p>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {Object.entries(modules).map(([module, permissions]) => {
                const allSelected = permissions.every((permission) =>
                  selectedPermissions.includes(permission.id)
                );

                return (
                  <div
                    key={module}
                    className="border border-neutral-800 rounded-xl p-4"
                  >
                    <div className="flex justify-between items-center gap-3 mb-4">
                      <h3 className="font-semibold capitalize">
                        {module.replaceAll("-", " ")}
                      </h3>

                      <button
                        type="button"
                        onClick={() => toggleModule(module)}
                        className="text-xs text-amber-400 hover:text-amber-300"
                      >
                        {allSelected
                          ? "Desmarcar módulo"
                          : "Selecionar módulo"}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {permissions.map((permission) => (
                        <label
                          key={permission.id}
                          className="flex items-start gap-3 cursor-pointer group"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPermissions.includes(
                              permission.id
                            )}
                            onChange={() =>
                              togglePermission(permission.id)
                            }
                            className="mt-1 accent-amber-500"
                          />

                          <span className="min-w-0">
                            <span className="block text-sm group-hover:text-amber-300">
                              {permission.description || permission.key}
                            </span>

                            <span className="block text-xs text-neutral-500 mt-1">
                              {permission.key}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
