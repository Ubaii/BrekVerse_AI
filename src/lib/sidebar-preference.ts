export const SIDEBAR_STORAGE_KEY = "sidebar-collapsed";
export const SIDEBAR_CHANGE_EVENT = "sidebar-preference-change";

export function readSidebarCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeSidebarCollapsed(collapsed: boolean) {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    // Preferensi tetap berlaku selama sesi walau storage diblokir.
  }
  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
}

export function subscribeSidebarPreference(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  };
}
