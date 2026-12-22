import { getSupabase } from "@/lib/supabase/client";

// Semua panggilan browser lewat proxy same-origin Next.js agar tidak bergantung
// pada localhost atau CORS. Proxy meneruskan ke BACKEND_URL di server.
const API_BASE_URL = "/api/backend";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export type HealthStatus = {
  status: string;
  app_env: string;
  supabase_configured: boolean;
  ai_gateway_configured: boolean;
  ninerouter_configured: boolean;
  openrouter_configured: boolean;
  ai_model: string;
  langgraph_ready: boolean;
  integrations_connected: number;
};

export type AIGatewayProbe = {
  connected: boolean;
  provider: "openrouter" | "ninerouter" | null;
  model: string;
  message: string;
};

export type AIProvider = "openrouter" | "ninerouter";

export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskSource = "manual" | "document" | "calendar" | "agent";

export type TaskItem = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  course: string | null;
  due_at: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  source: TaskSource;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskCreatePayload = {
  title: string;
  description?: string | null;
  course?: string | null;
  due_at?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  source?: TaskSource;
};

export type TaskUpdatePayload = {
  title?: string;
  description?: string | null;
  course?: string | null;
  due_at?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
};

export type NoteItem = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  course: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type NoteCreatePayload = {
  title: string;
  content?: string;
  course?: string | null;
  tags?: string[];
};

export type NoteUpdatePayload = {
  title?: string;
  content?: string;
  course?: string | null;
  tags?: string[];
};

export type CalendarEventItem = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  location: string | null;
  source: "local" | "google_calendar" | "task" | "agent";
  external_event_id: string | null;
  task_id: string | null;
  created_at: string;
  updated_at: string;
};

export type CalendarEventCreatePayload = {
  title: string;
  description?: string | null;
  starts_at: string;
  ends_at: string;
  all_day?: boolean;
  location?: string | null;
  source?: "local" | "google_calendar" | "task" | "agent";
  task_id?: string | null;
};

export type CalendarEventUpdatePayload = {
  title?: string;
  description?: string | null;
  starts_at?: string;
  ends_at?: string;
  all_day?: boolean;
  location?: string | null;
  task_id?: string | null;
};

