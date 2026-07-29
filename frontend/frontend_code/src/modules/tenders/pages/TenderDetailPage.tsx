import { useParams, Link } from "react-router-dom";
import { useTenderDetail } from "../hooks/useTenders";

export function TenderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: tender, isLoading } = useTenderDetail(Number(id));

  if (isLoading) {
    return <div className="p-12 text-center text-gray-400 text-sm">Loading tender details...</div>;
  }

  if (!tender) {
    return <div className="p-12 text-center text-gray-400 text-sm">Tender not found.</div>;
  }

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-gray-500 font-semibold">
        <Link to="/tenders" className="hover:text-blue-600">Tenders</Link>
        <span>/</span>
        <span className="text-gray-900 font-bold">#TND-{tender.tenderId}</span>
      </nav>

      {/* Main Detail Card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-5">
          <div>
            <span className="text-xs font-mono font-bold text-blue-600">#TND-{tender.tenderId}</span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">{tender.title}</h1>
            <p className="text-xs text-gray-500 mt-1">Created by {tender.createdByName || "Officer"} • {tender.departmentName}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-extrabold uppercase tracking-wide">
            {tender.status}
          </span>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">ESTIMATED BUDGET</p>
            <p className="text-xl font-black text-gray-900 mt-1">₹{(tender.budgetAmount || 0).toLocaleString("en-IN")}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">PUBLISH DATE</p>
            <p className="text-sm font-bold text-gray-800 mt-1">
              {tender.publishDate ? new Date(tender.publishDate).toLocaleDateString("en-IN") : "N/A"}
            </p>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">CLOSING DATE</p>
            <p className="text-sm font-bold text-gray-800 mt-1">
              {tender.closingDate ? new Date(tender.closingDate).toLocaleDateString("en-IN") : "N/A"}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold text-gray-900">Procurement Overview</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            This tender represents an official municipal procurement request for civic infrastructure
            development. Bidding contractors and internal execution teams submit compliance proposals
            prior to contract award.
          </p>
        </div>

        {/* Action button */}
        <div className="pt-4 border-t border-gray-100 flex justify-end">
          <Link
            to="/tenders"
            className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            ← Back to Tenders
          </Link>
        </div>
      </div>
    </div>
  );
}
