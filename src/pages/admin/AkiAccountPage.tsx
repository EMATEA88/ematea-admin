import { useEffect, useState, useCallback } from 'react';
import { adminAkiService } from '../../services/adminAki.service';
import AkiOverviewPage from './AkiOverviewPage';
import AkiBusinessPage from './AkiBusinessPage';
import AkiLogsPage from './AkiLogsPage';
import AkiAuditPage from './AkiAuditPage';
import { Cpu, FileText } from '@phosphor-icons/react';

type Tab =
  | 'overview'
  | 'business'
  | 'logs'
  | 'audit'
  | 'reports';

export default function AkiParentDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminAkiService.getDashboard();
      setDashboardData(res.data);
    } catch (error) {
      console.error('Erro ao atualizar dados globais da AKI:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'reports') return;
    void fetchDashboardData();
  }, [activeTab, fetchDashboardData]);

  const tabClass = (tab: Tab) =>
    `px-4 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap ${
      activeTab === tab
        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
        : 'text-gray-400 border border-transparent hover:text-white hover:bg-white/5'
    }`;

  return (
    <div className="min-h-screen bg-[#0B0E11] text-white font-sans">
      <div className="max-w-[1600px] mx-auto p-5 md:p-8 space-y-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/5 pb-6">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">
            FINANÇA EMATEA
          </h1>

          <nav
            aria-label="Secções AKI"
            className="flex items-center gap-2 bg-[#161A1F] p-1.5 rounded-xl border border-white/5 flex-wrap"
          >
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              aria-current={activeTab === 'overview' ? 'page' : undefined}
              className={tabClass('overview')}
            >
              Visão geral
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('business')}
              aria-current={activeTab === 'business' ? 'page' : undefined}
              className={tabClass('business')}
            >
              Financeiro
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              aria-current={activeTab === 'logs' ? 'page' : undefined}
              className={tabClass('logs')}
            >
              Histórico
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              aria-current={activeTab === 'audit' ? 'page' : undefined}
              className={tabClass('audit')}
            >
              Auditoria
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              aria-current={activeTab === 'reports' ? 'page' : undefined}
              className={tabClass('reports')}
            >
              <span className="inline-flex items-center gap-2">
                <FileText size={15} />
                Relatórios 5Linhas
              </span>
            </button>
          </nav>
        </div>

        {activeTab === 'reports' ? (
          <AkiBusinessPage data={dashboardData} />
        ) : loading && !dashboardData ? (
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#161A1F] border border-white/5 rounded-2xl p-8 h-40" />
              <div className="bg-[#161A1F] border border-white/5 rounded-2xl p-8 h-40" />
              <div className="bg-[#161A1F] border border-white/5 rounded-2xl p-8 h-40" />
            </div>

            <div className="bg-[#161A1F] border border-white/5 rounded-2xl p-12 h-72 flex items-center justify-center">
              <div className="flex items-center gap-3 text-gray-500">
                <Cpu className="animate-spin text-blue-400" size={24} />
                <span className="text-xs font-medium">
                  A carregar...
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="transition-all duration-200">
            {activeTab === 'overview' && (
              <AkiOverviewPage
                data={dashboardData}
                onRefresh={fetchDashboardData}
              />
            )}

            {activeTab === 'business' && (
              <AkiBusinessPage data={dashboardData} />
            )}

            {activeTab === 'logs' && <AkiLogsPage />}

            {activeTab === 'audit' && (
              <AkiAuditPage data={dashboardData} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
