import { http, HttpResponse } from "msw";
import { ProjectStatus } from "@/types/enums";
import type { Project } from "@/modules/projects/types";

const mockProjects: Project[] = [
  {
    projectId: 601,
    tenderId: 501,
    tenderTitle: "Zone West Smart Grid LED Retrofit Tender",
    executionTeamId: 10,
    teamName: "Apex InfraTech Solutions",
    departmentId: 1,
    departmentName: "Public Works & Roads",
    projectName: "Zone West Smart LED Grid Modernization Project",
    status: ProjectStatus.IN_PROGRESS,
    progressPercentage: 68,
    startDate: "2026-07-01T00:00:00Z",
    targetCompletionDate: "2026-11-30T00:00:00Z",
    createdAt: "2026-06-25T10:00:00Z",
  },
  {
    projectId: 602,
    tenderId: 503,
    tenderTitle: "Municipal Waste Collection Fleet Maintenance Tender",
    executionTeamId: 12,
    teamName: "CleanCity Logistics Ltd",
    departmentId: 2,
    departmentName: "Solid Waste Management",
    projectName: "Central Ward Waste Fleet Overhaul",
    status: ProjectStatus.PLANNED,
    progressPercentage: 15,
    startDate: "2026-08-01T00:00:00Z",
    targetCompletionDate: "2026-12-15T00:00:00Z",
    createdAt: "2026-07-05T14:30:00Z",
  },
  {
    projectId: 603,
    tenderId: 502,
    tenderTitle: "Central Ward Automated Water Pipeline & Desalination Tender",
    executionTeamId: 15,
    teamName: "HydroFlow Municipal Systems",
    departmentId: 3,
    departmentName: "Water Supply & Sewerage",
    projectName: "Central Ward High-Pressure Pipeline Replacement",
    status: ProjectStatus.IN_PROGRESS,
    progressPercentage: 42,
    startDate: "2026-06-20T00:00:00Z",
    targetCompletionDate: "2026-10-15T00:00:00Z",
    createdAt: "2026-06-15T11:00:00Z",
  },
  {
    projectId: 604,
    tenderId: 507,
    tenderTitle: "Cubbon Park Botanical Landscaping Tender",
    executionTeamId: 18,
    teamName: "GreenGrid Power Corp",
    departmentId: 4,
    departmentName: "Horticulture & Parks",
    projectName: "Cubbon Park Smart Drip Irrigation Network",
    status: ProjectStatus.COMPLETED,
    progressPercentage: 100,
    startDate: "2026-05-01T00:00:00Z",
    targetCompletionDate: "2026-07-15T00:00:00Z",
    createdAt: "2026-04-20T09:00:00Z",
  },
];

export const projectsHandlers = [
  http.get("*/api/v1/projects", () => {
    return HttpResponse.json(mockProjects);
  }),

  http.get("*/api/v1/projects/:id", ({ params }) => {
    const id = Number(params.id);
    const item = mockProjects.find((p) => p.projectId === id) || mockProjects[0];
    return HttpResponse.json(item);
  }),

  http.post("*/api/v1/projects", async ({ request }) => {
    const body = (await request.json()) as Partial<Project>;
    const newProject: Project = {
      projectId: mockProjects.length + 601,
      tenderId: body.tenderId || 501,
      tenderTitle: "Tender #" + (body.tenderId || 501),
      executionTeamId: body.executionTeamId || 10,
      teamName: "Primary Execution Provider",
      departmentId: body.departmentId || 1,
      departmentName: "Public Works & Roads",
      projectName: body.projectName || "New Infrastructure Project",
      status: ProjectStatus.PLANNED,
      progressPercentage: 0,
      startDate: new Date().toISOString(),
      targetCompletionDate: body.targetCompletionDate || new Date(Date.now() + 86400000 * 90).toISOString(),
      createdAt: new Date().toISOString(),
    };
    mockProjects.push(newProject);
    return HttpResponse.json(newProject, { status: 201 });
  }),
];
