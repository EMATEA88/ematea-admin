import { useCallback, useEffect, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Line, LineChart,
} from "recharts";
import {
  RefreshCw, TrendingUp, Wallet, ShoppingBag,
} from "lucide-react";
import toast from "react-hot-toast";
import { AdminCommissionService } from "../../services/admin-commission.service";

type Row = {
  name?: string;
  providerName?: string;
  planName?: string;
  serviceName?: string;
  requests?: number;
  amount?: number;
  profit?: number;
  date?: string;
  sales?: number;
};

type Report = {
  summary?: {
    totalRequests?: number;
    totalSales?: number;
    totalProfit?: number;
  };
  sales?: {
    totalRequests?: number;
    totalSales?: number;
    totalProfit?: number;
  };
  providers?: Row[];
  products?: Row[];
  daily?: Row[];
};

const money = (value: unknown) =>
  `${Number(value ?? 0).toLocaleString("pt-PT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Kz`;

const number = (value: unknown) =>
  Number(value ?? 0).toLocaleString("pt-PT");

function localDate(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

const panel =
  "rounded-xl border border-[#25292F] bg-[#111418]";

function Metric({
  title,
  value,
  icon: Icon,
  accent,
}: {
  title: string;
  value: string;
  icon: typeof Wallet;
  accent: string;
}) {
  return (
    <div className={`${panel} p-5`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#9299A3]">{title}</span>
        <div className={`rounded-lg bg-[#1C2228] p-2 ${accent}`}>
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-5 break-words text-2xl font-bold tracking-tight text-[#F3F4F6]">
        {value}
      </p>
    </div>
  );
}

function DataTable({
  title,
  rows,
  type,
}: {
  title: string;
  rows: Row[];
  type: "provider" | "product";
}) {
  const sorted = [...rows].sort(
    (a, b) => Number(b.amount ?? 0) - Number(a.amount ?? 0),
  );

  return (
    <section className={`${panel} min-w-0 overflow-hidden`}>
      <div className="border-b border-[#25292F] px-5 py-4">
        <h2 className="text-sm font-semibold text-[#F3F4F6]">{title}</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-[#171B20] text-[11px] uppercase tracking-wider text-[#858D98]">
            <tr>
              <th className="px-5 py-3 font-semibold">#</th>
              <th className="px-5 py-3 font-semibold">
                {type === "provider" ? "Operadora" : "Produto"}
              </th>
              <th className="px-5 py-3 text-right font-semibold">Operações</th>
              <th className="px-5 py-3 text-right font-semibold">Faturação</th>
              <th className="px-5 py-3 text-right font-semibold">Lucro</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#22272D]">
            {sorted.map((item, index) => (
              <tr
                key={`${item.name ?? item.providerName ?? item.planName ?? index}-${index}`}
                className="transition-colors hover:bg-white/[0.025]"
              >
                <td className="px-5 py-4 text-[#737C87]">{index + 1}</td>
                <td className="max-w-[230px] px-5 py-4 font-medium text-[#E5E7EB]">
                  {item.name ??
                    item.providerName ??
                    item.planName ??
                    item.serviceName ??
                    "Não identificado"}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-[#C2C8D0]">
                  {number(item.requests)}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-emerald-400">
                  {money(item.amount)}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-[#C2C8D0]">
                  {money(item.profit)}
                </td>
              </tr>
            ))}

            {sorted.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-[#737C87]">
                  Sem dados para este período.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function DetailedSalesReport() {
  const today = localDate(new Date());
  const initialDate = new Date();
  initialDate.setDate(initialDate.getDate() - 29);

  const [startDate, setStartDate] = useState(localDate(initialDate));
  const [endDate, setEndDate] = useState(today);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);

  const loadReport = useCallback(async () => {
    if (!startDate || !endDate || startDate > endDate) {
      toast.error("Intervalo de datas inválido.");
      return;
    }

    setLoading(true);
    try {
      const result = await AdminCommissionService.getCharts(startDate, endDate);
      setReport(result as Report);
    } catch (error) {
      console.error("Erro ao carregar relatório detalhado:", error);
      toast.error("Não foi possível carregar o relatório.");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const summary = report?.summary ?? report?.sales ?? {};
  const providers = report?.providers ?? [];
  const products = report?.products ?? [];

  const daily = (report?.daily ?? []).map((item) => ({
    ...item,
    label: item.date
      ? new Date(`${item.date}T12:00:00`).toLocaleDateString("pt-PT", {
          day: "2-digit",
          month: "2-digit",
        })
      : "—",
    sales: Number(item.sales ?? item.amount ?? 0),
  }));

  const providerChart = providers
    .map((item) => ({
      ...item,
      label: item.name ?? item.providerName ?? "Não identificado",
      amount: Number(item.amount ?? 0),
    }))
    .sort((a, b) => b.amount - a.amount);

  const axisFormat = (value: number) =>
    `${(value / 1000).toLocaleString("pt-PT")} mil`;

  const tooltipStyle = {
    background: "#171B20",
    border: "1px solid #30363D",
    borderRadius: 8,
    color: "#F3F4F6",
  };

  return (
    <main className="min-h-full space-y-5 bg-[#090B0E] p-4 text-[#F3F4F6] sm:p-6">

      {/* CABEÇALHO E FILTROS */}
      <header className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Relatório de vendas
          </h1>
          <p className="mt-1 text-sm text-[#858D98]">
            Desempenho comercial
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="sales-start" className="mb-1.5 block text-[11px] font-medium text-[#858D98]">
              De
            </label>
            <input
              id="sales-start"
              type="date"
              value={startDate}
              max={endDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="rounded-lg border border-[#30363D] bg-[#14181D] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="sales-end" className="mb-1.5 block text-[11px] font-medium text-[#858D98]">
              Até
            </label>
            <input
              id="sales-end"
              type="date"
              value={endDate}
              min={startDate}
              max={today}
              onChange={(event) => setEndDate(event.target.value)}
              className="rounded-lg border border-[#30363D] bg-[#14181D] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadReport()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Actualizar
          </button>
        </div>
      </header>

      {/* INDICADORES */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Metric
          title="Faturação bruta"
          value={money(summary.totalSales)}
          icon={Wallet}
          accent="text-emerald-400"
        />
        <Metric
          title="Lucro total"
          value={money(summary.totalProfit)}
          icon={TrendingUp}
          accent="text-emerald-400"
        />
        <Metric
          title="Operações concluídas"
          value={number(summary.totalRequests)}
          icon={ShoppingBag}
          accent="text-[#A8B0BA]"
        />
      </section>

      {loading && !report ? (
        <div className={`${panel} py-16 text-center text-sm text-[#858D98]`}>
          A carregar relatório...
        </div>
      ) : (
        <>
          {/* EVOLUÇÃO DIÁRIA */}
          <section className={`${panel} p-5`}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#E5E7EB]">
                Evolução diária
              </h2>
              <span className="text-xs text-[#858D98]">Faturação · Kz</span>
            </div>

            <div className="h-[280px] w-full">
              {daily.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={daily}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#292E35" />
                    <XAxis
                      dataKey="label"
                      stroke="#737C87"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#737C87"
                      tick={{ fontSize: 11 }}
                      tickFormatter={axisFormat}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [money(value), "Faturação"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="sales"
                      name="Faturação"
                      stroke="#19C784"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5, fill: "#19C784" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#737C87]">
                  Sem vendas neste período.
                </div>
              )}
            </div>
          </section>

          {/* COMPARAÇÃO DE OPERADORAS */}
          <section className={`${panel} p-5`}>
            <h2 className="mb-5 text-sm font-semibold text-[#E5E7EB]">
              Faturação por operadora
            </h2>

            <div className="h-[320px] w-full">
              {providerChart.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={providerChart}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 15, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#292E35" horizontal={false} />
                    <XAxis
                      type="number"
                      stroke="#737C87"
                      tick={{ fontSize: 11 }}
                      tickFormatter={axisFormat}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={110}
                      stroke="#A1A8B1"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [money(value), "Faturação"]}
                    />
                    <Bar
                      dataKey="amount"
                      name="Faturação"
                      fill="#19C784"
                      radius={[0, 5, 5, 0]}
                      barSize={17}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#737C87]">
                  Sem dados de operadoras.
                </div>
              )}
            </div>
          </section>

          {/* RANKINGS */}
          <section className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
            <DataTable
              title="Ranking de operadoras"
              rows={providers}
              type="provider"
            />
            <DataTable
              title="Produtos mais vendidos"
              rows={products}
              type="product"
            />
          </section>
        </>
      )}
    </main>
  );
}
