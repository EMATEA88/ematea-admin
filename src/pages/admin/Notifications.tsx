
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import { AdminNotificationsService } from "../../services/admin.notifications.service"
import {
  PaperPlaneTilt,
  Trash,
  ArrowClockwise,
  CaretLeft,
  CaretRight,
} from "@phosphor-icons/react"

interface NotificationItem {
  id: number
  title: string
  message: string
  type: string
  createdAt: string
  orderId?: number
}

interface NotificationResponse {
  items: NotificationItem[]
  total: number
  page: number
  totalPages: number
}

export default function AdminNotifications() {
  const navigate = useNavigate()

  const [items, setItems] = useState<NotificationItem[]>([])
  const [title, setTitle] = useState("")
  const [message, setMessage] = useState("")

  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [deletingAll, setDeletingAll] = useState(false)

  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    void load(page)
  }, [page])

  async function load(pageToLoad = page) {
    try {
      setLoading(true)

      const res: NotificationResponse =
        await AdminNotificationsService.list(pageToLoad, 10)

      setItems(res.items)
      setTotal(res.total)
      setTotalPages(Math.max(1, res.totalPages))
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          "Erro ao carregar notificações."
      )
    } finally {
      setLoading(false)
    }
  }

  async function sendBroadcast() {
    if (!title.trim() || !message.trim()) {
      toast.error("Preencha o título e a mensagem.")
      return
    }

    try {
      setSending(true)

      await AdminNotificationsService.broadcast(
        title.trim(),
        message.trim(),
        "INFO"
      )

      toast.success("Notificação enviada.")

      setTitle("")
      setMessage("")
      setPage(1)

      await load(1)
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          "Erro ao enviar notificação."
      )
    } finally {
      setSending(false)
    }
  }

  async function deleteNotification(id: number) {
    if (deletingAll) return

    try {
      setDeletingId(id)

      await AdminNotificationsService.delete(id)

      toast.success("Notificação eliminada.")

      if (items.length === 1 && page > 1) {
        setPage((current) => current - 1)
      } else {
        await load(page)
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          "Erro ao eliminar notificação."
      )
    } finally {
      setDeletingId(null)
    }
  }

  async function deleteAllNotifications() {
    if (deletingAll || total === 0) return

    const confirmed = window.confirm(
      `Tem a certeza de que pretende eliminar todas as ${total} notificações? Esta operação não pode ser desfeita.`
    )

    if (!confirmed) return

    try {
      setDeletingAll(true)

      // Primeiro recolhe todos os IDs, antes de começar a eliminar.
      const firstPage: NotificationResponse =
        await AdminNotificationsService.list(1, 10)

      const ids = [...firstPage.items.map((item) => item.id)]

      for (let currentPage = 2; currentPage <= firstPage.totalPages; currentPage++) {
        const response: NotificationResponse =
          await AdminNotificationsService.list(currentPage, 10)

        ids.push(...response.items.map((item) => item.id))
      }

      // Elimina cada notificação usando o endpoint existente.
      for (const id of ids) {
        await AdminNotificationsService.delete(id)
      }

      setPage(1)
      await load(1)

      toast.success(`${ids.length} notificações eliminadas.`)
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          "Não foi possível eliminar todas as notificações."
      )

      setPage(1)
      await load(1)
    } finally {
      setDeletingAll(false)
    }
  }

  function handleClickNotification(notification: NotificationItem) {
    if (notification.orderId) {
      navigate(`/admin/otc/${notification.orderId}`)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#0B0E11] p-6 md:p-8 text-white space-y-6">

      {/* CABEÇALHO */}
      <div className="flex items-center justify-between border-b border-white/5 pb-5">
        <h1 className="text-2xl font-bold">
          Notificações
        </h1>

        <button
          type="button"
          onClick={() => load(page)}
          disabled={loading || deletingAll}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#161A1F] px-4 py-2.5 text-sm text-gray-300 hover:bg-[#20262D] disabled:opacity-50"
        >
          <ArrowClockwise
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Atualizar
        </button>
      </div>

      {/* ENVIAR NOTIFICAÇÃO */}
      <section className="rounded-2xl border border-white/5 bg-[#161A1F] p-5 md:p-6 space-y-4">

        <h2 className="font-semibold text-white">
          Nova notificação
        </h2>

        <input
          type="text"
          maxLength={150}
          placeholder="Título"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={sending || deletingAll}
          className="w-full rounded-xl border border-white/10 bg-[#0B0E11] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500/60 disabled:opacity-50"
        />

        <textarea
          maxLength={5000}
          placeholder="Mensagem"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={sending || deletingAll}
          className="h-32 w-full resize-none rounded-xl border border-white/10 bg-[#0B0E11] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500/60 disabled:opacity-50"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={sendBroadcast}
            disabled={sending || deletingAll}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
          >
            <PaperPlaneTilt size={17} />
            {sending ? "A enviar..." : "Enviar"}
          </button>
        </div>
      </section>

      {/* HISTÓRICO */}
      <section className="overflow-hidden rounded-2xl border border-white/5 bg-[#161A1F]">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
          <div>
            <h2 className="font-semibold text-white">
              Histórico
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {total} notificações
            </p>
          </div>

          <button
            type="button"
            onClick={deleteAllNotifications}
            disabled={total === 0 || deletingAll || loading}
            className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash size={16} />
            {deletingAll ? "A eliminar..." : "Eliminar todas"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/5 bg-[#0B0E11] text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">ID</th>
                <th className="px-5 py-4">Título</th>
                <th className="px-5 py-4">Mensagem</th>
                <th className="px-5 py-4">Tipo</th>
                <th className="px-5 py-4">Data</th>
                <th className="px-5 py-4 text-right">Ação</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-500">
                    A carregar...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-500">
                    Nenhuma notificação.
                  </td>
                </tr>
              ) : (
                items.map((notification) => (
                  <tr
                    key={notification.id}
                    onClick={() => handleClickNotification(notification)}
                    className="transition hover:bg-white/[0.025]"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-blue-400">
                      #{notification.id}
                    </td>

                    <td className="min-w-[150px] px-5 py-4 font-medium text-white">
                      {notification.title}
                    </td>

                    <td className="max-w-[280px] px-5 py-4 text-gray-400">
                      <span className="block truncate">
                        {notification.message}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-400">
                      {notification.type}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-500">
                      {new Date(notification.createdAt).toLocaleString("pt-AO")}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={
                          deletingId === notification.id ||
                          deletingAll
                        }
                        onClick={(e) => {
                          e.stopPropagation()
                          void deleteNotification(notification.id)
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-40"
                      >
                        <Trash size={14} />
                        {deletingId === notification.id
                          ? "A eliminar..."
                          : "Eliminar"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINAÇÃO */}
        <div className="flex items-center justify-between border-t border-white/5 bg-[#0B0E11] px-5 py-4">

          <button
            type="button"
            disabled={page <= 1 || loading || deletingAll}
            onClick={() => setPage((current) => current - 1)}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#161A1F] px-3 py-2 text-xs text-gray-300 transition hover:bg-[#20262D] disabled:opacity-30"
          >
            <CaretLeft size={15} />
            Anterior
          </button>

          <span className="text-xs text-gray-500">
            {page} / {totalPages}
          </span>

          <button
            type="button"
            disabled={
              page >= totalPages ||
              loading ||
              deletingAll
            }
            onClick={() => setPage((current) => current + 1)}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#161A1F] px-3 py-2 text-xs text-gray-300 transition hover:bg-[#20262D] disabled:opacity-30"
          >
            Próxima
            <CaretRight size={15} />
          </button>
        </div>
      </section>
    </div>
  )
}
