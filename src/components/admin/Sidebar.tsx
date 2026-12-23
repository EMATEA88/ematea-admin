
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Repeat,
  Bell,
  FileText,
  FileBarChart,
  Server,
  Wallet,
  CalendarDays,
  LogOut,
  ClipboardList,
  Landmark,
  Handshake,
  Settings2,
  Package,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { useAdminPermissions } from "../../contexts/AdminPermissionsContext";

const sectionTitle =
  "px-4 pt-7 pb-3 text-[10px] uppercase text-gray-400 font-extrabold tracking-[0.16em]";

const linkBase =
  "flex items-center gap-3 px-4 py-3 text-[13px] font-medium rounded-xl transition-all duration-200 group relative";

export default function Sidebar() {
  const navigate = useNavigate();

  const {
  fullName,
  email,
  isSuperAdmin,
  hasPermission,
  loading,
} = useAdminPermissions();

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  }

  // O Admin Geral tem acesso total.
  // Os restantes administradores precisam da permissão view.
  function canView(module: string): boolean {
    return isSuperAdmin || hasPermission(`${module}.view`);
  }

  // Não mostrar menus enquanto as permissões estão a carregar.
  const permissionsReady = !loading;

  const showDashboard = permissionsReady && canView("dashboard");
  const showUsers = permissionsReady && canView("users");
  const showFinances = permissionsReady && canView("finance");
  const showCommissions = permissionsReady && canView("commissions");
  const showCalendar = permissionsReady && canView("commissions");
  const showSupportSettings =
    permissionsReady && canView("support-settings");
  const showPartners = permissionsReady && canView("partners");
  const showAKI = permissionsReady && canView("aki");
  const showRedotPay = permissionsReady && canView("redotpay");
  const showLogs = permissionsReady && canView("logs");
  const showNotifications =
    permissionsReady && canView("notifications");
  const showAdminChat =
  permissionsReady && canView("admin-chat");

  // Estes módulos precisam de confirmação do catálogo/backend.
  const show5Linhas = permissionsReady && canView("sales-settings");
  const showOperations = permissionsReady && canView("service-requests");

  const showSettings = permissionsReady && canView("sales-settings");

  const hasManagementItems =
    showUsers || showFinances || showCommissions || showCalendar;

  const hasConfigurationItems =
    showSettings || showSupportSettings;

  const hasIntegrationItems =
    showPartners || show5Linhas || showAKI || showRedotPay;

  const hasSystemItems =
    showLogs || showNotifications || showOperations;

  return (
    <aside className="w-64 h-screen bg-[#0B0E11] border-r border-[#1E2329] flex flex-col flex-shrink-0 select-none">

      
    
{/* IDENTIDADE EMATEA E ADMINISTRADOR */}
<div className="flex flex-col px-5 pt-5 pb-4 border-b border-[#1E2329] flex-shrink-0">

  {/* MARCA EMATEA */}
  <div className="flex items-center pb-5">
    <div className="flex flex-col">
      <span className="font-black text-white tracking-[0.15em] text-sm">
        EMATEA
      </span>

      <span className="text-[9px] text-gray-500 uppercase font-bold tracking-[0.16em]">
        Admin Control
      </span>
    </div>
  </div>

  {/* ADMINISTRADOR AUTENTICADO */}
  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#121820] border border-[#222B35]">

    {/* LOGOTIPO NO CÍRCULO */}
    <div className="w-11 h-11 min-w-11 rounded-full overflow-hidden border-2 border-emerald-500/30 bg-[#101820] shadow-lg shadow-emerald-500/10">
      <img
        src="/logo-ematea.png"
        alt="EMATEA"
        className="w-full h-full object-cover scale-[1.15]"
      />
    </div>

    {/* DADOS DO ADMINISTRADOR */}
    <div className="min-w-0 flex-1">
      <p className="text-white text-xs font-semibold truncate">
        {loading
          ? "A identificar..."
          : fullName || "Administrador"}
      </p>

      <p className="text-[10px] text-gray-500 truncate mt-0.5">
        {email || "Conta administrativa"}
      </p>

      <span
        className={`inline-block mt-1 text-[9px] font-bold tracking-wider ${
          isSuperAdmin
            ? "text-amber-400"
            : "text-emerald-400"
        }`}
      >
        {isSuperAdmin ? "ADMIN GERAL" : "ADMINISTRADOR"}
      </span>
    </div>
  </div>
</div>


      {/* NAVEGAÇÃO */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <nav
          className="h-full overflow-y-auto py-2 px-3 space-y-1
          [&::-webkit-scrollbar]:w-1.5
          [&::-webkit-scrollbar-track]:bg-[#0B0E11]
          [&::-webkit-scrollbar-thumb]:bg-[#2B3139]
          [&::-webkit-scrollbar-thumb]:rounded-full
          hover:[&::-webkit-scrollbar-thumb]:bg-[#3A4149]"
        >
          {/* PAINEL */}
          {showDashboard && (
            <>
              <div className={sectionTitle}>Painel</div>

              <SidebarLink
                to="/admin"
                icon={<LayoutDashboard size={18} />}
              >
                Dashboard
              </SidebarLink>
            </>
          )}

          {/* GESTÃO */}
          {hasManagementItems && (
            <>
              <div className={sectionTitle}>Gestão</div>

              {showUsers && (
                <SidebarLink
                  to="/admin/users"
                  icon={<Users size={18} />}
                >
                  Utilizadores
                </SidebarLink>
              )}

              {showFinances && (
                <SidebarLink
                  to="/admin/reports/detailed-sales"
                  icon={<FileBarChart size={18} />}
                >
                  Estatísticas
                </SidebarLink>
              )}

              {showFinances && (
                <SidebarLink
                  to="/admin/finances"
                  icon={<Landmark size={18} />}
                >
                  Finanças
                </SidebarLink>
              )}

              {showCommissions && (
                <SidebarLink
                  to="/admin/commissions"
                  icon={<Repeat size={18} />}
                >
                  Comissões Gerais
                </SidebarLink>
              )}

              {showCalendar && (
                <SidebarLink
                  to="/admin/commissions/calendar"
                  icon={<CalendarDays size={18} />}
                >
                  Calendário Geral
                </SidebarLink>
              )}
            </>
          )}

          {/* CONFIGURAÇÕES */}
          {hasConfigurationItems && (
            <>
              <div className={sectionTitle}>Configurações</div>

              {showSettings && (
                <SidebarLink
                  to="/admin/settings"
                  icon={<Settings2 size={18} />}
                >
                  Definições
                </SidebarLink>
              )}

              {showSupportSettings && (
                <SidebarLink
                  to="/admin/support-settings"
                  icon={<MessageCircle size={18} />}
                >
                  Configurações de suporte
                </SidebarLink>
              )}
            </>
          )}

          {/* ADMINISTRADORES */}
          {permissionsReady && isSuperAdmin && (
            <>
              <div className={sectionTitle}>Segurança</div>

              <NavLink
                to="/admin/administrators"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                    isActive
                      ? "bg-amber-500/10 text-amber-400"
                      : "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                  }`
                }
              >
                <ShieldCheck size={18} />
                <span>Administradores</span>
              </NavLink>
            </>
          )}

          {/* INTEGRAÇÕES */}
          {hasIntegrationItems && (
            <>
              <div className={sectionTitle}>Integrações</div>

              {showPartners && (
                <SidebarLink
                  to="/admin/partners"
                  icon={<Handshake size={18} />}
                >
                  Parceiros
                </SidebarLink>
              )}

              {show5Linhas && (
                <SidebarLink
                  to="/admin/5linhas"
                  icon={<Server size={18} />}
                >
                  5 Linhas
                </SidebarLink>
              )}

              {showAKI && (
                <SidebarLink
                  to="/admin/aki/products"
                  icon={<Package size={18} />}
                >
                  Produtos AKI
                </SidebarLink>
              )}

              {showRedotPay && (
                <SidebarLink
                  to="/admin/redotpay"
                  icon={<Wallet size={18} />}
                >
                  RedotPay
                </SidebarLink>
              )}
            </>
          )}

          {/* SISTEMA */}
          {hasSystemItems && (
            <>
              <div className={sectionTitle}>Sistema</div>

              {showLogs && (
                <SidebarLink
                  to="/admin/logs"
                  icon={<FileText size={18} />}
                >
                  Logs
                </SidebarLink>
              )}

              {showNotifications && (
                <SidebarLink
                  to="/admin/notifications"
                  icon={<Bell size={18} />}
                >
                  Notificações
                </SidebarLink>
              )}

              {showOperations && (
                <SidebarLink
                  to="/admin/operations"
                  icon={<ClipboardList size={18} />}
                >
                  Operações Administrativas
                </SidebarLink>
              )}

              {/* Acesso discreto ao chat; a rota continua protegida por permissão. */}
              {showAdminChat && (
                <NavLink
                  to="/admin/chat"
                  aria-label="Abrir chat administrativo"
                  className="block h-2 w-full opacity-0 focus-visible:opacity-100 focus-visible:h-8 focus-visible:rounded-md focus-visible:outline focus-visible:outline-1 focus-visible:outline-emerald-500"
                />
              )}
            </>
          )}

          <div className="h-5" />
        </nav>
      </div>

      {/* TERMINAR SESSÃO */}
      <div className="flex-shrink-0 border-t border-[#1E2329] p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors w-full text-sm font-semibold"
        >
          <LogOut size={18} />
          <span>Terminar sessão</span>
        </button>
      </div>
    </aside>
  );
}

function SidebarLink({
  to,
  icon,
  children,
}: {
  to: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={to === "/admin"}
      className={({ isActive }) =>
        `${linkBase} ${
          isActive
            ? "bg-emerald-500/10 text-white font-bold border border-emerald-500/20 shadow-inner"
            : "text-gray-400 hover:text-white hover:bg-[#151A20]"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-500 rounded-r-full" />
          )}

          <span
            className={`${
              isActive
                ? "text-emerald-400"
                : "text-gray-500 group-hover:text-gray-200"
            } transition-colors`}
          >
            {icon}
          </span>

          <span className="truncate">{children}</span>
        </>
      )}
    </NavLink>
  );
}
