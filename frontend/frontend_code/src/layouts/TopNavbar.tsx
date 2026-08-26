import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";
import { Avatar, Dropdown, DropdownItem, ThemeToggle } from "@/components/ui";
import { useUnreadNotificationCount } from "@/modules/notifications";
import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";

interface SearchComplaintItem {
  id: number;
  docketNumber: string;
  title: string;
  status: string;
  priority?: string | null;
  ward?: string | null;
  type: "COMPLAINT";
  url: string;
}

interface SearchWorkOrderItem {
  id: number;
  workOrderNumber: string;
  title: string;
  status: string;
  contractorName?: string | null;
  type: "WORK_ORDER";
  url: string;
}

interface SearchDepartmentItem {
  id: number;
  departmentName: string;
  departmentCode: string;
  isActive: boolean;
  type: "DEPARTMENT";
  url: string;
}

interface GlobalSearchData {
  query: string;
  totalResults: number;
  complaints: SearchComplaintItem[];
  workOrders: SearchWorkOrderItem[];
  departments: SearchDepartmentItem[];
}

/** Top navigation bar — search with hotkey + theme toggle + notifications bell + user avatar */
export function TopNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GlobalSearchData | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Natively poll the unread notification count only when user is authenticated
  const { data: countData } = useUnreadNotificationCount({ enabled: !!user });
  const unreadCount = countData?.data?.count ?? (countData as any)?.count ?? 0;

  // Keyboard shortcut listener: Press "/" or "Cmd/Ctrl + K" to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsOpen(true);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside to close search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live debounced API search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      setSearchResults(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.get<Envelope<GlobalSearchData>>(`/search?q=${encodeURIComponent(trimmed)}`);
        setSearchResults(res.data.data);
      } catch (err) {
        console.error("Global search request failed:", err);
        setSearchResults(null);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelectResult = (url: string) => {
    setIsOpen(false);
    setQuery("");
    navigate(url);
  };

  return (
    <header className="h-16 flex-shrink-0 bg-surface/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-outline-variant/50 flex items-center px-4 sm:px-6 gap-4 z-40 transition-colors duration-200">
      {/* Search Bar with Keyboard Hotkey Hint & Live Dropdown Popup */}
      <div ref={searchContainerRef} className="flex-1 max-w-md relative">
        <div className="relative group">
          <span
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none group-focus-within:text-primary transition-colors"
            aria-hidden="true"
          >
            search
          </span>
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder="Search complaints, work orders, or departments..."
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim()) {
                const qStr = encodeURIComponent(query.trim());
                setIsOpen(false);
                if (user?.role === "CITIZEN") {
                  navigate(`/track?q=${qStr}`);
                } else {
                  navigate(`/complaints?search=${qStr}`);
                }
              }
            }}
            className="w-full pl-9 pr-14 py-2 text-body-sm bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-on-surface-variant/50"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearchResults(null);
                  searchInputRef.current?.focus();
                }}
                className="text-on-surface-variant/60 hover:text-on-surface p-1 rounded-full text-xs"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            ) : (
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold text-on-surface-variant/70 bg-surface-container dark:bg-slate-700 rounded border border-outline-variant/60 shadow-2xs pointer-events-none">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Live Search Results Popup */}
        {isOpen && query.trim().length >= 2 && (
          <div className="absolute left-0 right-0 top-full mt-2 bg-surface dark:bg-slate-900 border border-outline-variant/60 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-[480px] flex flex-col">
            {isSearching ? (
              <div className="p-6 text-center text-body-sm text-on-surface-variant flex items-center justify-center gap-2">
                <span className="animate-spin material-symbols-outlined text-[20px] text-primary">sync</span>
                Searching across database...
              </div>
            ) : !searchResults || searchResults.totalResults === 0 ? (
              <div className="p-6 text-center text-body-sm text-on-surface-variant">
                No complaints, work orders, or departments match &quot;<span className="font-bold text-on-surface">{query}</span>&quot;.
              </div>
            ) : (
              <div className="overflow-y-auto p-2 space-y-3 divide-y divide-outline-variant/30 text-left">
                {/* 1. Complaints Category */}
                {searchResults.complaints.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[14px]">assignment</span>
                      Complaints ({searchResults.complaints.length})
                    </p>
                    {searchResults.complaints.map((item) => (
                      <button
                        key={`c-${item.id}`}
                        type="button"
                        onClick={() => handleSelectResult(item.url)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-surface-container-high dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between group"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-body-sm font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                            #{item.docketNumber} &bull; {item.title}
                          </p>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {item.ward ? `Ward: ${item.ward}` : "Citywide"}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200 shrink-0">
                          {item.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* 2. Work Orders Category */}
                {searchResults.workOrders.length > 0 && (
                  <div className="space-y-1 pt-2">
                    <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[14px]">handyman</span>
                      Work Orders ({searchResults.workOrders.length})
                    </p>
                    {searchResults.workOrders.map((item) => (
                      <button
                        key={`wo-${item.id}`}
                        type="button"
                        onClick={() => handleSelectResult(item.url)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-surface-container-high dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between group"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-body-sm font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                            {item.workOrderNumber} &bull; {item.title}
                          </p>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {item.contractorName ? `Contractor: ${item.contractorName}` : "Unassigned Contractor"}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 shrink-0">
                          {item.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* 3. Departments Category */}
                {searchResults.departments.length > 0 && (
                  <div className="space-y-1 pt-2">
                    <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[14px]">corporate_fare</span>
                      Departments ({searchResults.departments.length})
                    </p>
                    {searchResults.departments.map((item) => (
                      <button
                        key={`dept-${item.id}`}
                        type="button"
                        onClick={() => handleSelectResult(item.url)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-surface-container-high dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between group"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-body-sm font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                            {item.departmentName} ({item.departmentCode})
                          </p>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {item.isActive ? "Active Governance Module" : "Inactive"}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 shrink-0">
                          DEPT
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>


      {/* Right Controls */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notification bell - only for authenticated users */}
        {user && (
          <div className="relative flex items-center">
            <button
              className="relative p-2.5 rounded-xl hover:bg-surface-container-high dark:hover:bg-slate-800 transition-all focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface-variant hover:text-on-surface active:scale-95"
              onClick={() => navigate("/notifications")}
              aria-label="Notifications"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              {unreadCount > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 px-1.5 min-w-[18px] h-[18px] bg-red-600 dark:bg-rose-600 text-white font-black text-[10px] flex items-center justify-center rounded-full shadow-md border-2 border-surface dark:border-slate-900 leading-none z-10"
                >
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
          </div>
        )}

        {/* User Avatar & Menu Dropdown */}
        {user && (
          <Dropdown
            trigger={
              <button className="flex items-center gap-2.5 focus:outline-none p-1 rounded-full hover:ring-2 hover:ring-primary/30 transition-all select-none">
                <Avatar name={user.fullName ?? "User"} size="sm" />
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant hidden sm:inline-block">
                  expand_more
                </span>
              </button>
            }
          >
            <div className="px-4 py-3 border-b border-outline-variant/40">
              <p className="text-body-md font-bold text-on-surface truncate">{user.fullName ?? "User"}</p>
              <p className="text-xs text-on-surface-variant truncate">{user.email ?? ""}</p>
              <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200">
                {user.role ? user.role.replace(/_/g, " ") : "Citizen"}
              </span>
            </div>
            <DropdownItem onClick={() => navigate(ROUTES.PROFILE)}>
              <span className="material-symbols-outlined text-[18px] mr-2.5 text-primary">person</span>
              My Profile
            </DropdownItem>
            <div className="border-t border-outline-variant/40 my-1" />
            <DropdownItem onClick={logout} className="text-error hover:text-error hover:bg-error-container/20">
              <span className="material-symbols-outlined text-[18px] mr-2.5">logout</span>
              Logout
            </DropdownItem>
          </Dropdown>
        )}
      </div>
    </header>
  );
}
