// Module-level singleton — one tab ID per browser tab, shared across all channel hooks.
// sessionStorage is tab-scoped (survives refreshes within same tab, not shared with other tabs),
// making it the correct storage for a stable cross-hook tab identity.
let _tabId: string | null = null;

export function getTabId(): string {
  if (typeof window === 'undefined') return '';

  if (_tabId) return _tabId;

  const key = '__rzq_tab_id__';
  _tabId = sessionStorage.getItem(key);
  if (!_tabId) {
    _tabId = crypto.randomUUID();
    sessionStorage.setItem(key, _tabId);
  }
  return _tabId;
}
