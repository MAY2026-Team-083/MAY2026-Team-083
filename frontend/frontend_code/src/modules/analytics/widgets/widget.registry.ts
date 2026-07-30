// ─────────────────────────────────────────────────────────────────────────────
// Widget Registry — Dynamic lookup and metadata for all BI widgets
// ─────────────────────────────────────────────────────────────────────────────
import { WIDGET_REGISTRY } from "../constants/analytics.constants";
import type { WidgetConfig, WidgetId } from "../types/analytics.types";

export function getWidgetConfig(id: WidgetId): WidgetConfig | undefined {
  return WIDGET_REGISTRY.find((w) => w.id === id);
}

export function getWidgetsByTab(tabId: string): WidgetConfig[] {
  return WIDGET_REGISTRY.filter((w) => w.defaultTab === tabId);
}

export function getWidgetsByCategory(category: WidgetConfig["category"]): WidgetConfig[] {
  return WIDGET_REGISTRY.filter((w) => w.category === category);
}
