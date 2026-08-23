import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { complaintsApi, type ListComplaintsParams } from "../api";

export function useUpdateComplaintWard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ identifier, wardId }: { identifier: string | number; wardId: number }) =>
      complaintsApi.updateComplaintWard(identifier, { wardId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}

export function useGenerateAiSummary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (identifier: string | number) => complaintsApi.generateAiSummary(identifier),
    onSuccess: (_, identifier) => {
      queryClient.invalidateQueries({ queryKey: ["complaint", String(identifier)] });
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}

export function useAnalyzeComplaint() {
  return useMutation({
    mutationFn: (formData: FormData) => complaintsApi.analyzeComplaint(formData),
  });
}

export function useCheckDuplicates() {
  return useMutation({
    mutationFn: (data: { categoryId: number; issueTypeId: number; latitude: number; longitude: number; title?: string; description?: string }) =>
      complaintsApi.checkDuplicates(data),
  });
}

export function useReinforceComplaint() {
  return useMutation({
    mutationFn: (data: { parentComplaintId: number; description?: string; latitude?: number; longitude?: number }) =>
      complaintsApi.reinforceComplaint(data),
  });
}

/** Filterable list of complaints — used by ComplaintListPage and dashboard recent-complaint tables. */
export function useRecentComplaints(params: ListComplaintsParams = { limit: 5 }) {
  return useQuery({
    queryKey: ["complaints", "recent", params],
    queryFn:  () => complaintsApi.list(params),
  });
}

export function useComplaintDashboardSummary() {
  return useQuery({
    queryKey: ["complaints", "dashboard-summary"],
    queryFn:  complaintsApi.dashboardSummary,
  });
}

export function useOfficerDashboardSummary() {
  return useQuery({
    queryKey: ["complaints", "officer-dashboard-summary"],
    queryFn:  complaintsApi.officerDashboardSummary,
  });
}

export function useOfficerComplaintVolume() {
  return useQuery({
    queryKey: ["analytics", "complaint-volume"],
    queryFn:  complaintsApi.getOfficerComplaintVolume,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: complaintsApi.getCategories,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export function useIssueTypes(categoryId?: number) {
  return useQuery({
    queryKey: ["categories", categoryId, "issue-types"],
    queryFn: () => complaintsApi.getIssueTypes(categoryId),
    staleTime: 5 * 60 * 1000,
    enabled: categoryId === undefined || (typeof categoryId === "number" && categoryId > 0),
  });
}

export function useWards() {
  return useQuery({
    queryKey: ["wards"],
    queryFn: complaintsApi.getWards,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export interface WeatherData {
  temperature: number;
  unit: string;
  condition: string;
  icon: string;
}

function parseWeatherCode(code: number): { condition: string; icon: string } {
  if (code === 0) return { condition: "Clear", icon: "☀️" };
  if (code >= 1 && code <= 3) return { condition: "Overcast", icon: "🌤️" };
  if (code === 45 || code === 48) return { condition: "Foggy", icon: "🌫️" };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { condition: "Rainy", icon: "🌧️" };
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return { condition: "Snowy", icon: "❄️" };
  if (code >= 95) return { condition: "Thunderstorm", icon: "🌩️" };
  return { condition: "Overcast", icon: "🌤️" };
}

export function useWeather(coords?: { latitude?: number; longitude?: number }) {
  const hasCoords = typeof coords?.latitude === "number" && typeof coords?.longitude === "number";

  return useQuery<WeatherData>({
    queryKey: ["weather", coords?.latitude, coords?.longitude],
    queryFn: async () => {
      if (!hasCoords) throw new Error("No device coordinates provided");
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${coords!.latitude}&longitude=${coords!.longitude}&current_weather=true`
      );
      if (!res.ok) throw new Error("Failed to fetch weather");
      const json = await res.json();
      const current = json.current_weather;
      const { condition, icon } = parseWeatherCode(current?.weathercode ?? 2);
      return {
        temperature: Math.round((current?.temperature ?? 0) * 10) / 10,
        unit: "°C",
        condition,
        icon,
      };
    },
    enabled: hasCoords,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
