export const CHAT_DRAFT_KEY = "brekverse-chat-draft";
export const CHAT_DRAFT_EVENT = "brekverse-chat-draft-change";

function notifyDraftChange() {
  window.dispatchEvent(new Event(CHAT_DRAFT_EVENT));
}

export function readChatDraft() {
  try {
    return window.localStorage.getItem(CHAT_DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

export function writeChatDraft(draft: string) {
  try {
    if (draft) {
      window.localStorage.setItem(CHAT_DRAFT_KEY, draft);
    } else {
      window.localStorage.removeItem(CHAT_DRAFT_KEY);
    }
  } catch {
    // Draf tetap ada di layar walau storage diblokir.
  }
  notifyDraftChange();
}

export function clearChatDraft() {
  try {
    window.localStorage.removeItem(CHAT_DRAFT_KEY);
  } catch {
    // Abaikan bila storage diblokir.
  }
  notifyDraftChange();
}
