import { api } from "./api";

type CalendarSelection =
  | {
      type: "AGENT";
      agentUserId?: number;
    }
  | {
      type: "SUB_AGENT";
      subAgentId?: number;
    }
  | {
      type: "CLIENT";
      clientUserId?: number;
    }
  | {
      type: "ALL";
    };

export const AdminCommissionService = {

  /* =====================================================
     DASHBOARD
  ===================================================== */

  async getDashboard() {
    const { data } = await api.get(
      "/admin/commissions/dashboard"
    );

    return data.data;
  },

  /* =====================================================
     CALENDÁRIO — RESUMO MENSAL
     TODOS | AGENTE | SUB-AGENTE | CLIENTE
  ===================================================== */

  async getCalendar(
    year: number,
    month: number,
    selection?: CalendarSelection | number
  ) {
    const params: Record<string, number> = {
      year,
      month,
    };

    // Compatibilidade com chamadas antigas:
    // getCalendar(year, month, subAgentId)
    if (typeof selection === "number") {
      params.subAgentId = selection;
    }

    if (selection && typeof selection === "object") {
      switch (selection.type) {
        case "AGENT":
          if (selection.agentUserId !== undefined) {
            params.agentUserId = selection.agentUserId;
          }
          break;

        case "SUB_AGENT":
          if (selection.subAgentId !== undefined) {
            params.subAgentId = selection.subAgentId;
          }
          break;

        case "CLIENT":
          if (selection.clientUserId !== undefined) {
            params.clientUserId = selection.clientUserId;
          }
          break;

        case "ALL":
          // Sem identificador: o backend devolve o total geral.
          break;
      }
    }

    const { data } = await api.get(
      "/admin/commissions/calendar",
      { params }
    );

    return data.data;
  },

  /* =====================================================
     CALENDÁRIO — VENDAS DIÁRIAS DO SUB-AGENTE
  ===================================================== */

  async getSubAgentDailySales(
    subAgentId: number,
    date: string
  ) {
    const { data } = await api.get(
      "/admin/commissions/calendar/daily",
      {
        params: {
          subAgentId,
          date,
        },
      }
    );

    return data.data;
  },

  /* =====================================================
     RELATÓRIO DE SUB-AGENTES
  ===================================================== */

  async getSubAgentsReport() {
    const { data } = await api.get(
      "/admin/commissions/sub-agents-report"
    );

    return data.data;
  },

  /* =====================================================
     RELATÓRIO DE AGENTES
  ===================================================== */

  async getAgentsReport() {
    const { data } = await api.get(
      "/admin/commissions/agents-report"
    );

    return data.data;
  },

  /* =====================================================
     RELATÓRIO DE CLIENTES
  ===================================================== */

  async getClients() {
    const response = await api.get(
      "/admin/commissions/clients"
    );

    const result = response.data;

    if (Array.isArray(result)) {
      return result;
    }

    return result?.data || [];
  },

  /* =====================================================
     TOP CLIENTES
  ===================================================== */

  async getTopClients(limit: number = 5) {
    try {
      const response = await api.get(
        `/admin/commissions/top-clients?limit=${limit}`
      );

      const result = response.data;

      return Array.isArray(result)
        ? result
        : result?.data || [];

    } catch (error) {
      console.error(
        "Erro ao buscar top clientes:",
        error
      );

      return [];
    }
  },

  /* =====================================================
     HISTÓRICO
  ===================================================== */

  async getHistory() {
    const { data } = await api.get(
      "/admin/commissions/history"
    );

    return data.data;
  },

  /* =====================================================
     TOP AGENTES
  ===================================================== */

  async getTopAgents() {
    const { data } = await api.get(
      "/admin/commissions/top-agents"
    );

    return data.data;
  },

  /* =====================================================
     TOP SUB-AGENTES
  ===================================================== */

  async getTopSubAgents() {
    const { data } = await api.get(
      "/admin/commissions/top-subagents"
    );

    return data.data;
  },

  /* =====================================================
     VENDAS DIÁRIAS DOS AGENTES
  ===================================================== */

  async getAgentDailySales(
    agentUserId: number,
    date: string
  ) {
    const response = await api.get(
      "/admin/commissions/calendar/agents/daily",
      {
        params: {
          agentUserId,
          date,
        },
      }
    );

    return response.data?.data ?? response.data;
  },

  /* =====================================================
     COMPRAS DIÁRIAS DOS CLIENTES
  ===================================================== */

  async getClientDailyPurchases(
    clientUserId: number,
    date: string
  ) {
    const response = await api.get(
      "/admin/commissions/calendar/clients/daily",
      {
        params: {
          clientUserId,
          date,
        },
      }
    );

    return response.data?.data ?? response.data;
  },

  /* =====================================================
     GRÁFICOS
  ===================================================== */

  async getCharts(startDate?: string, endDate?: string) {
  const { data } = await api.get(
    "/admin/commissions/charts",
    {
      params: {
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {})
      }
    }
  );

  return data.data;
},

  /* =====================================================
     VISIBILIDADE DOS SUB-AGENTES
  ===================================================== */

  async hideSubAgent(subAgentId: number) {
    const { data } = await api.patch(
      `/admin/commissions/sub-agents/${subAgentId}/hide`
    );

    return data;
  },

  async showSubAgent(subAgentId: number) {
    const { data } = await api.patch(
      `/admin/commissions/sub-agents/${subAgentId}/show`
    );

    return data;
  },

};