export type DocumentItem = {
  id: string;
  user_id: string;
  conversation_id: string | null;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  status: "uploaded" | "processing" | "ready" | "failed";
  extracted_text: string | null;
  summary: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type ConversationItem = {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type ChatMessageItem = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type AgentStepTrace = {
  stage: "understand" | "analyze" | "plan" | "execute" | "verify" | "report";
  status: "completed" | "awaiting_approval" | "failed" | "skipped";
  detail: string;
};

export type ApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "executed"
  | "failed"
  | "expired";

export type ApprovalItem = {
  id: string;
  user_id: string;
  conversation_id: string | null;
  action_type: string;
  tool_name: string;
  summary: string;
  payload: Record<string, unknown>;
  status: ApprovalStatus;
  result: Record<string, unknown> | null;
  error_message: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ChatTurnResponse = {
  user_message: ChatMessageItem;
  assistant_message: ChatMessageItem;
  trace: AgentStepTrace[];
  pending_approvals: ApprovalItem[];
  error: string | null;
};

export type ActivityLogItem = {
  id: string;
  user_id: string;
  category: string;
  action: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
};

export type DailyCompletionItem = {
  date: string;
  completed_count: number;
};

export type DashboardSummary = {
  active_tasks: number;
  due_in_7_days: number;
  completed_tasks: number;
  total_tasks: number;
  documents_processed: number;
  pending_approvals: number;
  streak_days: number;
  priority_breakdown: Record<string, number>;
  status_breakdown: Record<string, number>;
  last_7_days: DailyCompletionItem[];
  recent_activities: ActivityLogItem[];
  generated_at: string;
};

export async function getAccessToken(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new ApiError(
      0,
      "Tidak dapat memeriksa sesi akun. Coba masuk kembali.",
      "auth_session_error",
    );
  }
  return data.session?.access_token ?? null;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let detail = `Permintaan gagal (${response.status}).`;
  let code: string | undefined;
  try {
    const body = (await response.json()) as {
      detail?: unknown;
      code?: unknown;
    };
    if (typeof body.detail === "string" && body.detail.trim()) {
      detail = body.detail;
    } else if (Array.isArray(body.detail) && body.detail.length > 0) {
      const first = body.detail[0] as { msg?: unknown };
      if (typeof first?.msg === "string") detail = first.msg;
    }
    if (typeof body.code === "string") code = body.code;
  } catch {
    // Abaikan jika respons bukan JSON.
  }
  return new ApiError(response.status, detail, code);
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    requireAuth?: boolean;
    optionalAuth?: boolean;
  } = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    requireAuth = true,
    optionalAuth = false,
  } = options;
  const headers: Record<string, string> = {};

  if (requireAuth) {
    const token = await getAccessToken();
    if (!token) {
      throw new ApiError(401, "Masuk terlebih dahulu untuk mengakses data akun.");
    }
    headers.Authorization = `Bearer ${token}`;
  } else if (optionalAuth) {
    const token = await getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "Tidak dapat terhubung ke backend. Pastikan server FastAPI berjalan.",
      "network_error",
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function fetchBackendHealth(): Promise<HealthStatus> {
  return apiRequest<HealthStatus>("/health", { requireAuth: false });
}

export function probeAIGateway(): Promise<AIGatewayProbe> {
  return apiRequest<AIGatewayProbe>("/health/ai-gateway", {
    method: "POST",
    requireAuth: false,
  });
}

export function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiRequest<DashboardSummary>("/api/v1/dashboard/summary");
}

export function listTasks(status?: TaskStatus): Promise<TaskItem[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<TaskItem[]>(`/api/v1/tasks${query}`);
}

export function createTask(payload: TaskCreatePayload): Promise<TaskItem> {
  return apiRequest<TaskItem>("/api/v1/tasks", {
    method: "POST",
    body: payload,
  });
}

export function updateTask(
  taskId: string,
  payload: TaskUpdatePayload,
): Promise<TaskItem> {
  return apiRequest<TaskItem>(`/api/v1/tasks/${taskId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteTask(taskId: string): Promise<void> {
  return apiRequest<void>(`/api/v1/tasks/${taskId}`, { method: "DELETE" });
}

export function listNotes(q?: string): Promise<NoteItem[]> {
  const trimmed = q?.trim();
  const query = trimmed ? `?q=${encodeURIComponent(trimmed)}` : "";
  return apiRequest<NoteItem[]>(`/api/v1/notes${query}`);
}

export function createNote(payload: NoteCreatePayload): Promise<NoteItem> {
  return apiRequest<NoteItem>("/api/v1/notes", {
    method: "POST",
    body: payload,
  });
}

export function updateNote(
  noteId: string,
  payload: NoteUpdatePayload,
): Promise<NoteItem> {
  return apiRequest<NoteItem>(`/api/v1/notes/${noteId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteNote(noteId: string): Promise<void> {
  return apiRequest<void>(`/api/v1/notes/${noteId}`, { method: "DELETE" });
}

export function listCalendarEvents(
  from?: string,
  to?: string,
): Promise<CalendarEventItem[]> {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const qs = params.toString();
  return apiRequest<CalendarEventItem[]>(
    `/api/v1/calendar/events${qs ? `?${qs}` : ""}`,
  );
}

export function createCalendarEvent(
  payload: CalendarEventCreatePayload,
): Promise<CalendarEventItem> {
  return apiRequest<CalendarEventItem>("/api/v1/calendar/events", {
    method: "POST",
    body: payload,
  });
}

export function updateCalendarEvent(
  eventId: string,
  payload: CalendarEventUpdatePayload,
): Promise<CalendarEventItem> {
  return apiRequest<CalendarEventItem>(`/api/v1/calendar/events/${eventId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteCalendarEvent(eventId: string): Promise<void> {
  return apiRequest<void>(`/api/v1/calendar/events/${eventId}`, {
    method: "DELETE",
  });
}

export function listDocuments(): Promise<DocumentItem[]> {
  return apiRequest<DocumentItem[]>("/api/v1/documents");
}

export async function uploadDocument(
  file: File,
  conversationId?: string,
): Promise<DocumentItem> {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError(401, "Masuk terlebih dahulu untuk mengunggah dokumen.");
  }

  const formData = new FormData();
  formData.append("file", file);
  if (conversationId) {
    formData.append("conversation_id", conversationId);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/documents/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
  } catch {
    throw new ApiError(
      0,
      "Tidak dapat terhubung ke backend. Pastikan server FastAPI berjalan.",
      "network_error",
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return (await response.json()) as DocumentItem;
}

export function deleteDocument(documentId: string): Promise<void> {
  return apiRequest<void>(`/api/v1/documents/${documentId}`, {
    method: "DELETE",
  });
}

export function listConversations(): Promise<ConversationItem[]> {
  return apiRequest<ConversationItem[]>("/api/v1/conversations");
}

export function createConversation(
  title = "Chat baru",
): Promise<ConversationItem> {
  return apiRequest<ConversationItem>("/api/v1/conversations", {
    method: "POST",
    body: { title },
  });
}

export function listConversationMessages(
  conversationId: string,
): Promise<ChatMessageItem[]> {
  return apiRequest<ChatMessageItem[]>(
    `/api/v1/conversations/${conversationId}/messages`,
  );
}

export function sendConversationMessage(
  conversationId: string,
  content: string,
  documentIds: string[] = [],
  provider?: AIProvider,
): Promise<ChatTurnResponse> {
  return apiRequest<ChatTurnResponse>(
    `/api/v1/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: {
        content,
        document_ids: documentIds,
        ...(provider ? { provider } : {}),
      },
    },
  );
}

export function listApprovals(
  status?: ApprovalStatus,
  conversationId?: string,
): Promise<ApprovalItem[]> {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (conversationId) params.set("conversation_id", conversationId);
  const query = params.toString();
  return apiRequest<ApprovalItem[]>(
    `/api/v1/approvals${query ? `?${query}` : ""}`,
  );
}

export function decideApproval(
  approvalId: string,
  decision: "approve" | "reject",
): Promise<ApprovalItem> {
  return apiRequest<ApprovalItem>(`/api/v1/approvals/${approvalId}/decision`, {
    method: "POST",
    body: { decision },
  });
}

export type NotificationKind =
  | "task_due"
  | "task_overdue"
  | "event_reminder"
  | "system";

export type NotificationItem = {
  id: string;
  user_id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  entity_type: "task" | "calendar_event" | null;
  entity_id: string | null;
  due_at: string | null;
  read_at: string | null;
  created_at: string;
  updated_at: string;
};

export type NotificationPreferences = {
  user_id: string;
  browser_enabled: boolean;
  in_app_enabled: boolean;
  reminder_minutes: number;
  updated_at: string | null;
};

export type NotificationPreferencesPayload = {
  browser_enabled: boolean;
  in_app_enabled: boolean;
  reminder_minutes: number;
};

export type NotificationSyncResponse = {
  notifications: NotificationItem[];
  unread_count: number;
  checked_at: string;
};

export type IntegrationStatusItem = {
  id: string;
  name: string;
  available: boolean;
  connected: boolean;
  detail: string;
};

export function listNotifications(
  unreadOnly = false,
  limit = 50,
): Promise<NotificationItem[]> {
  const params = new URLSearchParams();
  if (unreadOnly) params.set("unread_only", "true");
  params.set("limit", String(limit));
  return apiRequest<NotificationItem[]>(
    `/api/v1/notifications?${params.toString()}`,
  );
}

export function syncNotifications(): Promise<NotificationSyncResponse> {
  return apiRequest<NotificationSyncResponse>("/api/v1/notifications/sync", {
    method: "POST",
  });
}

export function markNotificationRead(
  notificationId: string,
): Promise<NotificationItem> {
  return apiRequest<NotificationItem>(
    `/api/v1/notifications/${notificationId}/read`,
    { method: "PATCH" },
  );
}

export function markAllNotificationsRead(): Promise<{ updated: number }> {
  return apiRequest<{ updated: number }>("/api/v1/notifications/read-all", {
    method: "POST",
  });
}

export function deleteNotification(notificationId: string): Promise<void> {
  return apiRequest<void>(`/api/v1/notifications/${notificationId}`, {
    method: "DELETE",
  });
}

export function getNotificationPreferences(): Promise<NotificationPreferences> {
  return apiRequest<NotificationPreferences>(
    "/api/v1/notifications/preferences",
  );
}

export function saveNotificationPreferences(
  payload: NotificationPreferencesPayload,
): Promise<NotificationPreferences> {
  return apiRequest<NotificationPreferences>(
    "/api/v1/notifications/preferences",
    { method: "PUT", body: payload },
  );
}

export function fetchIntegrationsStatus(): Promise<{
  items: IntegrationStatusItem[];
}> {
  return apiRequest<{ items: IntegrationStatusItem[] }>(
    "/api/v1/integrations/status",
    { requireAuth: false, optionalAuth: true },
  );
}

export function connectIntegration(
  provider: string,
): Promise<{ authorize_url: string }> {
  return apiRequest<{ authorize_url: string }>(
    `/api/v1/integrations/${encodeURIComponent(provider)}/connect`,
    { method: "POST" },
  );
}

export function disconnectIntegration(provider: string): Promise<void> {
  return apiRequest<void>(
    `/api/v1/integrations/${encodeURIComponent(provider)}`,
    { method: "DELETE" },
  );
}
