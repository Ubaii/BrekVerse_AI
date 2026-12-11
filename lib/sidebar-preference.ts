const STORAGE_KEY = "sidebar-collapsed";
const CHANGE_EVENT = "sidebar-preference-change";

export function readSidebarCollapsed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeSidebarCollapsed(collapsed: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    // Preferensi tetap berlaku selama sesi walau storage diblokir.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeSidebarPreference(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}
