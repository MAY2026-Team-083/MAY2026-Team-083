interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  return (
    <div className="flex items-center justify-between mt-4">
      <span className="text-body-sm text-on-surface-variant">
        Page {currentPage} of {totalPages || 1}
      </span>
      <div className="flex gap-2">
        <button 
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="px-3 py-1 rounded border border-outline-variant text-body-sm hover:bg-surface-variant disabled:opacity-50"
        >
          Previous
        </button>
        <button 
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="px-3 py-1 rounded border border-outline-variant text-body-sm hover:bg-surface-variant disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
