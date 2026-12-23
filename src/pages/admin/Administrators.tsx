
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  Save,
  Search,
  LockKeyhole,
  X,
  KeyRound,
  Building2,
  Database,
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

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0B0E11] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-emerald-500";

export default function AdministratorsPage() {
  const { isSuperAdmin } = useAdminPermissions();

  const [admins, setAdmins] = useState<Admin[]>([]);
  const [catalog, setCatalog] = useState<AdminPermission[]>([]);
  const [permissionCounts, setPermissionCounts] = useState<Record<number, number | null>>({});
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<CreateAdminInput>(emptyForm);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [adminList, permissionList] = await Promise.all([
        adminAdministratorsService.listAdmins(),
        adminAdministratorsService.listPermissions(),
      ]);

      setAdmins(adminList);
      setCatalog(permissionList);

      // Carrega a quantidade real de permissões atribuídas a cada administrador.
      // O Admin Geral possui acesso total ao catálogo.
      const countEntries = await Promise.all(
        adminList.map(async (admin) => {
          if (admin.isSuperAdmin) {
            return [
              admin.id,
              permissionList.filter((permission) => permission.isActive !== false).length,
            ] as const;
          }

          try {
            const assignedPermissions =
              await adminAdministratorsService.getAdminPermissions(admin.id);
            const activeCount = assignedPermissions.filter(
              (permission) => permission.isActive !== false
            ).length;
            return [admin.id, activeCount] as const;
          } catch {
            // Distingue falha de carregamento de uma conta com zero permissões.
            return [admin.id, null] as const;
          }
        })
      );

      setPermissionCounts(Object.fromEntries(countEntries));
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

  useEffect(() => {
    if (!selectedAdmin) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) {
        setSelectedAdmin(null);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedAdmin, saving]);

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

  async function syncPermissionCatalog() {
    if (!isSuperAdmin || syncingCatalog) return;

    try {
      setSyncingCatalog(true);

      await adminAdministratorsService.syncPermissionCatalog();

      toast.success("Catálogo de permissões sincronizado com sucesso.");
      await loadData();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.error ||
          error?.message ||
          "Não foi possível sincronizar o catálogo de permissões."
      );
    } finally {
      setSyncingCatalog(false);
    }
  }

  async function createAdmin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setCreating(true);

      await adminAdministratorsService.createAdmin({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
      });

      setForm(emptyForm);
      setShowCreateForm(false);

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
          "Não foi possível carregar as permissões."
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
    if (!selectedAdmin || saving || loadingPermissions) return;

    try {
      setSaving(true);

      await adminAdministratorsService.assignPermissions(
        selectedAdmin.id,
        { permissionIds: selectedPermissions }
      );

      toast.success("Permissões atualizadas com sucesso.");

      // Fecha o modal após a confirmação de gravação pelo backend.
      setSelectedAdmin(null);
      setSelectedPermissions([]);

      // Atualiza os dados apresentados na página.
      await loadData();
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
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <LockKeyhole size={36} className="mb-3 text-gray-400" />
        <h2 className="text-lg font-semibold text-white">Acesso restrito</h2>
        <p className="mt-2 text-sm text-gray-400">
          Esta área está disponível apenas para o Admin Geral.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 text-white">
      {/* CABEÇALHO */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2.5 text-emerald-400">
              <Users size={22} />
            </div>

            <div>
              <h1 className="text-xl font-bold sm:text-2xl">
                Administradores
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Gestão de contas e controlo de acessos.
              </p>
            </div>
          </div>
        </div>

        
<div className="flex flex-wrap gap-2">
  <button
    type="button"
    onClick={() => void syncPermissionCatalog()}
    disabled={syncingCatalog || loading}
    className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
    title="Registar no sistema as permissões definidas no catálogo do backend"
  >
    <Database
      size={16}
      className={syncingCatalog ? "animate-pulse" : ""}
    />
    {syncingCatalog ? "A sincronizar..." : "Sincronizar catálogo"}
  </button>

  <button
    type="button"
    onClick={() => setShowCreateForm((current) => !current)}
    className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
  >
    {showCreateForm ? <X size={17} /> : <UserPlus size={17} />}
    {showCreateForm ? "Fechar formulário" : "Criar administrador"}
  </button>

  <button
    type="button"
    onClick={() => void loadData()}
    disabled={loading}
    className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#161A1F] px-4 py-2.5 text-sm font-medium transition hover:bg-[#20262D] disabled:opacity-50"
  >
    <RefreshCw
      size={16}
      className={loading ? "animate-spin" : ""}
    />
    Atualizar
  </button>
</div>
</div>

      {/* INDICADORES */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <StatCard
              title="Administradores"
              value={admins.length}
              icon={<Users size={20} />}
            />
            <StatCard
              title="Permissões disponíveis"
              value={catalog.length}
              icon={<KeyRound size={20} />}
            />
            <StatCard
              title="Módulos disponíveis"
              value={Object.keys(modules).length}
              icon={<Building2 size={20} />}
            />
          </>
        )}
      </div>

      {/* FORMULÁRIO DE CRIAÇÃO */}
      {showCreateForm && (
        <section className="rounded-2xl border border-white/5 bg-[#161A1F] p-5 sm:p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
              <UserPlus size={21} />
            </div>

            <div>
              <h2 className="font-semibold">Novo administrador</h2>
              <p className="text-xs text-gray-400">
                Preencha os dados para criar uma conta administrativa.
              </p>
            </div>
          </div>

          <form
            onSubmit={createAdmin}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <input
              required
              minLength={2}
              placeholder="Nome completo"
              value={form.fullName}
              onChange={(event) =>
                setForm({ ...form, fullName: event.target.value })
              }
              className={inputClass}
            />

            <input
              required
              type="email"
              placeholder="E-mail"
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
              className={inputClass}
            />

            <input
              required
              placeholder="Telefone"
              value={form.phone}
              onChange={(event) =>
                setForm({ ...form, phone: event.target.value })
              }
              className={inputClass}
            />

            <input
              required
              type="password"
              minLength={8}
              placeholder="Palavra-passe (mínimo 8 caracteres)"
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              className={inputClass}
            />

            <div className="flex justify-end gap-3 md:col-span-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setForm(emptyForm);
                }}
                disabled={creating}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={creating}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <UserPlus size={17} />
                )}
                {creating ? "A criar..." : "Criar administrador"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* LISTA DE ADMINISTRADORES */}
      <section className="rounded-2xl border border-white/5 bg-[#161A1F] p-5 sm:p-6">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold">Administradores registados</h2>
            <p className="mt-1 text-sm text-gray-400">
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              size={17}
              className="absolute left-3 top-3 text-gray-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Pesquisar administrador..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        {loading ? (
          <AdminTableSkeleton />
        ) : filteredAdmins.length === 0 ? (
          <div className="py-12 text-center">
            <Users size={30} className="mx-auto mb-3 text-gray-500" />
            <p className="text-sm text-gray-400">
              Nenhum administrador encontrado.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-3 py-4 font-medium">Administrador</th>
                  <th className="px-3 py-4 font-medium">E-mail</th>
                  <th className="px-3 py-4 font-medium">Telefone</th>
                  <th className="px-3 py-4 font-medium">Estado</th>
                  <th className="px-3 py-4 text-right font-medium">Ação</th>
                </tr>
              </thead>

              <tbody>
                {filteredAdmins.map((admin) => (
                  <tr
                    key={admin.id}
                    className="border-b border-white/5 transition hover:bg-white/[0.02]"
                  >
                    <td className="px-3 py-4">
                      <div className="font-medium text-white">
                        {admin.fullName || "Sem nome"}
                      </div>
                      <span
                        className={`mt-1 inline-block text-xs ${
                          admin.isSuperAdmin
                            ? "font-medium text-emerald-400"
                            : "text-gray-500"
                        }`}
                      >
                        {admin.isSuperAdmin
                          ? "Admin Geral · Acesso total"
                          : permissionCounts[admin.id] === undefined
                            ? "A carregar permissões..."
                            : permissionCounts[admin.id] === null
                              ? "Permissões indisponíveis"
                              : `${permissionCounts[admin.id]} ${
                                  permissionCounts[admin.id] === 1
                                    ? "permissão atribuída"
                                    : "permissões atribuídas"
                                }`}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-gray-400">
                      {admin.email}
                    </td>

                    <td className="px-3 py-4 text-gray-400">
                      {admin.phone || "—"}
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={
                          admin.isBlocked
                            ? "inline-flex items-center gap-1.5 text-xs text-rose-400"
                            : "inline-flex items-center gap-1.5 text-xs text-emerald-400"
                        }
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            admin.isBlocked ? "bg-rose-400" : "bg-emerald-400"
                          }`}
                        />
                        {admin.isBlocked ? "Bloqueado" : "Ativo"}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-right">
                      {admin.isSuperAdmin ? (
                        <span className="text-xs text-gray-500">
                          Acesso total
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void selectAdmin(admin)}
                          className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                        >
                          <KeyRound size={14} />
                          Gerir acessos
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

      {/* MODAL DE PERMISSÕES */}
      {selectedAdmin && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setSelectedAdmin(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="permissions-modal-title"
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11161B] shadow-2xl"
          >
            <header className="flex items-center justify-between gap-4 border-b border-white/10 p-5 sm:p-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
                  <KeyRound size={21} />
                </div>

                <div className="min-w-0">
                  <h2
                    id="permissions-modal-title"
                    className="font-semibold text-white"
                  >
                    Permissões do administrador
                  </h2>
                  <p className="truncate text-sm text-gray-400">
                    {selectedAdmin.fullName} · {selectedAdmin.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAdmin(null)}
                disabled={saving}
                aria-label="Fechar modal"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X size={21} />
              </button>
            </header>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3 sm:px-6">
              <span className="text-sm text-gray-400">
                {selectedPermissions.length} permissões selecionadas
              </span>

              <span className="text-xs text-gray-500">
                {Object.keys(modules).length} módulos
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {loadingPermissions ? (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="animate-pulse rounded-xl border border-white/5 bg-[#161A1F] p-5"
                    >
                      <div className="mb-5 h-4 w-1/3 rounded bg-white/10" />
                      <div className="space-y-4">
                        {Array.from({ length: 4 }).map((__, item) => (
                          <div
                            key={item}
                            className="h-4 w-3/4 rounded bg-white/10"
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {Object.entries(modules).map(([module, permissions]) => {
                    const allSelected = permissions.every((permission) =>
                      selectedPermissions.includes(permission.id)
                    );

                    return (
                      <div
                        key={module}
                        className="rounded-xl border border-white/10 bg-[#161A1F] p-4"
                      >
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div>
                            <h3 className="font-semibold capitalize text-white">
                              {module.replaceAll("-", " ")}
                            </h3>
                            <p className="mt-1 text-xs text-gray-500">
                              {permissions.length} permissões
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleModule(module)}
                            className="shrink-0 text-xs font-medium text-emerald-400 transition hover:text-emerald-300"
                          >
                            {allSelected ? "Desmarcar tudo" : "Selecionar tudo"}
                          </button>
                        </div>

                        <div className="space-y-3">
                          {permissions.map((permission) => (
                            <label
                              key={permission.id}
                              className="flex cursor-pointer items-start gap-3 rounded-lg p-2 transition hover:bg-white/[0.03]"
                            >
                              <input
                                type="checkbox"
                                checked={selectedPermissions.includes(
                                  permission.id
                                )}
                                onChange={() =>
                                  togglePermission(permission.id)
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
                              />

                              <span className="min-w-0">
                                <span className="block text-sm text-gray-200">
                                  {permission.description || permission.key}
                                </span>
                                <span className="mt-1 block break-all text-xs text-gray-500">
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
            </div>

            <footer className="flex flex-col-reverse gap-3 border-t border-white/10 p-5 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedAdmin(null)}
                disabled={saving}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void savePermissions()}
                disabled={saving || loadingPermissions}
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {saving ? "A guardar..." : "Guardar permissões"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/5 bg-[#161A1F] p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
          {icon}
        </div>
      </div>
      <p className="text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-white/5 bg-[#161A1F] p-5">
      <div className="mb-5 h-4 w-2/3 rounded bg-white/10" />
      <div className="h-8 w-1/3 rounded bg-white/10" />
    </div>
  );
}

function AdminTableSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-4 w-full rounded bg-white/10" />
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="grid grid-cols-4 gap-4 border-b border-white/5 pb-5"
        >
          <div className="h-5 rounded bg-white/10" />
          <div className="h-5 rounded bg-white/10" />
          <div className="h-5 rounded bg-white/10" />
          <div className="h-5 rounded bg-white/10" />
        </div>
      ))}
    </div>
  );
}
