
import { Outlet, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import Sidebar from "../components/admin/Sidebar";
import Topbar from "../components/admin/Topbar";
import { Menu, X } from "lucide-react";
import {
  AdminPermissionsProvider,
  useAdminPermissions,
} from "../contexts/AdminPermissionsContext";

function AdminLayoutContent() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const {
    loading,
    error,
    reloadPermissions,
  } = useAdminPermissions();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0E11] text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-500 mx-auto mb-4" />
          <p className="text-sm text-neutral-400">
            A carregar permissões administrativas...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0E11] text-white px-4">
        <div className="max-w-md w-full text-center">
          <h2 className="text-lg font-semibold mb-2">
            Não foi possível carregar o painel
          </h2>

          <p className="text-sm text-neutral-400 mb-5">
            {error}
          </p>

          <button
            onClick={() => void reloadPermissions()}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-black font-semibold"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#0B0E11] text-white flex">
      {/* DESKTOP SIDEBAR */}
      <div className="hidden lg:flex lg:w-64 lg:min-h-screen border-r border-[#1E2329]">
        <Sidebar />
      </div>

      {/* MOBILE DRAWER */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
          />

          <div className="absolute left-0 top-0 h-full w-64 bg-[#0F1419] border-r border-[#1E2329] shadow-2xl flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-[#1E2329]">
              <span className="font-semibold">Menu</span>

              <button onClick={() => setOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <Sidebar />
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO PRINCIPAL */}
      <div className="flex flex-col flex-1 min-h-screen">
        <div className="h-16 flex items-center justify-between border-b border-[#1E2329] bg-[#0B0E11] px-4 lg:px-6 flex-shrink-0">
          <button
            className="lg:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu size={22} />
          </button>

          <Topbar />
        </div>

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 bg-[#0B0E11]">
          <div className="max-w-[1600px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <AdminPermissionsProvider>
      <AdminLayoutContent />
    </AdminPermissionsProvider>
  );
}
