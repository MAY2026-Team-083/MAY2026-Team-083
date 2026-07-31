// ─────────────────────────────────────────────────────────────────────────────
// useDashboardLayout — localStorage layout manager for Dashboard Builder
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { DEFAULT_TAB_WIDGETS, TABS } from "../constants/analytics.constants";
import type { DashboardState, DashboardTab, WidgetId } from "../types/analytics.types";

const STORAGE_KEY = "civicsaathi_analytics_dashboard_v3";

function createDefaultState(): DashboardState {
  const tabs: DashboardTab[] = TABS.map((t) => ({
    tabId: t.id,
    tabName: t.label,
    isDefault: true,
    createdAt: new Date().toISOString(),
    widgets: (DEFAULT_TAB_WIDGETS[t.id] ?? []).map((w) => ({
      widgetId: w.widgetId,
      order: w.order,
      hidden: false,
      pinned: false,
      colSpan: w.colSpan,
    })),
  }));

  return {
    tabs,
    activeTabId: "overview",
    version: 3,
  };
}

export function useDashboardLayout() {
  const [state, setState] = useState<DashboardState>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.version === 3 && Array.isArray(parsed.tabs)) {
          return parsed;
        }
      }
    } catch {
      // fallback
    }
    return createDefaultState();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // quota or error ignored
    }
  }, [state]);

  const activeTab = state.tabs.find((t) => t.tabId === state.activeTabId) ?? state.tabs[0];

  const setActiveTab = useCallback((tabId: string) => {
    setState((prev) => ({ ...prev, activeTabId: tabId }));
  }, []);

  const addWidgetToTab = useCallback((tabId: string, widgetId: WidgetId) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.tabId !== tabId) return tab;
        if (tab.widgets.some((w) => w.widgetId === widgetId)) {
          // unhide if already exists
          return {
            ...tab,
            widgets: tab.widgets.map((w) => (w.widgetId === widgetId ? { ...w, hidden: false } : w)),
          };
        }
        return {
          ...tab,
          widgets: [
            ...tab.widgets,
            { widgetId, order: tab.widgets.length, hidden: false, pinned: false, colSpan: 2 },
          ],
        };
      }),
    }));
  }, []);

  const removeWidgetFromTab = useCallback((tabId: string, widgetId: string) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.tabId !== tabId) return tab;
        return {
          ...tab,
          widgets: tab.widgets.map((w) => (w.widgetId === widgetId ? { ...w, hidden: true } : w)),
        };
      }),
    }));
  }, []);

  const togglePinWidget = useCallback((tabId: string, widgetId: string) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.tabId !== tabId) return tab;
        return {
          ...tab,
          widgets: tab.widgets.map((w) => (w.widgetId === widgetId ? { ...w, pinned: !w.pinned } : w)),
        };
      }),
    }));
  }, []);

  const resizeWidget = useCallback((tabId: string, widgetId: string, colSpan: 1 | 2 | 3 | 4) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.tabId !== tabId) return tab;
        return {
          ...tab,
          widgets: tab.widgets.map((w) => (w.widgetId === widgetId ? { ...w, colSpan } : w)),
        };
      }),
    }));
  }, []);

  const resetLayout = useCallback(() => {
    const defaultState = createDefaultState();
    setState(defaultState);
  }, []);

  return {
    state,
    activeTab,
    setActiveTab,
    addWidgetToTab,
    removeWidgetFromTab,
    togglePinWidget,
    resizeWidget,
    resetLayout,
  };
}
