import type { WidgetConfig } from '../types/analytics.types';

// All widget configurations — the registry
export const WIDGET_REGISTRY: WidgetConfig[] = [
  { id: 'kpis',                  title: 'KPI Overview',            description: 'City-wide key performance indicators with sparklines and targets', icon: 'dashboard',        defaultColSpan: 4, defaultTab: 'overview',    category: 'kpi'        },
  { id: 'ai_insights',           title: 'AI Insights',             description: 'AI-generated governance insights and anomaly detection',           icon: 'auto_awesome',     defaultColSpan: 4, defaultTab: 'overview',    category: 'ai'         },
  { id: 'complaint_volume',      title: 'Complaint Volume',        description: 'Monthly complaint volume trends with YoY comparison',            icon: 'bar_chart',        defaultColSpan: 2, defaultTab: 'complaints',  category: 'complaints' },
  { id: 'category_distribution', title: 'Category Distribution',   description: 'Complaint distribution by category (Donut/Pie/Treemap)',         icon: 'donut_large',      defaultColSpan: 2, defaultTab: 'complaints',  category: 'complaints' },
  { id: 'department_performance',title: 'Department Performance',  description: 'Multi-metric department scorecard (Radar/Bar/Heatmap)',          icon: 'corporate_fare',   defaultColSpan: 2, defaultTab: 'complaints',  category: 'complaints' },
  { id: 'sla_gauge',             title: 'SLA Compliance',          description: 'City-wide SLA gauge with department breakdown',                  icon: 'speed',            defaultColSpan: 1, defaultTab: 'complaints',  category: 'complaints' },
  { id: 'resolution_trend',      title: 'Resolution Trend',        description: 'Average resolution time trend vs SLA target',                   icon: 'trending_down',    defaultColSpan: 2, defaultTab: 'complaints',  category: 'complaints' },
  { id: 'escalation_trend',      title: 'Escalation Monitor',      description: 'Monthly escalation volume vs resolutions',                      icon: 'warning',          defaultColSpan: 2, defaultTab: 'complaints',  category: 'complaints' },
  { id: 'vendor_leaderboard',    title: 'Vendor Leaderboard',      description: 'Vendor performance ranking by completion and SLA compliance',   icon: 'leaderboard',      defaultColSpan: 2, defaultTab: 'vendors',     category: 'vendors'    },
  { id: 'ward_heatmap',          title: 'Ward Heatmap',            description: 'Spatial distribution of complaints across wards',               icon: 'grid_view',        defaultColSpan: 2, defaultTab: 'maps',        category: 'maps'       },
  { id: 'ward_map',              title: 'Interactive Map',         description: 'Leaflet map with ward boundaries, clusters and heatmap',        icon: 'map',              defaultColSpan: 4, defaultTab: 'maps',        category: 'maps'       },
  { id: 'budget_waterfall',      title: 'Budget Analytics',        description: 'Department budget vs actuals waterfall chart',                  icon: 'waterfall_chart',  defaultColSpan: 2, defaultTab: 'finance',     category: 'finance'    },
  { id: 'revenue_area',          title: 'Revenue & Utilization',   description: 'Revenue, expenses and budget utilization trends',               icon: 'trending_up',      defaultColSpan: 2, defaultTab: 'finance',     category: 'finance'    },
  { id: 'forecast',              title: 'AI Forecast',             description: 'AI-powered complaint volume forecast with confidence bands',    icon: 'analytics',        defaultColSpan: 4, defaultTab: 'finance',     category: 'ai'         },
  { id: 'project_timeline',      title: 'Project Timeline',        description: 'Gantt-style municipal project timeline with milestones',        icon: 'timeline',         defaultColSpan: 4, defaultTab: 'projects',    category: 'projects'   },
  { id: 'compare_mode',          title: 'Compare Mode',            description: 'Side-by-side comparison of departments, wards, or vendors',     icon: 'compare',          defaultColSpan: 4, defaultTab: 'compare',     category: 'compare'    },
];

export const TABS = [
  { id: 'overview',    label: 'Overview',    icon: 'dashboard'       },
  { id: 'complaints',  label: 'Complaints',  icon: 'report_problem'  },
  { id: 'finance',     label: 'Finance',     icon: 'account_balance' },
  { id: 'projects',    label: 'Projects',    icon: 'construction'    },
  { id: 'vendors',     label: 'Vendors',     icon: 'groups'          },
  { id: 'maps',        label: 'Maps',        icon: 'map'             },
  { id: 'compare',     label: 'Compare',     icon: 'compare'         },
] as const;

export type TabId = typeof TABS[number]['id'];

export const CHART_COLORS = {
  blue:    '#3b82f6',
  indigo:  '#6366f1',
  purple:  '#a855f7',
  emerald: '#22c55e',
  teal:    '#14b8a6',
  amber:   '#f59e0b',
  orange:  '#f97316',
  red:     '#ef4444',
  rose:    '#f43f5e',
  slate:   '#64748b',
} as const;

export const COLORBLIND_PALETTE = [
  '#0077BB', '#33BBEE', '#009988', '#EE7733', '#CC3311', '#EE3377', '#BBBBBB',
] as const;

export const DEFAULT_TAB_WIDGETS: Record<string, Array<{ widgetId: string; order: number; colSpan: 1 | 2 | 3 | 4 }>> = {
  overview: [
    { widgetId: 'kpis',                  order: 0, colSpan: 4 },
    { widgetId: 'ai_insights',           order: 1, colSpan: 4 },
    { widgetId: 'complaint_volume',      order: 2, colSpan: 2 },
    { widgetId: 'department_performance',order: 3, colSpan: 2 },
  ],
  complaints: [
    { widgetId: 'complaint_volume',      order: 0, colSpan: 2 },
    { widgetId: 'category_distribution', order: 1, colSpan: 2 },
    { widgetId: 'department_performance',order: 2, colSpan: 2 },
    { widgetId: 'sla_gauge',             order: 3, colSpan: 1 },
    { widgetId: 'resolution_trend',      order: 4, colSpan: 2 },
    { widgetId: 'escalation_trend',      order: 5, colSpan: 2 },
  ],
  finance: [
    { widgetId: 'budget_waterfall',      order: 0, colSpan: 2 },
    { widgetId: 'revenue_area',          order: 1, colSpan: 2 },
    { widgetId: 'forecast',              order: 2, colSpan: 4 },
  ],
  projects: [
    { widgetId: 'project_timeline',      order: 0, colSpan: 4 },
  ],
  vendors: [
    { widgetId: 'vendor_leaderboard',    order: 0, colSpan: 2 },
    { widgetId: 'sla_gauge',             order: 1, colSpan: 2 },
  ],
  maps: [
    { widgetId: 'ward_map',              order: 0, colSpan: 4 },
    { widgetId: 'ward_heatmap',          order: 1, colSpan: 4 },
  ],
  compare: [
    { widgetId: 'compare_mode',          order: 0, colSpan: 4 },
  ],
};
