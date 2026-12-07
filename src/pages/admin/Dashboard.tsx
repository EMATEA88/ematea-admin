
import { useEffect, useState, useCallback } from "react";
import { adminDashboardService } from "../../services/adminDashboard.service";
import {
  Users,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  ChartLineUp,
  Circle,
  Stack,
} from "@phosphor-icons/react";

type DashboardData = {
  totalUsers: number;
  totalBalance: number;
  totalRecharges: number;
  totalWithdrawals: number;
  totalInvested?: number;

  purchases?: {
    total: number;
    pending: number;
    completed: number;
    rejected: number;
    today: number;
    month: number;
  };

  services?: {
    services: number;
    providers: number;
    groups: number;
    plans: number;
  };

  companyWallet?: {
    address: string;
    bnb: string;
    usdt: string;
  };
};

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminDashboardService.getOverview();
      setData((res as any)?.data ?? res);
    } catch (error) {
      console.error("Dashboard error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="min-h-screen bg-[#0B0E11] text-white p-5 md:p-8 max-w-[1600px] mx-auto space-y-7">

      {/* CABEÇALHO */}
      <div className="flex items-center justify-between border-b border-white/5 pb-5">
        <h1 className="text-xl md:text-2xl font-bold">
          Dashboard
        </h1>

        <span className="flex items-center gap-2 text-xs text-emerald-400">
          <Circle size={8} weight="fill" className="animate-pulse" />
          Online
        </span>
      </div>

      {/* INDICADORES PRINCIPAIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        <KpiCard
          title="Total de utilizadores"
          value={data?.totalUsers || 0}
          icon={<Users size={22} />}
          color="blue"
        />

        <KpiCard
          title="Capital sob custódia"
          value={data?.totalBalance || 0}
          icon={<ChartLineUp size={22} />}
          money
          color="emerald"
        />

        <KpiCard
          title="Serviços em curso"
          value={data?.totalInvested || 0}
          icon={<Wallet size={22} />}
          money
          color="purple"
        />
      </div>

      {/* MOVIMENTOS FINANCEIROS */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-gray-300">
          Movimentos financeiros
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <StatBox
            label="Depósitos"
            value={data?.totalRecharges || 0}
            icon={<ArrowUpRight size={19} className="text-emerald-400" />}
            color="emerald"
          />

          <StatBox
            label="Levantamentos"
            value={data?.totalWithdrawals || 0}
            icon={<ArrowDownLeft size={19} className="text-red-400" />}
            color="red"
          />
        </div>
      </section>

      {/* COMPRAS */}
      {data?.purchases && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-gray-300">
            Compras
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <SimpleStat
              label="Total"
              value={data.purchases.total}
            />

            <SimpleStat
              label="Pendentes"
              value={data.purchases.pending}
              color="text-amber-400"
            />

            <SimpleStat
              label="Concluídas"
              value={data.purchases.completed}
              color="text-emerald-400"
            />

            <SimpleStat
              label="Hoje"
              value={data.purchases.today}
              color="text-blue-400"
            />
          </div>
        </section>
      )}

      {/* CARTEIRA DA EMPRESA */}
      {data?.companyWallet && (
        <section className="bg-[#161A1F] border border-white/5 rounded-2xl p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
              <Wallet size={21} />
            </div>

            <h2 className="font-semibold text-white">
              Carteira da empresa
            </h2>
          </div>

          <div className="bg-[#0B0E11] rounded-xl p-4 space-y-2">
            <span className="text-xs text-gray-500">
              Endereço da carteira
            </span>

            <p className="text-xs text-gray-300 font-mono break-all">
              {data.companyWallet.address}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <WalletValue
              label="Saldo disponível"
              value={data.companyWallet.bnb}
              color="text-amber-400"
            />

            <WalletValue
              label="Receita total"
              value={data.companyWallet.usdt}
              color="text-emerald-400"
            />
          </div>
        </section>
      )}

      {/* SERVIÇOS */}
      {data?.services && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <Stack size={19} className="text-purple-400" />
            <h2 className="text-sm font-semibold text-gray-300">
              Serviços e parceiros
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <SimpleStat
              label="Serviços"
              value={data.services.services}
            />

            <SimpleStat
              label="Planos"
              value={data.services.plans}
            />

            <SimpleStat
              label="Parceiros"
              value={data.services.providers}
            />

            <SimpleStat
              label="Grupos"
              value={data.services.groups}
            />
          </div>
        </section>
      )}
    </div>
  );
}

/* INDICADOR PRINCIPAL */

function KpiCard({
  title,
  value,
  icon,
  money = false,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  money?: boolean;
  color: "blue" | "emerald" | "purple";
}) {
  const colors = {
    blue: "bg-blue-500/10 text-blue-400",
    emerald: "bg-emerald-500/10 text-emerald-400",
    purple: "bg-purple-500/10 text-purple-400",
  };

  return (
    <div className="bg-[#161A1F] border border-white/5 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <span className="text-sm text-gray-400">{title}</span>

        <div className={`p-3 rounded-xl ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <h3 className="text-2xl md:text-3xl font-bold text-white">
        {money ? formatMoney(value) : value.toLocaleString("pt-AO")}
      </h3>
    </div>
  );
}

/* MOVIMENTOS FINANCEIROS */

function StatBox({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: "emerald" | "red";
}) {
  const border = {
    emerald: "border-emerald-500/15",
    red: "border-red-500/15",
  };

  return (
    <div className={`bg-[#161A1F] border ${border[color]} rounded-2xl p-5`}>
      <div className="flex items-center gap-3 mb-4">
        {icon}
        <span className="text-sm text-gray-400">{label}</span>
      </div>

      <p className="text-xl font-bold">
        {formatMoney(value)}
      </p>
    </div>
  );
}

/* INDICADORES SIMPLES */

function SimpleStat({
  label,
  value,
  color = "text-white",
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="bg-[#161A1F] border border-white/5 rounded-xl p-5">
      <p className="text-xs text-gray-500 mb-3">{label}</p>

      <p className={`text-2xl font-bold ${color}`}>
        {value.toLocaleString("pt-AO")}
      </p>
    </div>
  );
}

/* VALORES DA CARTEIRA */

function WalletValue({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-[#0B0E11] rounded-xl p-4">
      <p className="text-xs text-gray-500 mb-2">{label}</p>
      <p className={`text-lg font-bold break-words ${color}`}>
        {value}
      </p>
    </div>
  );
}

/* CARREGAMENTO */

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#0B0E11] p-5 md:p-8 space-y-7 animate-pulse">
      <div className="h-8 w-48 bg-white/5 rounded-lg" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-36 bg-[#161A1F] rounded-2xl"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="h-28 bg-[#161A1F] rounded-2xl"
          />
        ))}
      </div>
    </div>
  );
}

/* FORMATAÇÃO */

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
  }).format(value || 0);
}
