
import { useCallback, useEffect, useState } from "react";
import { adminDashboardService } from "../../services/adminDashboard.service";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Coins,
  Receipt,
  ArrowsClockwise,
  TrendUp,
  TrendDown,
  Users,
  Lock,
  Clock,
  PiggyBank,
} from "@phosphor-icons/react";

type WalletData = {
  totalUsers?: number;
  totalBalance?: number;
  totalRecharges?: number;
  totalWithdrawals?: number;
  totalInvested?: number;
  totalFrozenBalance?: number;
  pendingWithdrawals?: number;
  netFlow?: number;
  companyWallet?: {
    address?: string;
    bnb?: string | number;
    usdt?: string | number;
  };
};

export default function EmateaWalletPage() {
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWalletData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await adminDashboardService.getOverview();
      setData((res as any)?.data ?? res);
    } catch (err) {
      console.error("Erro ao carregar dados financeiros:", err);
      setError("Não foi possível carregar os dados.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWalletData();
  }, [loadWalletData]);

  const formatMoney = (value?: number | string) => {
    if (value === undefined || value === null || value === "") return "—";

    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) return String(value);

    return `${new Intl.NumberFormat("pt-AO", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericValue)} Kz`;
  };

  const formatWalletValue = (value?: number | string) => {
    if (value === undefined || value === null || value === "") return "—";
    return String(value);
  };

  const money = (value?: number) =>
    loading ? "..." : formatMoney(value);

  return (
    <div className="w-full min-h-screen bg-[#0B0E11] text-white p-5 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8">
        <h1 className="text-xl md:text-2xl font-bold">
          Wallet EMATEA
        </h1>

        <button
          type="button"
          onClick={() => void loadWalletData()}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161A1F] border border-white/5 text-sm font-medium hover:bg-[#20262D] transition disabled:opacity-50"
        >
          <ArrowsClockwise
            size={18}
            className={`text-emerald-400 ${loading ? "animate-spin" : ""}`}
          />
          Atualizar
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-400">
          {error}
          <button
            type="button"
            onClick={() => void loadWalletData()}
            className="ml-3 underline"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* CARTEIRAS E SALDOS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
        <FinancialCard
          title="Carteira BNB"
          value={loading ? "..." : formatWalletValue(data?.companyWallet?.bnb)}
          icon={<Wallet size={22} />}
          color="text-amber-400"
          background="bg-amber-500/10"
        />

        <FinancialCard
          title="Carteira USDT"
          value={loading ? "..." : formatWalletValue(data?.companyWallet?.usdt)}
          icon={<TrendUp size={22} />}
          color="text-emerald-400"
          background="bg-emerald-500/10"
        />

        <FinancialCard
          title="Saldo dos utilizadores"
          value={money(data?.totalBalance)}
          icon={<Users size={22} />}
          color="text-blue-400"
          background="bg-blue-500/10"
        />
      </div>

      {/* MOVIMENTOS FINANCEIROS */}
      <section className="bg-[#161A1F] border border-white/5 rounded-2xl p-5 md:p-6 mb-6">
        <SectionTitle
          icon={<Coins size={22} />}
          title="Movimentos financeiros"
          color="text-blue-400"
          background="bg-blue-500/10"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MovementCard
            title="Depósitos"
            value={money(data?.totalRecharges)}
            icon={<ArrowUpRight size={19} />}
            color="text-emerald-400"
          />

          <MovementCard
            title="Levantamentos"
            value={money(data?.totalWithdrawals)}
            icon={<ArrowDownLeft size={19} />}
            color="text-rose-400"
          />
        </div>
      </section>

      {/* INDICADORES DA PLATAFORMA */}
      <section className="bg-[#161A1F] border border-white/5 rounded-2xl p-5 md:p-6 mb-6">
        <SectionTitle
          icon={<Receipt size={22} />}
          title="Indicadores da plataforma"
          color="text-indigo-400"
          background="bg-indigo-500/10"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <SmallCard
            title="Total de utilizadores"
            value={loading ? "..." : String(data?.totalUsers ?? "—")}
            icon={<Users size={19} />}
          />

          <SmallCard
            title="Total investido"
            value={money(data?.totalInvested)}
            icon={<PiggyBank size={19} />}
          />

          <SmallCard
            title="Saldo congelado"
            value={money(data?.totalFrozenBalance)}
            icon={<Lock size={19} />}
          />

          <SmallCard
            title="Levantamentos pendentes"
            value={money(data?.pendingWithdrawals)}
            icon={<Clock size={19} />}
          />

          <SmallCard
            title="Fluxo líquido"
            value={money(data?.netFlow)}
            icon={<TrendDown size={19} />}
            valueColor={
              (data?.netFlow ?? 0) < 0
                ? "text-rose-400"
                : "text-emerald-400"
            }
          />
        </div>
      </section>

      {/* CARTEIRA DE CUSTÓDIA */}
      <section className="bg-[#161A1F] border border-white/5 rounded-2xl p-5 md:p-6">
        <SectionTitle
          icon={<Receipt size={22} />}
          title="Endereço de custódia"
          color="text-indigo-400"
          background="bg-indigo-500/10"
        />

        <div className="bg-[#0B0E11] border border-white/5 rounded-xl p-4">
          <p className="text-xs text-gray-500 mb-2">
            Wallet ID: 1
          </p>

          <p className="text-sm text-gray-300 font-mono break-all">
            {loading
              ? "A carregar..."
              : data?.companyWallet?.address || "Não disponível"}
          </p>
        </div>
      </section>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
  color,
  background,
}: {
  icon: React.ReactNode;
  title: string;
  color: string;
  background: string;
}) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className={`p-2.5 rounded-xl ${background} ${color}`}>
        {icon}
      </div>
      <h2 className="font-semibold text-base">{title}</h2>
    </div>
  );
}

function FinancialCard({
  title,
  value,
  icon,
  color,
  background,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  background: string;
}) {
  return (
    <div className="bg-[#161A1F] border border-white/5 rounded-2xl p-5 md:p-6">
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-gray-400">{title}</p>
        <div className={`p-3 rounded-xl ${background} ${color}`}>
          {icon}
        </div>
      </div>

      <p className={`text-2xl font-bold break-words ${color}`}>
        {value}
      </p>
    </div>
  );
}

function MovementCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="bg-[#0B0E11] border border-white/5 rounded-xl p-5">
      <div className={`flex items-center gap-2 mb-4 ${color}`}>
        {icon}
        <span className="text-sm font-medium text-gray-300">
          {title}
        </span>
      </div>

      <p className="text-xl font-bold text-white">{value}</p>
    </div>
  );
}

function SmallCard({
  title,
  value,
  icon,
  valueColor = "text-white",
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  valueColor?: string;
}) {
  return (
    <div className="bg-[#0B0E11] border border-white/5 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4 text-gray-400">
        {icon}
        <span className="text-sm">{title}</span>
      </div>

      <p className={`text-xl font-bold break-words ${valueColor}`}>
        {value}
      </p>
    </div>
  );
}
