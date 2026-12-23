
import { io, type Socket } from "socket.io-client";
import { api } from "./api";

export interface AdminChatUser {
  id: number;
  fullName: string | null;
  email: string | null;
  publicId: string | null;
}

export interface AdminChatMember {
  id?: number;
  adminId: number;
  joinedAt?: string;
  lastReadAt: string | null;
  admin: AdminChatUser;
}

export type AdminChatMessageType = "TEXT" | "IMAGE" | "AUDIO";

export interface AdminChatMessage {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  type: AdminChatMessageType;
  attachmentUrl: string | null;
  attachmentPublicId?: string | null;
  attachmentResourceType?: string | null;
  attachmentFormat?: string | null;
  attachmentBytes?: number | null;
  attachmentName?: string | null;
  deletedAt: string | null;
  deletedById?: number | null;
  deletedBy?: {
    id: number;
    fullName: string | null;
  } | null;
  createdAt: string;
  updatedAt?: string;
  sender: Pick<AdminChatUser, "id" | "fullName" | "publicId">;
}

export interface AdminChatConversation {
  id: number;
  title: string | null;
  isGroup: boolean;
  createdById: number;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
  members: AdminChatMember[];
  messages: AdminChatMessage[];
}

export interface AdminChatPagination<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminChatSocketAck<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface CreateAdminChatPayload {
  participantIds: number[];
  title?: string;
}

export interface AdminChatDeleteResult {
  success: boolean;
  messageId: number;
  conversationId?: number;
  scope: "ME" | "EVERYONE";
}

export interface AdminChatMessageDeletedEvent {
  messageId: number;
  conversationId: number;
  scope: "EVERYONE";
  deletedAt?: string;
  deletedById?: number;
}

export interface AdminChatPresence {
  adminId: number;
  online: boolean;
  lastSeenAt: string | null;
}

export interface AdminChatPresenceSnapshot {
  conversationId: number;
  participants: AdminChatPresence[];
}

export interface AdminChatPresenceUpdate extends AdminChatPresence {}

export interface AdminChatTypingUpdate {
  conversationId: number;
  adminId: number;
  isTyping: boolean;
}

type MessageHandler = (message: AdminChatMessage) => void;
type MessageDeletedHandler = (
  event: AdminChatMessageDeletedEvent
) => void;
type PresenceHandler = (
  event: AdminChatPresenceSnapshot
) => void;
type PresenceUpdateHandler = (
  event: AdminChatPresenceUpdate
) => void;
type TypingHandler = (
  event: AdminChatTypingUpdate
) => void;

class AdminChatService {
  private socket: Socket | null = null;

  async getCurrentAdmin(): Promise<{ id: number }> {
    const { data } = await api.get<{ id: number }>("/admin/chat/me");
    return data;
  }

  async getConversations(page = 1, limit = 30) {
    const { data } = await api.get<
      AdminChatPagination<AdminChatConversation>
    >("/admin/chat", {
      params: { page, limit },
    });

    return data;
  }

  async getParticipants() {
    const { data } = await api.get<AdminChatUser[]>(
      "/admin/chat/participants"
    );

    return data;
  }

  async createConversation(payload: CreateAdminChatPayload) {
    const { data } = await api.post<AdminChatConversation>(
      "/admin/chat",
      payload
    );

    return data;
  }

  async getMessages(
    conversationId: number,
    page = 1,
    limit = 100
  ) {
    const { data } = await api.get<
      AdminChatPagination<AdminChatMessage>
    >(`/admin/chat/${conversationId}/messages`, {
      params: { page, limit },
    });

    return data;
  }

  async markAsRead(conversationId: number) {
    const { data } = await api.patch(
      `/admin/chat/${conversationId}/read`
    );

    return data;
  }

  async sendMessageRest(
    conversationId: number,
    content: string
  ) {
    const { data } = await api.post<AdminChatMessage>(
      `/admin/chat/${conversationId}/messages`,
      { content }
    );

    return data;
  }

  async sendAttachment(
    conversationId: number,
    file: File
  ): Promise<AdminChatMessage> {
    const formData = new FormData();
    formData.append("file", file);

    const { data } = await api.post<AdminChatMessage>(
      `/admin/chat/${conversationId}/attachments`,
      formData
    );

    return data;
  }

  async deleteForMe(
    messageId: number
  ): Promise<AdminChatDeleteResult> {
    const { data } = await api.delete<AdminChatDeleteResult>(
      `/admin/chat/messages/${messageId}/me`
    );

    return data;
  }

  async deleteForEveryone(
    messageId: number
  ): Promise<AdminChatDeleteResult> {
    const { data } = await api.delete<AdminChatDeleteResult>(
      `/admin/chat/messages/${messageId}/everyone`
    );

    return data;
  }

  connect(): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.disconnect();

    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("UNAUTHENTICATED");
    }

    const baseURL = import.meta.env.VITE_API_URL;

    if (!baseURL) {
      throw new Error("VITE_API_URL_NOT_CONFIGURED");
    }

    const socketURL = new URL(baseURL).origin;

    this.socket = io(socketURL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 10,
      timeout: 20000,
    });

    return this.socket;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  joinConversation(
    conversationId: number,
    callback?: (response: AdminChatSocketAck) => void
  ) {
    if (!this.socket?.connected) {
      callback?.({
        success: false,
        error: "SOCKET_NOT_CONNECTED",
      });
      return;
    }

    this.socket.emit(
      "admin-chat:join",
      { conversationId },
      callback
    );
  }

  leaveConversation(conversationId: number) {
    this.socket?.emit("admin-chat:leave", { conversationId });
  }

  sendMessage(
    conversationId: number,
    content: string,
    callback: (
      response: AdminChatSocketAck<AdminChatMessage>
    ) => void
  ) {
    if (!this.socket?.connected) {
      callback({
        success: false,
        error: "SOCKET_NOT_CONNECTED",
      });
      return;
    }

    this.socket.emit(
      "admin-chat:send",
      { conversationId, content },
      callback
    );
  }

  sendTyping(conversationId: number, isTyping: boolean) {
    if (!this.socket?.connected) return;

    this.socket.emit("admin-chat:typing", {
      conversationId,
      isTyping,
    });
  }

  onMessage(handler: MessageHandler) {
    this.socket?.on("admin-chat:message", handler);

    return () => {
      this.socket?.off("admin-chat:message", handler);
    };
  }

  onMessageDeleted(handler: MessageDeletedHandler) {
    this.socket?.on("admin-chat:message-deleted", handler);

    return () => {
      this.socket?.off("admin-chat:message-deleted", handler);
    };
  }

  onPresence(handler: PresenceHandler) {
    this.socket?.on("admin-chat:presence", handler);

    return () => {
      this.socket?.off("admin-chat:presence", handler);
    };
  }

  onPresenceUpdate(handler: PresenceUpdateHandler) {
    this.socket?.on("admin-chat:presence-update", handler);

    return () => {
      this.socket?.off("admin-chat:presence-update", handler);
    };
  }

  onTypingUpdate(handler: TypingHandler) {
    this.socket?.on("admin-chat:typing-update", handler);

    return () => {
      this.socket?.off("admin-chat:typing-update", handler);
    };
  }

  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const adminChatService = new AdminChatService();
