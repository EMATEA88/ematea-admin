
import { useCallback, useEffect, useState } from "react";
import {
  MessageCircle,
  Users,
  Save,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Pencil,
  X,
  Phone,
  CalendarClock,
} from "lucide-react";

import {
  adminSupportSettingsService,
  type SupportSettings,
} from "../../services/adminSupportSettings.service";

type Feedback = {
  type: "success" | "error";
  message: string;
};

const EMPTY_SETTINGS: SupportSettings = {
  whatsappNumber: "",
  whatsappGroupUrl: "",
  updatedAt: "",
};

export default function SupportSettingsPage() {
  const [settings, setSettings] = useState<SupportSettings>(EMPTY_SETTINGS);
  const [originalSettings, setOriginalSettings] =
    useState<SupportSettings>(EMPTY_SETTINGS);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setFeedback(null);

      const response = await adminSupportSettingsService.getSettings();

      if (!response.success || !response.settings) {
        throw new Error("Não foi possível carregar as configurações.");
      }

      setSettings(response.settings);
      setOriginalSettings(response.settings);
      setEditing(false);
    } catch (error: any) {
      console.error("SUPPORT_SETTINGS_LOAD_ERROR:", error);

      setFeedback({
        type: "error",
        message:
          error.response?.data?.message ||
          "Erro ao carregar as configurações de suporte.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  function handleChange(
    field: "whatsappNumber" | "whatsappGroupUrl",
    value: string
  ) {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));
    setFeedback(null);
  }

  function handleEdit() {
    setSettings(originalSettings);
    setFeedback(null);
    setEditing(true);
  }

  function handleCancel() {
    setSettings(originalSettings);
    setFeedback(null);
    setEditing(false);
  }

  function validateSettings() {
    const number = settings.whatsappNumber.trim();
    const groupUrl = settings.whatsappGroupUrl.trim();

    if (!/^\d{8,15}$/.test(number)) {
      return "O número deve conter entre 8 e 15 dígitos, incluindo o indicativo internacional.";
    }

    try {
      const parsedUrl = new URL(groupUrl);

      if (
        parsedUrl.protocol !== "https:" ||
        parsedUrl.hostname !== "chat.whatsapp.com"
      ) {
        return "Introduza um convite válido do grupo WhatsApp.";
      }
    } catch {
      return "O endereço do grupo WhatsApp não é válido.";
    }

    return null;
  }

  async function handleSave() {
    const validationError = validateSettings();

    if (validationError) {
      setFeedback({ type: "error", message: validationError });
      return;
    }

    try {
      setSaving(true);
      setFeedback(null);

      const response =
        await adminSupportSettingsService.updateSettings({
          whatsappNumber: settings.whatsappNumber.trim(),
          whatsappGroupUrl: settings.whatsappGroupUrl.trim(),
        });

      if (!response.success || !response.settings) {
        throw new Error("Não foi possível guardar as configurações.");
      }

      setSettings(response.settings);
      setOriginalSettings(response.settings);
      setEditing(false);

      setFeedback({
        type: "success",
        message: "Configurações atualizadas com sucesso.",
      });
    } catch (error: any) {
      console.error("SUPPORT_SETTINGS_UPDATE_ERROR:", error);

      setFeedback({
        type: "error",
        message:
          error.response?.data?.message ||
          error.response?.data?.error ||
          error.message ||
          "Erro ao guardar as configurações.",
      });
    } finally {
      setSaving(false);
    }
  }

  const whatsappNumber = settings.whatsappNumber.trim();
  const groupUrl = settings.whatsappGroupUrl.trim();

  const whatsappPreview = whatsappNumber
    ? `https://wa.me/${whatsappNumber}`
    : "";

  const formattedDate = settings.updatedAt
    ? new Date(settings.updatedAt).toLocaleString("pt-PT")
    : "Sem informação";

  return (
    <div className="w-full min-h-screen bg-[#0B0E11] text-white p-5 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* CABEÇALHO */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-5">
          <div>
            <h1 className="text-xl md:text-2xl font-bold">
              Configurações de suporte
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Contactos oficiais da EMATEA
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!editing ? (
              <>
                <button
                  type="button"
                  onClick={() => void fetchSettings()}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161A1F] border border-white/10 text-sm hover:bg-[#20262D] disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={loading ? "animate-spin" : ""}
                  />
                  Atualizar
                </button>

                <button
                  type="button"
                  onClick={handleEdit}
                  disabled={loading || !settings.updatedAt}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-sm font-semibold hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Pencil size={16} />
                  Editar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-sm hover:bg-white/5 disabled:opacity-50"
              >
                <X size={16} />
                Cancelar
              </button>
            )}
          </div>
        </header>

        {/* FEEDBACK */}
        {feedback && (
          <div
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            {feedback.message}
          </div>
        )}

        {/* CARREGAMENTO */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <RefreshCw size={19} className="animate-spin mr-3" />
            A carregar...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              {/* WHATSAPP */}
              <section className="rounded-2xl border border-white/5 bg-[#161A1F] overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <MessageCircle size={21} />
                  </div>
                  <div>
                    <h2 className="font-semibold text-white">
                      Atendimento WhatsApp
                    </h2>
                    <p className="text-xs text-gray-500">
                      Contacto oficial
                    </p>
                  </div>
                </div>

                <div className="p-5">
                  {editing ? (
                    <div className="space-y-3">
                      <label
                        htmlFor="whatsappNumber"
                        className="text-xs font-medium text-gray-400"
                      >
                        Número internacional
                      </label>

                      <input
                        id="whatsappNumber"
                        type="tel"
                        inputMode="numeric"
                        value={settings.whatsappNumber}
                        onChange={(event) =>
                          handleChange("whatsappNumber", event.target.value)
                        }
                        placeholder="244928270636"
                        maxLength={15}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0E11] px-4 py-3 text-sm outline-none focus:border-emerald-500"
                      />

                      <p className="text-xs text-gray-500">
                        Apenas dígitos, incluindo o indicativo do país.
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Phone size={18} className="text-emerald-400 shrink-0" />
                        <span className="font-semibold text-white break-all">
                          {settings.whatsappNumber || "Não configurado"}
                        </span>
                      </div>

                      {whatsappPreview && (
                        <a
                          href={whatsappPreview}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Abrir conversa"
                          className="p-2 rounded-lg text-emerald-400 hover:bg-emerald-500/10"
                        >
                          <ExternalLink size={17} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* COMUNIDADE */}
              <section className="rounded-2xl border border-white/5 bg-[#161A1F] overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5">
                  <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400">
                    <Users size={21} />
                  </div>
                  <div>
                    <h2 className="font-semibold text-white">
                      Comunidade EMATEA
                    </h2>
                    <p className="text-xs text-gray-500">
                      Grupo oficial
                    </p>
                  </div>
                </div>

                <div className="p-5">
                  {editing ? (
                    <div className="space-y-3">
                      <label
                        htmlFor="whatsappGroupUrl"
                        className="text-xs font-medium text-gray-400"
                      >
                        Link de convite
                      </label>

                      <input
                        id="whatsappGroupUrl"
                        type="url"
                        value={settings.whatsappGroupUrl}
                        onChange={(event) =>
                          handleChange("whatsappGroupUrl", event.target.value)
                        }
                        placeholder="https://chat.whatsapp.com/..."
                        className="w-full rounded-xl border border-white/10 bg-[#0B0E11] px-4 py-3 text-sm outline-none focus:border-blue-500"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-gray-300 break-all min-w-0">
                        {settings.whatsappGroupUrl || "Não configurado"}
                      </span>

                      {groupUrl && (
                        <a
                          href={groupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Abrir comunidade"
                          className="p-2 rounded-lg text-blue-400 hover:bg-blue-500/10 shrink-0"
                        >
                          <ExternalLink size={17} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* GUARDAR */}
            {editing && (
              <div className="flex justify-end gap-3 border-t border-white/5 pt-5">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl border border-white/10 text-sm hover:bg-white/5 disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-sm font-semibold hover:bg-emerald-500 disabled:opacity-50"
                >
                  {saving ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {saving ? "A guardar..." : "Guardar alterações"}
                </button>
              </div>
            )}

            {/* DATA */}
            <footer className="flex items-center justify-end gap-2 text-xs text-gray-500 pt-2">
              <CalendarClock size={14} />
              Última atualização: {formattedDate}
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
