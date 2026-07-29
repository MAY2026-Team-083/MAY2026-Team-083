import { useParams, Link } from "react-router-dom";
import { useProjectDetail } from "../hooks/useProjects";

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading } = useProjectDetail(Number(id));

  if (isLoading) {
    return <div className="p-12 text-center text-gray-400 text-sm">Loading project details...</div>;
  }

  if (!project) {
    return <div className="p-12 text-center text-gray-400 text-sm">Project not found.</div>;
  }

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-gray-500 font-semibold">
        <Link to="/projects" className="hover:text-blue-600">Projects</Link>
        <span>/</span>
        <span className="text-gray-900 font-bold">#PRJ-{project.projectId}</span>
      </nav>

      {/* Detail Card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-5">
          <div>
            <span className="text-xs font-mono font-bold text-blue-600">#PRJ-{project.projectId}</span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">{project.projectName}</h1>
            <p className="text-xs text-gray-500 mt-1">Origin Tender: #{project.tenderId} ({project.tenderTitle || "Procurement Notice"})</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-extrabold uppercase tracking-wide">
            {project.status}
          </span>
        </div>

        {/* Progress bar card */}
        <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold text-blue-900">
            <span>Overall Execution Completion</span>
            <span>{project.progressPercentage}%</span>
          </div>
          <div className="h-3 bg-blue-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-500"
              style={{ width: `${project.progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">DEPARTMENT</p>
            <p className="text-sm font-bold text-gray-900 mt-1">{project.departmentName || "Public Works"}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">EXECUTION TEAM</p>
            <p className="text-sm font-bold text-gray-900 mt-1">{project.teamName || "Primary Provider"}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">TARGET COMPLETION</p>
            <p className="text-sm font-bold text-gray-800 mt-1">
              {project.targetCompletionDate ? new Date(project.targetCompletionDate).toLocaleDateString("en-IN") : "N/A"}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-100 flex justify-end">
          <Link
            to="/projects"
            className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            ← Back to Projects
          </Link>
        </div>
      </div>
    </div>
  );
}
