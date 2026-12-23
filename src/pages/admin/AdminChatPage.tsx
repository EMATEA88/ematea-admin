
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  Send,
  Users,
  Search,
  ArrowLeft,
  Loader2,
  MessagesSquare,
  Paperclip,
  Mic,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  adminChatService,
  type AdminChatUser,
  type AdminChatMessage,
  type AdminChatConversation,
  type AdminChatSocketAck,
  type AdminChatPresence,
  type AdminChatPresenceSnapshot,
  type AdminChatPresenceUpdate,
  type AdminChatTypingUpdate,
} from "../../services/adminChat.service";

function formatTime(value?: string | null) {
  if (!value) return "";

  return new Date(value).toLocaleTimeString("pt-AO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(value?: string | null) {
  if (!value) return "";

  return new Date(value).toLocaleDateString("pt-AO", {
    day: "2-digit",
    month: "short",
  });
}

function formatLastSeen(value?: string | null, now = Date.now()) {
  if (!value) return "Visto por último indisponível";

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Visto por último indisponível";

  const minutes = Math.max(0, Math.floor((now - timestamp) / 60000));
  if (minutes < 1) return "Visto agora";
  if (minutes < 60) return `Visto há ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Visto há ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `Visto há ${days} dia(s)`;

  return `Visto em ${new Date(value).toLocaleDateString("pt-AO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })}`;
}

function getError(error: unknown): string {
  const err = error as {
    response?: { data?: { error?: string } };
    message?: string;
  };

  return (
    err?.response?.data?.error ||
    err?.message ||
    "Ocorreu um erro. Tente novamente."
  );
}

export default function AdminChatPage() {
  const selectedIdRef = useRef<number | null>(null);
  const adminIdRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingActiveRef = useRef(false);
  const creatingConversationRef = useRef(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<number | null>(null);
  const [messageMenuId, setMessageMenuId] = useState<number | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);

  const [conversations, setConversations] = useState<
    AdminChatConversation[]
  >([]);
  const [participants, setParticipants] = useState<AdminChatUser[]>([]);
  const [messages, setMessages] = useState<AdminChatMessage[]>([]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adminId, setAdminId] = useState<number | null>(null);

  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [presence, setPresence] = useState<Record<number, AdminChatPresence>>({});
  const [typingAdmins, setTypingAdmins] = useState<Record<number, boolean>>({});
  const [clock, setClock] = useState(Date.now());

  const [creating, setCreating] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [selectedParticipants, setSelectedParticipants] = useState<number[]>(
    []
  );
  const [groupTitle, setGroupTitle] = useState("");

  const selectedConversation =
    conversations.find((item) => item.id === selectedId) ?? null;

  useEffect(() => {
    const interval = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const loadConversations = useCallback(async () => {
    const data = await adminChatService.getConversations(1, 100);
    setConversations(data.items ?? []);
  }, []);

  const loadMessages = useCallback(async (conversationId: number) => {
    setMessagesLoading(true);

    try {
      const data = await adminChatService.getMessages(
        conversationId,
        1,
        100
      );

      setMessages(data.items ?? []);

      await adminChatService.markAsRead(conversationId);
    } catch (error) {
      toast.error(getError(error));
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  // Inicialização do utilizador, conversas e participantes.
  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        setLoading(true);

        const [profile, conversationsData, participantsData] =
          await Promise.all([
            adminChatService.getCurrentAdmin(),
            adminChatService.getConversations(1, 100),
            adminChatService.getParticipants(),
          ]);

        if (!active) return;

        adminIdRef.current = profile.id;
        setAdminId(profile.id);

        setConversations(conversationsData.items ?? []);
        setParticipants(
          Array.isArray(participantsData) ? participantsData : []
        );
      } catch (error) {
        if (active) {
          toast.error(getError(error));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  // Atualiza a referência do administrador sem recriar o socket.
  useEffect(() => {
    adminIdRef.current = adminId;
  }, [adminId]);

  // Ligação permanente ao Socket.IO enquanto a página estiver montada.
  useEffect(() => {
    let active = true;

    let socket: ReturnType<typeof adminChatService.connect>;

    try {
      socket = adminChatService.connect();
    } catch (error) {
      toast.error(getError(error));
      return;
    }

    const handleConnect = () => {
      if (!active) return;
      setSocketConnected(true);
    };

    const handleDisconnect = () => {
      if (!active) return;
      setSocketConnected(false);
    };

    const handleConnectError = (error: Error) => {
      if (!active) return;
      console.error("[ADMIN_CHAT_SOCKET]", error.message);
      setSocketConnected(false);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    setSocketConnected(socket.connected);

    const unsubscribeMessage = adminChatService.onMessage(
      (message: AdminChatMessage) => {
        if (message.conversationId === selectedIdRef.current) {
          setMessages((current) => {
            if (current.some((item) => item.id === message.id)) {
              return current;
            }

            return [...current, message];
          });

          if (message.senderId !== adminIdRef.current) {
            void adminChatService.markAsRead(message.conversationId);
          }
        }

        void loadConversations().catch((error) => {
          console.error("[ADMIN_CHAT_CONVERSATIONS]", error);
        });
      }
    );

    const unsubscribeDeleted = adminChatService.onMessageDeleted((event) => {
      if (event.conversationId !== selectedIdRef.current) return;
      setMessages((current) => current.map((message) =>
        message.id === event.messageId
          ? { ...message, content: "", deletedAt: event.deletedAt || new Date().toISOString(), attachmentUrl: null, attachmentPublicId: null }
          : message
      ));
      void loadConversations();
    });

    const unsubscribePresence = adminChatService.onPresence(
      (event: AdminChatPresenceSnapshot) => {
        if (event.conversationId !== selectedIdRef.current) return;
        setPresence(
          Object.fromEntries(event.participants.map((item) => [item.adminId, item]))
        );
      }
    );

    const unsubscribePresenceUpdate = adminChatService.onPresenceUpdate(
      (event: AdminChatPresenceUpdate) => {
        setPresence((current) => ({ ...current, [event.adminId]: event }));
      }
    );

    const unsubscribeTyping = adminChatService.onTypingUpdate(
      (event: AdminChatTypingUpdate) => {
        if (event.conversationId !== selectedIdRef.current) return;
        if (event.adminId === adminIdRef.current) return;

        setTypingAdmins((current) => ({
          ...current,
          [event.adminId]: event.isTyping,
        }));
      }
    );

    return () => {
      active = false;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);

      unsubscribeMessage();
      unsubscribeDeleted();
      unsubscribePresence();
      unsubscribePresenceUpdate();
      unsubscribeTyping();
      adminChatService.disconnect();

      setSocketConnected(false);
    };
  }, [loadConversations]);

  // Abre a conversa selecionada e entra na respetiva sala.
  useEffect(() => {
    selectedIdRef.current = selectedId;

    setMessageMenuId(null);
    setPresence({});
    setTypingAdmins({});
    typingActiveRef.current = false;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    if (!selectedId) {
      setMessages([]);
      return;
    }

    if (!socketConnected) return;

    adminChatService.joinConversation(
      selectedId,
      (response: AdminChatSocketAck) => {
        if (!response?.success) {
          toast.error(
            response?.error || "Não foi possível abrir a conversa."
          );
        }
      }
    );

    void loadMessages(selectedId);

    return () => {
      adminChatService.leaveConversation(selectedId);
    };
  }, [selectedId, socketConnected, loadMessages]);

  // Mantém a conversa posicionada na mensagem mais recente.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function toggleParticipant(id: number) {
    setSelectedParticipants((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  async function createConversation() {
    if (creatingConversationRef.current) return;

    if (selectedParticipants.length === 0) {
      toast.error("Selecione pelo menos um administrador.");
      return;
    }

    // Uma conversa individual deve ser reutilizada se já existir
    // entre estes dois administradores.
    const isGroup = selectedParticipants.length > 1;

    if (!isGroup && adminId !== null) {
      const participantId = selectedParticipants[0];

      const existingConversation = conversations.find((conversation) => {
        if (conversation.isGroup || conversation.members.length !== 2) {
          return false;
        }

        const memberIds = conversation.members
          .map((member) => member.adminId)
          .sort((a, b) => a - b);

        const expectedIds = [adminId, participantId].sort((a, b) => a - b);

        return (
          memberIds.length === expectedIds.length &&
          memberIds.every((id, index) => id === expectedIds[index])
        );
      });

      if (existingConversation) {
        setSelectedId(existingConversation.id);
        setCreating(false);
        setSelectedParticipants([]);
        setGroupTitle("");
        toast.success("Já existe uma conversa com este administrador. Foi aberta a conversa existente.");
        return;
      }
    }

    creatingConversationRef.current = true;

    try {
      setCreatingConversation(true);

      const data = await adminChatService.createConversation({
        participantIds: selectedParticipants,
        ...(isGroup && groupTitle.trim()
          ? { title: groupTitle.trim() }
          : {}),
      });

      await loadConversations();

      setSelectedId(data.id);
      setCreating(false);
      setSelectedParticipants([]);
      setGroupTitle("");

      toast.success("Conversa criada.");
    } catch (error) {
      toast.error(getError(error));
    } finally {
      creatingConversationRef.current = false;
      setCreatingConversation(false);
    }
  }

  function handleContentChange(value: string) {
    setContent(value);

    if (!selectedId || !socketConnected) return;

    if (value.trim()) {
      if (!typingActiveRef.current) {
        typingActiveRef.current = true;
        adminChatService.sendTyping(selectedId, true);
      }

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        typingActiveRef.current = false;
        adminChatService.sendTyping(selectedId, false);
      }, 1200);
    } else if (typingActiveRef.current) {
      typingActiveRef.current = false;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      adminChatService.sendTyping(selectedId, false);
    }
  }

  function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = content.trim();

    if (!selectedId || !text || sending) return;

    if (!socketConnected) {
      toast.error("Sem ligação ao servidor de chat. Aguarde a reconexão.");
      return;
    }

    setSending(true);
    typingActiveRef.current = false;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    adminChatService.sendTyping(selectedId, false);

    adminChatService.sendMessage(
      selectedId,
      text,
      (response: AdminChatSocketAck<AdminChatMessage>) => {
        setSending(false);

        if (!response?.success) {
          toast.error(
            response?.error || "Não foi possível enviar a mensagem."
          );
          return;
        }

        setContent("");
        void loadConversations();
      }
    );
  }

  async function uploadAttachment(file: File) {
    if (!selectedId || uploading) return;
    const isImage = file.type.startsWith("image/");
    const isAudio = file.type.startsWith("audio/") || file.type === "video/webm";
    if (!isImage && !isAudio) {
      toast.error("Formato não suportado. Envie JPEG, PNG, WebP ou áudio.");
      return;
    }
    const maxSize = isImage ? 8 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(isImage ? "A fotografia excede 8 MB." : "O áudio excede 15 MB.");
      return;
    }
    try {
      setUploading(true);
      const message = await adminChatService.sendAttachment(selectedId, file);
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
      await loadConversations();
      toast.success(isImage ? "Fotografia enviada." : "Áudio enviado.");
    } catch (error) {
      toast.error(getError(error));
    } finally {
      setUploading(false);
    }
  }

  async function startAudioRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Este navegador não suporta gravação de áudio.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const preferred = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
      const mimeType = preferred.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) audioChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const type = recorder.mimeType || audioChunksRef.current[0]?.type || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type });
        if (blob.size > 15 * 1024 * 1024) {
          toast.error("O áudio excede 15 MB.");
        } else if (blob.size) {
          setRecordedAudio(blob);
          setRecordedAudioUrl(URL.createObjectURL(blob));
        }
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
      };
      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);
    } catch (error) {
      toast.error(getError(error));
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
  }

  function stopAudioRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }

  async function sendRecordedAudio() {
    if (!recordedAudio) return;
    const extension = recordedAudio.type.includes("ogg") ? "ogg" : recordedAudio.type.includes("mp4") ? "m4a" : "webm";
    const file = new File([recordedAudio], `audio-${Date.now()}.${extension}`, { type: recordedAudio.type });
    await uploadAttachment(file);
    setRecordedAudio(null);
    if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
    setRecordedAudioUrl(null);
  }

  function confirmDelete(scope: "ME" | "EVERYONE"): Promise<boolean> {
    return new Promise((resolve) => {
      toast.custom(
        (t) => (
          <div className="w-[min(420px,calc(100vw-32px))] rounded-xl border border-[#303B46] bg-[#111820] p-4 shadow-2xl">
            <p className="text-sm font-semibold text-white">
              {scope === "ME" ? "Eliminar mensagem" : "Eliminar mensagem para todos"}
            </p>
            <p className="mt-1 text-xs leading-5 text-gray-400">
              {scope === "ME"
                ? "Esta mensagem será removida apenas da sua conversa."
                : "A mensagem será removida para todos os participantes. Esta ação não pode ser revertida."}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(t.id);
                  resolve(false);
                }}
                className="rounded-lg border border-[#35414D] px-3 py-2 text-xs font-medium text-gray-300 hover:bg-[#202832]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(t.id);
                  resolve(true);
                }}
                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                Eliminar
              </button>
            </div>
          </div>
        ),
        { duration: Infinity, position: "top-center" }
      );
    });
  }

  function startMessageLongPress(messageId: number) {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      setMessageMenuId(messageId);
    }, 2000);
  }

  function cancelMessageLongPress() {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  async function deleteMessage(message: AdminChatMessage, scope: "ME" | "EVERYONE") {
    if (deletingMessageId !== null) return;
    const confirmed = await confirmDelete(scope);
    if (!confirmed) return;

    try {
      setDeletingMessageId(message.id);
      if (scope === "ME") {
        await adminChatService.deleteForMe(message.id);
        setMessages((current) => current.filter((item) => item.id !== message.id));
      } else {
        await adminChatService.deleteForEveryone(message.id);
        setMessages((current) => current.map((item) => item.id === message.id ? { ...item, content: "", deletedAt: new Date().toISOString(), attachmentUrl: null, attachmentPublicId: null } : item));
      }
      setMessageMenuId(null);
      await loadConversations();
      toast.success("Mensagem eliminada.");
    } catch (error) {
      toast.error(getError(error));
    } finally {
      setDeletingMessageId(null);
    }
  }

  useEffect(() => () => {
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
  }, [recordedAudioUrl]);

  function conversationName(conversation: AdminChatConversation) {
    if (conversation.title) return conversation.title;

    const others = conversation.members.filter(
      (member) => member.adminId !== adminId
    );

    return (
      others
        .map(
          (member) =>
            member.admin.fullName ||
            member.admin.email ||
            "Administrador"
        )
        .join(", ") || "Conversa"
    );
  }

  const otherMembers = selectedConversation?.members.filter(
    (member) => member.adminId !== adminId
  ) ?? [];

  const typingMemberIds = Object.entries(typingAdmins)
    .filter(([, isTyping]) => isTyping)
    .map(([id]) => Number(id));

  const typingNames = otherMembers
    .filter((member) => typingMemberIds.includes(member.adminId))
    .map((member) => member.admin.fullName || "Administrador");

  const typingLabel = typingNames.length === 1
    ? `${typingNames[0]} está escrevendo...`
    : typingNames.length > 1
      ? `${typingNames.join(", ")} estão escrevendo...`
      : "";

  const onlineCount = otherMembers.filter(
    (member) => presence[member.adminId]?.online
  ).length;

  const directPeer = !selectedConversation?.isGroup ? otherMembers[0] : null;
  const directPresence = directPeer ? presence[directPeer.adminId] : undefined;

  const presenceLabel = selectedConversation?.isGroup
    ? `${onlineCount} online · ${selectedConversation.members.length} participante(s)`
    : directPresence?.online
      ? "Online"
      : formatLastSeen(directPresence?.lastSeenAt, clock);

  const filteredConversations = conversations.filter((conversation) =>
    conversationName(conversation)
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-400">
        <Loader2 className="animate-spin mr-2" size={20} />
        A carregar o chat administrativo...
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-130px)] min-h-[560px] flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Chat administrativo
          </h1>

          <p className="text-sm text-gray-400 mt-1">
            Comunicação interna da equipa EMATEA.
          </p>
        </div>

        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus size={18} />
          Nova conversa
        </button>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden rounded-2xl border border-[#252D36] bg-[#10151B]">
        <aside
          className={`w-full md:w-[330px] lg:w-[360px] border-r border-[#252D36] flex flex-col ${
            selectedId ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="p-4 border-b border-[#252D36]">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pesquisar conversas..."
                className="w-full rounded-xl bg-[#080C10] border border-[#29323C] py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">
                <MessagesSquare
                  size={30}
                  className="mx-auto mb-3 opacity-50"
                />
                Nenhuma conversa encontrada.
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const lastMessage = conversation.messages?.[0];

                return (
                  <button
                    key={conversation.id}
                    onClick={() => setSelectedId(conversation.id)}
                    className={`w-full text-left flex gap-3 p-4 border-b border-[#202832] hover:bg-[#19212A] transition ${
                      selectedId === conversation.id ? "bg-[#1A2730]" : ""
                    }`}
                  >
                    <div className="w-11 h-11 shrink-0 rounded-full overflow-hidden border-2 border-emerald-500/30 bg-[#101820] shadow-lg shadow-emerald-500/10">
                      {conversation.isGroup ? (
                        <div className="w-full h-full flex items-center justify-center bg-emerald-500/10 text-emerald-400">
                          <Users size={19} />
                        </div>
                      ) : (
                        <img
                          src="/logo-ematea.png"
                          alt="EMATEA"
                          className="block w-full h-full object-cover scale-[1.15]"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {conversationName(conversation)}
                        </span>

                        <span className="text-[10px] text-gray-500 shrink-0">
                          {formatDate(
                            lastMessage?.createdAt ||
                              conversation.updatedAt
                          )}
                        </span>
                      </div>

                      <p className="text-xs text-gray-400 truncate mt-1">
                        {lastMessage?.content || "Conversa iniciada"}
                      </p>

                      <p className="text-[10px] text-gray-600 mt-1">
                        {conversation.members.length} participante(s)
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section
          className={`flex-1 min-w-0 flex flex-col ${
            selectedId ? "flex" : "hidden md:flex"
          }`}
        >
          {selectedConversation ? (
            <>
              <header className="h-[70px] px-4 md:px-6 flex items-center gap-3 border-b border-[#252D36]">
                <button
                  onClick={() => setSelectedId(null)}
                  className="md:hidden text-gray-400"
                >
                  <ArrowLeft size={20} />
                </button>

                <div className="w-10 h-10 shrink-0 rounded-full overflow-hidden border-2 border-emerald-500/30 bg-[#101820] shadow-lg shadow-emerald-500/10">
                  {selectedConversation.isGroup ? (
                    <div className="w-full h-full flex items-center justify-center bg-emerald-500/10 text-emerald-400">
                      <Users size={19} />
                    </div>
                  ) : (
                    <img
                      src="/logo-ematea.png"
                      alt="EMATEA"
                      className="block w-full h-full object-cover scale-[1.15]"
                    />
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-white truncate">
                    {conversationName(selectedConversation)}
                  </h2>

                  <p
                    className={`flex items-center gap-1.5 text-xs mt-0.5 ${
                      typingLabel || directPresence?.online || onlineCount > 0
                        ? "text-emerald-400"
                        : "text-gray-500"
                    }`}
                  >
                    {!typingLabel &&
                      (selectedConversation.isGroup
                        ? onlineCount > 0
                        : directPresence?.online) && (
                        <span
                          className="inline-block w-2 h-2 shrink-0 rounded-full bg-emerald-500"
                          title="Administrador online"
                        />
                      )}
                    <span>{typingLabel || presenceLabel}</span>
                  </p>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                {messagesLoading ? (
                  <div className="text-center text-gray-500 text-sm py-8">
                    A carregar mensagens...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-500">
                    <MessagesSquare
                      size={40}
                      className="mb-3 opacity-40"
                    />

                    <p className="text-sm">
                      Esta conversa ainda não tem mensagens.
                    </p>

                    <p className="text-xs mt-1">
                      Envie a primeira mensagem.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const mine = message.senderId === adminId;

                    return (
                      <div
                        key={message.id}
                        className={`flex ${
                          mine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          onPointerDown={(event) => {
                            const target = event.target;
                            if (
                              target instanceof Element &&
                              target.closest("button, a, audio, input")
                            ) return;
                            if (!message.deletedAt) startMessageLongPress(message.id);
                          }}
                          onPointerUp={cancelMessageLongPress}
                          onPointerLeave={cancelMessageLongPress}
                          onPointerCancel={cancelMessageLongPress}
                          onContextMenu={(event) => event.preventDefault()}
                          className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 select-none touch-pan-y ${
                            mine
                              ? "bg-emerald-700 text-white rounded-br-sm"
                              : "bg-[#202832] text-gray-100 rounded-bl-sm"
                          }`}
                        >
                          {!mine && (
                            <p className="text-[11px] font-semibold text-emerald-300 mb-1">
                              {message.sender.fullName || "Administrador"}
                            </p>
                          )}

                          {message.deletedAt ? (
                            <p className="text-sm italic text-white/60">Mensagem eliminada.</p>
                          ) : message.type === "IMAGE" && message.attachmentUrl ? (
                            <a href={message.attachmentUrl} target="_blank" rel="noreferrer">
                              <img src={message.attachmentUrl} alt={message.attachmentName || "Fotografia"} className="max-h-72 max-w-full rounded-lg object-contain" loading="lazy" />
                            </a>
                          ) : message.type === "AUDIO" && message.attachmentUrl ? (
                            <audio controls preload="metadata" className="max-w-full" src={message.attachmentUrl}>O navegador não suporta áudio.</audio>
                          ) : (
                            <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                          )}

                          <div className="flex items-center justify-between gap-3 mt-2">
                            <p className="text-[10px] text-white/50">{formatTime(message.createdAt)}</p>
                            {!message.deletedAt && messageMenuId === message.id && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  title="Eliminar para mim"
                                  disabled={deletingMessageId === message.id}
                                  onClick={() => void deleteMessage(message, "ME")}
                                  className="flex items-center gap-1 rounded-lg bg-black/20 px-2 py-1 text-[10px] text-white/80 hover:bg-black/40 hover:text-red-300 disabled:opacity-40"
                                >
                                  <Trash2 size={13} />
                                  Para mim
                                </button>
                                {mine && (
                                  <button
                                    type="button"
                                    title="Eliminar para todos"
                                    disabled={deletingMessageId === message.id}
                                    onClick={() => void deleteMessage(message, "EVERYONE")}
                                    className="rounded-lg bg-black/20 px-2 py-1 text-[10px] text-white/80 hover:bg-black/40 hover:text-red-300 disabled:opacity-40"
                                  >
                                    Para todos
                                  </button>
                                )}
                                <button
                                  type="button"
                                  title="Fechar opções"
                                  onClick={() => setMessageMenuId(null)}
                                  className="rounded-lg p-1 text-white/60 hover:bg-black/20 hover:text-white"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                <div ref={bottomRef} />
              </div>

              <div className="p-3 md:p-4 border-t border-[#252D36] space-y-2">
                {recordedAudioUrl && <div className="flex items-center gap-2 rounded-xl bg-[#080C10] p-2">
                  <audio controls src={recordedAudioUrl} className="flex-1 min-w-0" />
                  <button type="button" onClick={() => { setRecordedAudio(null); URL.revokeObjectURL(recordedAudioUrl); setRecordedAudioUrl(null); }} className="p-2 text-gray-400 hover:text-red-400"><X size={17} /></button>
                  <button type="button" onClick={() => void sendRecordedAudio()} disabled={uploading} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">Enviar áudio</button>
                </div>}
                <form onSubmit={sendMessage} className="flex gap-2 items-center">
                <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadAttachment(file); event.currentTarget.value = ""; }} />
                <button type="button" title="Enviar fotografia" disabled={uploading || sending} onClick={() => imageInputRef.current?.click()} className="w-10 h-10 shrink-0 rounded-xl border border-[#29323C] text-gray-300 hover:text-white disabled:opacity-40"><Paperclip size={18} /></button>
                <button type="button" title={recording ? "Parar gravação" : "Gravar áudio"} disabled={uploading || sending || !!recordedAudio} onClick={() => recording ? stopAudioRecording() : void startAudioRecording()} className={`w-10 h-10 shrink-0 rounded-xl border border-[#29323C] flex items-center justify-center ${recording ? "text-red-400 border-red-500" : "text-gray-300 hover:text-white"}`}>
                  {recording ? <Square size={16} /> : <Mic size={18} />}
                </button>
                <input
                  value={content}
                  onChange={(event) => handleContentChange(event.target.value)}
                  onBlur={() => {
                    if (selectedId && typingActiveRef.current) {
                      typingActiveRef.current = false;
                      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                      adminChatService.sendTyping(selectedId, false);
                    }
                  }}
                  maxLength={5000}
                  placeholder="Escreva uma mensagem..."
                  className="flex-1 min-w-0 rounded-xl bg-[#080C10] border border-[#29323C] px-4 py-3 text-sm text-white outline-none focus:border-emerald-500"
                />

                <button
                  type="submit"
                  disabled={!content.trim() || sending || !socketConnected}
                  className="w-12 h-12 shrink-0 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 flex items-center justify-center text-white"
                >
                  {sending ? (
                    <Loader2 size={19} className="animate-spin" />
                  ) : (
                    <Send size={19} />
                  )}
                </button>
                </form>
                {(uploading || recording) && <p className="text-xs text-gray-400">{uploading ? "A enviar anexo..." : "A gravar áudio..."}</p>}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-500">
              <MessagesSquare size={54} className="mb-4 opacity-30" />

              <h2 className="text-white font-semibold text-lg">
                Chat administrativo EMATEA
              </h2>

              <p className="text-sm mt-2 max-w-sm">
                Selecione uma conversa ou crie uma nova para comunicar com os
                administradores.
              </p>
            </div>
          )}
        </section>
      </div>

      {creating && (
        <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-[#303B46] bg-[#111820] shadow-2xl">
            <div className="p-5 border-b border-[#29323C]">
              <h2 className="text-lg font-bold text-white">
                Nova conversa
              </h2>

              <p className="text-xs text-gray-400 mt-1">
                Selecione os administradores que participarão.
              </p>
            </div>

            <div className="p-5 flex-1 overflow-y-auto">
              {selectedParticipants.length > 1 && (
                <div className="mb-4">
                  <label className="text-xs text-gray-400 block mb-2">
                    Nome do grupo (opcional)
                  </label>

                  <input
                    value={groupTitle}
                    onChange={(event) => setGroupTitle(event.target.value)}
                    maxLength={100}
                    placeholder="Ex.: Equipa de operações"
                    className="w-full rounded-xl bg-[#080C10] border border-[#29323C] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div className="space-y-2">
                {participants.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-6">
                    Não existem outros administradores ativos disponíveis.
                  </p>
                ) : (
                  participants.map((admin) => (
                    <label
                      key={admin.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#19212A] hover:bg-[#202B36] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedParticipants.includes(admin.id)}
                        onChange={() => toggleParticipant(admin.id)}
                        className="accent-emerald-500 w-4 h-4"
                      />

                      <div className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                        <Users size={16} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm text-white font-medium truncate">
                          {admin.fullName || "Administrador"}
                        </p>

                        <p className="text-xs text-gray-500 truncate">
                          {admin.email ||
                            admin.publicId ||
                            `ID ${admin.id}`}
                        </p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="p-4 border-t border-[#29323C] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setSelectedParticipants([]);
                  setGroupTitle("");
                }}
                disabled={creatingConversation}
                className="px-4 py-2 rounded-lg text-sm text-gray-300 hover:bg-[#202832]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void createConversation()}
                disabled={
                  selectedParticipants.length === 0 ||
                  creatingConversation
                }
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-sm font-semibold text-white flex items-center gap-2"
              >
                {creatingConversation && (
                  <Loader2 size={16} className="animate-spin" />
                )}
                Criar conversa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
