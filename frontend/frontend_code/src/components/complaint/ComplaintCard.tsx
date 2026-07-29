import React from "react";
import { Link } from "react-router-dom";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";
import { PriorityIndicator } from "./PriorityIndicator";

export interface ComplaintCardProps {
  id: string;
  docketNo?: string;
  title: string;
  category?: string;
  location?: string;
  status: string;
  priority?: string;
  createdAt: string;
  to?: string;
}

export const ComplaintCard: React.FC<ComplaintCardProps> = ({
  id,
  docketNo,
  title,
  category,
  location,
  status,
  priority,
  createdAt,
  to = `/complaints/${id}`,
}) => {
  return (
    <Link
      to={to}
      className="block p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-md hover:border-primary/40 transition-all space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold text-primary uppercase tracking-wider">
          {docketNo || `#${id}`}
        </span>
        <div className="flex items-center gap-2">
          {priority && <PriorityIndicator priority={priority} />}
          <ComplaintStatusBadge status={status} />
        </div>
      </div>

      <h3 className="text-title-sm font-bold text-on-surface line-clamp-1">{title}</h3>

      {category && (
        <p className="text-body-xs text-on-surface-variant font-medium">{category}</p>
      )}

      <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/30">
        {location && (
          <span className="flex items-center gap-1 line-clamp-1">
            <span className="material-symbols-outlined text-[14px]">location_on</span>
            {location}
          </span>
        )}
        <span>{createdAt}</span>
      </div>
    </Link>
  );
};
