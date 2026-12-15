import { useState, useEffect, useId } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  X,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  Loader2,
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  User,
  Sparkles,
  Calendar,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/UserAvatar";
import {
  adminService,
  type AdminHostApplication,
} from "@/services/admin.service";
import { adminQueryKeys } from "@/lib/adminQueryKeys";
import { useSyncAdminHeader } from "@/hooks/useSyncAdminHeader";
import { Checkbox } from "@/components/ui/checkbox";
import { AdminBulkActionBar } from "@/components/admin/AdminBulkActionBar";
import { exportHostApplicationsCsv } from "@/lib/csvExport";
import { useDebouncedUrlSearch } from "@/hooks/useDebouncedUrlSearch";
import { useModalA11y } from "@/hooks/useModalA11y";

/* ─── status styles ──────────────────────────────────────── */
type Status = "pending" | "submitted" | "approved" | "rejected";

const STATUS_STYLES: Record<Status, string> = {
  pending: "text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/40",
  submitted: "text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/40",
  approved: "text-emerald-700 bg-emerald-50 dark:text-mint-300 dark:bg-mint-900/40",
  rejected: "text-red-600 bg-red-50 dark:text-red-300 dark:bg-red-950/40",
};
const DOT_STYLES: Record<Status, string> = {
  pending: "bg-amber-500",
  submitted: "bg-amber-500",
  approved: "bg-emerald-500",
  rejected: "bg-red-500",
};

/* ─── reject modal ───────────────────────────────────────── */
function RejectModal({
  onClose,
  onConfirm,
  loading,
}: {
  onClose: () => void;
  onConfirm: (reason: string) => void;
  loading?: boolean;
}) {
  const [category, setCategory] = useState("Insufficient Experience");
  const [note, setNote] = useState("");
  const titleId = useId();
  const descId = useId();
  const categoryId = useId();
  const noteId = useId();
  const dialogRef = useModalA11y<HTMLDivElement>({ onClose, closeDisabled: Boolean(loading) });

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="bg-white dark:bg-night-900 rounded-3xl w-full max-w-lg p-8 shadow-2xl outline-none"
      >
        <h3 id={titleId} className="font-headline font-extrabold text-xl text-primary mb-1">
          Reject Application
        </h3>
        <p id={descId} className="text-on-surface-variant text-sm mb-6">
          Provide a reason for rejection. The reason and your message are
          emailed to the applicant and shown on their application.
        </p>
        <div className="space-y-4 mb-6">
          <div>
            <label
              htmlFor={categoryId}
              className="block text-[9px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-2"
            >
              Reason Category
            </label>
            <select
              id={categoryId}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option>Insufficient Experience</option>
              <option>Identification Issues</option>
              <option>Invalid Credentials</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            {/* U-M2: this text is sent to the applicant, so it is not labelled "internal". */}
            <label
              htmlFor={noteId}
              className="block text-[9px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-2"
            >
              Message to applicant
            </label>
            <textarea
              id={noteId}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="Explain what was missing and how they can reapply..."
              className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
            <p className="mt-1.5 text-[11px] text-on-surface-variant">
              The applicant will see this message.
            </p>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl font-headline font-semibold text-sm text-on-surface-variant hover:bg-surface-container transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(`${category}${note.trim() ? ": " + note.trim() : ""}`)}
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-red-600 text-white font-headline font-bold text-sm shadow-md hover:opacity-90 transition-opacity flex items-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Confirm Rejection
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── photo viewer ───────────────────────────────────────── */
function PhotoLightbox({
  url,
  label,
  onClose,
}: {
  url: string;
  label: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useModalA11y<HTMLDivElement>({ onClose });
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={`Close ${label}`}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 border-0 cursor-default"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-full max-w-full flex-col items-end gap-2 outline-none"
      >
        <div className="flex w-full items-center justify-between gap-3">
          <h3 id={titleId} className="text-sm font-semibold text-white">
            {label}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${label}`}
            className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <img
          src={url}
          alt={label}
          className="max-w-full max-h-[80vh] rounded-xl"
        />
      </div>
    </div>
  );
}

function PhotoViewer({ url, label }: { url?: string; label: string }) {
  const [big, setBig] = useState(false);
  if (!url) {
    return (
      <div className="aspect-video bg-surface-container-high rounded-xl flex items-center justify-center">
        <div className="text-center">
          <FileText className="h-6 w-6 text-on-surface-variant mx-auto mb-1" />
          <p className="text-[10px] text-on-surface-variant font-medium">
            No file
          </p>
        </div>
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setBig(true)}
        aria-label={`Enlarge ${label}`}
        className="group relative block w-full aspect-video bg-surface-container rounded-xl overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <img
          src={url}
          alt={label}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <span className="absolute inset-0 bg-primary/20 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
          <ZoomIn className="h-5 w-5 text-white" aria-hidden="true" />
        </span>
        <span className="absolute bottom-2 left-2 text-[9px] bg-black/50 text-white px-2 py-0.5 rounded backdrop-blur-sm">
          {label}
        </span>
      </button>
      {big && <PhotoLightbox url={url} label={label} onClose={() => setBig(false)} />}
    </>
  );
}

/* ─── page ──────────────────────────────────────────────── */
type Tab = "pending" | "approved" | "rejected";

const PAGE_SIZE = 10;

export default function AdminHostApplications() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("pending");
  const [page, setPage] = useState(1);
  // U-M1: debounced, URL-synced search that never strips a trailing space mid-typing.
  const {
    searchInput,
    setSearchInput,
    search,
    searchNow: handleSearchImmediate,
  } = useDebouncedUrlSearch({ delay: 400, onChange: () => setPage(1) });
  const [selected, setSelected] = useState<AdminHostApplication | null>(null);
  const [showReject, setShowReject] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: adminQueryKeys.hostApplications({
      status: activeTab,
      page,
      search: search.trim(),
    }),
    queryFn: () =>
      adminService
        .getHostApplications({
          status: activeTab,
          page,
          limit: PAGE_SIZE,
          ...(search.trim() ? { search: search.trim() } : {}),
        })
        .then((r) => ({
          applications: r.data.data.applications,
          total: r.data.total,
          pages: r.data.pages,
          page: r.data.page,
          tabCounts: r.data.tabCounts ?? {
            pending: 0,
            approved: 0,
            rejected: 0,
          },
        })),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => adminService.approveHostApplication(id),
    onSuccess: () => {
      toast.success("Application approved");
      qc.invalidateQueries({ queryKey: adminQueryKeys.hostApplicationsPrefix });
      qc.invalidateQueries({ queryKey: adminQueryKeys.statsPrefix });
      qc.invalidateQueries({ queryKey: adminQueryKeys.activityFeedPrefix });
      qc.invalidateQueries({ queryKey: adminQueryKeys.auditLogsPrefix });
      setSelected(null);
    },
    onError: () => toast.error("Failed to approve application"),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminService.rejectHostApplication(id, reason),
    onSuccess: () => {
      toast.success("Application rejected");
      qc.invalidateQueries({ queryKey: adminQueryKeys.hostApplicationsPrefix });
      qc.invalidateQueries({ queryKey: adminQueryKeys.statsPrefix });
      qc.invalidateQueries({ queryKey: adminQueryKeys.activityFeedPrefix });
      qc.invalidateQueries({ queryKey: adminQueryKeys.auditLogsPrefix });
      setShowReject(false);
      setSelected(null);
    },
    onError: () => toast.error("Failed to reject application"),
  });

  const applications = data?.applications ?? [];
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;
  const currentPage = data?.page ?? page;

  const tabCounts = data?.tabCounts ?? {
    pending: 0,
    approved: 0,
    rejected: 0,
  };

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkOperating, setIsBulkOperating] = useState(false);
  const [showBulkReject, setShowBulkReject] = useState(false);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [page, activeTab, search]);

  const handleExportSelected = () => {
    const selectedApps = applications.filter((a) => selectedIds.has(a._id));
    if (selectedApps.length === 0) return;
    exportHostApplicationsCsv(selectedApps, "selected-applications");
    toast.success(`Exported ${selectedApps.length} applications to CSV`);
  };

  const handleExportAll = async () => {
    try {
      const res = await adminService.getHostApplications({
        status: activeTab,
        limit: 1000,
        search: search.trim() || undefined,
      });
      const allMatching = res.data.data.applications;
      if (!allMatching || allMatching.length === 0) {
        toast.error("No applications available to export");
        return;
      }
      exportHostApplicationsCsv(allMatching, `applications-${activeTab}`);
      toast.success(`Exported ${allMatching.length} applications to CSV`);
    } catch {
      toast.error("Failed to export applications");
    }
  };

  const handleBulkApprove = async () => {
    const targets = applications.filter(
      (a) =>
        selectedIds.has(a._id) &&
        (a.status === "pending" || a.status === "submitted"),
    );
    if (!targets.length) {
      toast.error("No pending applications selected to approve");
      return;
    }
    setIsBulkOperating(true);
    try {
      const results = await Promise.allSettled(
        targets.map((a) => adminService.approveHostApplication(a._id)),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.filter((r) => r.status === "rejected").length;
      if (succeeded > 0) {
        toast.success(
          `Approved ${succeeded} application${succeeded > 1 ? "s" : ""}`,
        );
        qc.invalidateQueries({
          queryKey: adminQueryKeys.hostApplicationsPrefix,
        });
        qc.invalidateQueries({ queryKey: adminQueryKeys.statsPrefix });
        qc.invalidateQueries({ queryKey: adminQueryKeys.activityFeedPrefix });
        qc.invalidateQueries({ queryKey: adminQueryKeys.auditLogsPrefix });
        setSelectedIds(new Set());
        setSelected(null);
      }
      if (failed > 0) {
        toast.error(`Failed to approve ${failed} application(s)`);
      }
    } finally {
      setIsBulkOperating(false);
    }
  };

  const handleBulkReject = async (reason: string) => {
    const targets = applications.filter(
      (a) =>
        selectedIds.has(a._id) &&
        (a.status === "pending" || a.status === "submitted"),
    );
    if (!targets.length) {
      toast.error("No pending applications selected to reject");
      return;
    }
    setIsBulkOperating(true);
    try {
      const results = await Promise.allSettled(
        targets.map((a) => adminService.rejectHostApplication(a._id, reason)),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.filter((r) => r.status === "rejected").length;
      if (succeeded > 0) {
        toast.success(
          `Rejected ${succeeded} application${succeeded > 1 ? "s" : ""}`,
        );
        qc.invalidateQueries({
          queryKey: adminQueryKeys.hostApplicationsPrefix,
        });
        qc.invalidateQueries({ queryKey: adminQueryKeys.statsPrefix });
        qc.invalidateQueries({ queryKey: adminQueryKeys.activityFeedPrefix });
        qc.invalidateQueries({ queryKey: adminQueryKeys.auditLogsPrefix });
        setSelectedIds(new Set());
        setShowBulkReject(false);
        setSelected(null);
      }
      if (failed > 0) {
        toast.error(`Failed to reject ${failed} application(s)`);
      }
    } finally {
      setIsBulkOperating(false);
    }
  };

  const tabs: { id: Tab; label: string }[] = [
    {
      id: "pending",
      label: `Pending (${isLoading && data == null ? "…" : tabCounts.pending})`,
    },
    {
      id: "approved",
      label: `Approved (${isLoading && data == null ? "…" : tabCounts.approved})`,
    },
    {
      id: "rejected",
      label: `Rejected (${isLoading && data == null ? "…" : tabCounts.rejected})`,
    },
  ];

  useSyncAdminHeader({
    searchPlaceholder: "Search applications...",
    searchValue: searchInput,
    onSearch: setSearchInput,
    onSearchImmediate: handleSearchImmediate,
  });

  return (
    <>
      <div className="flex flex-1 overflow-hidden">
        {/* ── Table panel ── */}
        <div className="flex-1 overflow-y-auto p-6 min-w-0">
          <div className="w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-headline font-extrabold text-2xl text-primary tracking-tight">
                  Host Applications
                </h2>
                <p className="text-on-surface-variant text-sm mt-0.5">
                  Review and manage host applicants
                </p>
              </div>
              <button
                type="button"
                disabled={applications.length === 0}
                onClick={handleExportAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-night-900 border border-outline-variant/20 hover:border-primary/40 text-xs font-semibold text-primary transition-all shadow-sm hover:shadow disabled:opacity-50 shrink-0 self-start sm:self-auto"
                title="Export applications to CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 mb-5 border-b border-outline-variant/20">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                    setSelected(null);
                  }}
                  className={`pb-3.5 text-sm font-headline font-semibold transition-all ${
                    activeTab === tab.id
                      ? "border-b-2 border-primary text-primary"
                      : "text-on-surface-variant hover:text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Table */}
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center gap-2 py-16 text-red-500">
                <AlertCircle className="h-8 w-8" />
                <p className="text-sm">Failed to load applications.</p>
              </div>
            ) : (
              <>
                <div
                  className="scrollbar-hide bg-white dark:bg-night-900 rounded-2xl shadow-sm border border-outline-variant/10"
                  style={{ overflowX: "auto", scrollbarWidth: "none" }}
                >
                  <table className="w-full min-w-[560px] text-left">
                    <thead className="bg-surface-container-low/60">
                      <tr>
                        <th className="px-5 py-3 w-10">
                          <Checkbox
                            checked={
                              applications.length > 0 &&
                              selectedIds.size === applications.length
                                ? true
                                : selectedIds.size > 0
                                  ? "indeterminate"
                                  : false
                            }
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedIds(
                                  new Set(applications.map((a) => a._id)),
                                );
                              } else {
                                setSelectedIds(new Set());
                              }
                            }}
                            aria-label="Select all applications on this page"
                          />
                        </th>
                        {[
                          "Applicant",
                          "Experience Types",
                          "Submitted",
                          "Status",
                          "",
                        ].map((h, i) => (
                          <th
                            key={i}
                            className={`px-5 py-3 text-[9px] font-bold uppercase tracking-widest text-on-surface-variant ${i === 4 ? "text-right" : ""}`}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/8">
                      {applications.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-12 text-center text-sm text-on-surface-variant"
                          >
                            No {activeTab} applications found
                            {search.trim() ? ". Try a different search." : "."}
                          </td>
                        </tr>
                      ) : (
                        applications.map((app) => {
                          const st = app.status as Status;
                          return (
                            <tr
                              key={app._id}
                              onClick={() => setSelected(app)}
                              className={`cursor-pointer transition-colors ${
                                selected?._id === app._id
                                  ? "bg-primary/5"
                                  : selectedIds.has(app._id)
                                    ? "bg-primary/5 dark:bg-mint-400/10"
                                    : "hover:bg-primary/3 dark:hover:bg-mint-400/5"
                              }`}
                            >
                              <td
                                className="px-5 py-4 w-10"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Checkbox
                                  checked={selectedIds.has(app._id)}
                                  onCheckedChange={(checked) => {
                                    setSelectedIds((prev) => {
                                      const next = new Set(prev);
                                      if (checked) next.add(app._id);
                                      else next.delete(app._id);
                                      return next;
                                    });
                                  }}
                                  aria-label={`Select ${app.user?.name || "applicant"}`}
                                />
                              </td>
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <UserAvatar
                                    loading="lazy"
                                    name={app.user?.name ?? "User"}
                                    photo={app.user?.photo}
                                    className="w-9 h-9 rounded-full bg-secondary-container"
                                    initialsClassName="text-xs text-on-secondary-container"
                                  />
                                  <div>
                                    <Link
                                      to={`/admin/users?search=${encodeURIComponent(
                                        app.user?.email || app.user?.name || "",
                                      )}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="font-headline font-semibold text-sm text-on-surface hover:text-primary transition-colors inline-flex items-center gap-1 group/usr"
                                      title="Open user in Admin Users"
                                    >
                                      <span>{app.user?.name}</span>
                                      <ExternalLink className="w-3 h-3 opacity-0 group-hover/usr:opacity-100 transition-opacity text-primary shrink-0" />
                                    </Link>
                                    <p className="text-[10px] text-on-surface-variant">
                                      {app.user?.email}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-1 flex-wrap">
                                  {(
                                    app.experienceDetails?.experienceTypes ?? []
                                  )
                                    .slice(0, 3)
                                    .map((t) => (
                                      <span
                                        key={t}
                                        className="px-2 py-0.5 bg-secondary-container text-on-secondary-container rounded-full text-[10px] font-bold whitespace-nowrap"
                                      >
                                        {t}
                                      </span>
                                    ))}
                                </div>
                              </td>
                              <td className="px-5 py-4 text-xs text-on-surface-variant whitespace-nowrap">
                                {new Date(app.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-5 py-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[st]}`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${DOT_STYLES[st]}`}
                                  />
                                  {st}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                <ChevronRight className="h-4 w-4 text-on-surface-variant inline" />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                {total > 0 && (
                  <div className="flex items-center justify-between gap-3 mt-4 text-xs text-on-surface-variant px-1">
                    <span>
                      {total} application{total === 1 ? "" : "s"}
                      {pages > 1 && ` · Page ${currentPage} of ${pages}`}
                    </span>
                    {pages > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={currentPage <= 1 || isLoading}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="p-1.5 rounded-lg border border-outline-variant/20 disabled:opacity-40 hover:bg-surface-container"
                          aria-label="Previous page"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={currentPage >= pages || isLoading}
                          onClick={() => setPage((p) => Math.min(pages, p + 1))}
                          className="p-1.5 rounded-lg border border-outline-variant/20 disabled:opacity-40 hover:bg-surface-container"
                          aria-label="Next page"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── Detail panel ── */}
        {selected ? (
          <aside className="w-[420px] shrink-0 border-l border-outline-variant/15 bg-white dark:bg-night-900 flex flex-col overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between p-5 pb-0">
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-full hover:bg-surface-container text-on-surface-variant transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              {(selected.status === "pending" ||
                selected.status === "submitted") && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowReject(true)}
                    disabled={approveMutation.isPending}
                    className="px-4 py-2 rounded-xl bg-surface text-red-600 font-headline font-bold text-xs hover:bg-red-50 transition-colors disabled:opacity-60"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => approveMutation.mutate(selected._id)}
                    disabled={approveMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white font-headline font-bold text-xs shadow-md hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center gap-1.5"
                  >
                    {approveMutation.isPending && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Approve
                  </button>
                </div>
              )}
              {selected.status === "approved" && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 dark:text-mint-300 dark:bg-mint-900/40 px-3 py-1.5 rounded-full">
                  <Check
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  Approved
                </span>
              )}
              {selected.status === "rejected" && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-full">
                  <X
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  Rejected
                </span>
              )}
            </div>

            {/* Profile hero */}
            <div className="flex flex-col items-center pt-6 pb-6 px-6">
              <UserAvatar
                name={selected.user?.name ?? "User"}
                photo={selected.media?.personalPhoto}
                className="w-24 h-24 rounded-2xl bg-secondary-container shadow-lg mb-4"
                initialsClassName="text-4xl text-on-secondary-container font-black"
                imgClassName="w-full h-full object-cover"
              />
              <h3 className="font-headline font-extrabold text-xl text-primary text-center">
                {selected.personalInfo?.fullName?.trim() || selected.user?.name}
              </h3>
              {selected.personalInfo?.fullName?.trim() &&
                selected.user?.name &&
                selected.personalInfo.fullName.trim() !==
                  selected.user.name && (
                  <p className="text-[10px] text-on-surface-variant mt-0.5 text-center">
                    Account name: {selected.user.name}
                  </p>
                )}
              <p className="text-xs text-on-surface-variant mt-1">
                {selected.user?.email}
              </p>
              {selected.personalInfo?.email &&
                selected.user?.email &&
                selected.personalInfo.email.toLowerCase() !==
                  selected.user.email.toLowerCase() && (
                  <p className="text-[10px] text-on-surface-variant">
                    Form email: {selected.personalInfo.email}
                  </p>
                )}
              {selected.submittedAt && (
                <p className="text-[10px] text-on-surface-variant mt-1">
                  Submitted {new Date(selected.submittedAt).toLocaleString()}
                </p>
              )}
              <div className="flex items-center gap-2 mt-2 flex-wrap justify-center">
                {selected.personalInfo?.cityRegion && (
                  <span className="text-on-tertiary-fixed-variant bg-tertiary-fixed px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide">
                    {selected.personalInfo.cityRegion}
                  </span>
                )}
              </div>

              {/* Cross-module 1-click drilldowns */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                <Link
                  to={`/admin/users?search=${encodeURIComponent(
                    selected.user?.email || selected.user?.name || "",
                  )}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-surface-container hover:bg-primary/10 hover:text-primary transition-colors text-on-surface-variant border border-outline-variant/30"
                  title="View user in Admin Users"
                >
                  <User className="w-3 h-3 text-primary" /> User
                </Link>
                <Link
                  to={`/admin/experiences?search=${encodeURIComponent(
                    selected.user?.name || selected.user?.email || "",
                  )}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-surface-container hover:bg-primary/10 hover:text-primary transition-colors text-on-surface-variant border border-outline-variant/30"
                  title="View host's experiences"
                >
                  <Sparkles className="w-3 h-3 text-primary" /> Experiences
                </Link>
                <Link
                  to={`/admin/bookings?search=${encodeURIComponent(
                    selected.user?.email || selected.user?.name || "",
                  )}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-surface-container hover:bg-primary/10 hover:text-primary transition-colors text-on-surface-variant border border-outline-variant/30"
                  title="View host's bookings"
                >
                  <Calendar className="w-3 h-3 text-primary" /> Bookings
                </Link>
                <Link
                  to={`/admin/payouts?search=${encodeURIComponent(
                    selected.user?.name || selected.user?.email || "",
                  )}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-surface-container hover:bg-primary/10 hover:text-primary transition-colors text-on-surface-variant border border-outline-variant/30"
                  title="View host's payouts"
                >
                  <Wallet className="w-3 h-3 text-primary" /> Payouts
                </Link>
              </div>
            </div>

            {/* Detail body */}
            <div className="px-6 pb-8 space-y-6">
              {/* Contact & address (full parity with host apply form step 1) */}
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-3">
                  Contact & location
                </p>
                <div className="bg-surface-container-low dark:bg-night-800/40 rounded-xl p-4 space-y-3 text-sm text-on-surface">
                  {selected.personalInfo?.phoneNumber ? (
                    <div>
                      <p className="text-[10px] text-on-surface-variant font-medium mb-0.5">
                        Phone
                      </p>
                      <p className="font-semibold tabular-nums">
                        {selected.personalInfo.phoneNumber}
                      </p>
                    </div>
                  ) : null}
                  {selected.personalInfo?.fullAddress?.trim() ? (
                    <div>
                      <p className="text-[10px] text-on-surface-variant font-medium mb-0.5">
                        Full address
                      </p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {selected.personalInfo.fullAddress.trim()}
                      </p>
                    </div>
                  ) : null}
                  {!selected.personalInfo?.phoneNumber &&
                    !selected.personalInfo?.fullAddress?.trim() && (
                      <p className="text-xs text-on-surface-variant">
                        No phone or address on file.
                      </p>
                    )}
                </div>
              </div>

              {/* Background */}
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-3">
                  Background
                </p>
                <div className="bg-surface-container-low rounded-xl p-4 space-y-4">
                  {selected.personalInfo?.aboutYou && (
                    <div>
                      <p className="text-[10px] text-on-surface-variant font-medium mb-1">
                        About you
                      </p>
                      <p className="text-sm leading-relaxed text-on-surface">
                        {selected.personalInfo.aboutYou}
                      </p>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(selected.personalInfo?.languagesSpoken?.length ?? 0) >
                      0 && (
                      <div>
                        <p className="text-[10px] text-on-surface-variant font-medium mb-1">
                          Languages
                        </p>
                        <p className="text-sm font-bold text-primary">
                          {selected.personalInfo!.languagesSpoken!.join(" · ")}
                        </p>
                      </div>
                    )}
                    {(selected.experienceDetails?.specialties?.length ?? 0) >
                      0 && (
                      <div>
                        <p className="text-[10px] text-on-surface-variant font-medium mb-1">
                          Specialties
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {selected.experienceDetails!.specialties!.map((s) => (
                            <span
                              key={s}
                              className="text-[10px] font-bold bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  {selected.experienceDetails?.experienceTypes &&
                    selected.experienceDetails.experienceTypes.length > 0 && (
                      <div>
                        <p className="text-[10px] text-on-surface-variant font-medium mb-1">
                          Experience types
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {selected.experienceDetails.experienceTypes.map(
                            (t) => (
                              <span
                                key={t}
                                className="text-[10px] font-bold bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full"
                              >
                                {t}
                              </span>
                            ),
                          )}
                        </div>
                      </div>
                    )}
                  {selected.experienceDetails?.previousExperience?.trim() ? (
                    <div>
                      <p className="text-[10px] text-on-surface-variant font-medium mb-1">
                        Previous experience
                      </p>
                      <p className="text-sm text-on-surface whitespace-pre-wrap">
                        {selected.experienceDetails.previousExperience}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* ID verification + portrait (matches form step 3) */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[9px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Identification & portrait
                  </p>
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <PhotoViewer
                    url={selected.media?.personalPhoto}
                    label="Profile portrait"
                  />
                  <PhotoViewer
                    url={selected.media?.nationalIdFront}
                    label="ID — front"
                  />
                  <PhotoViewer
                    url={selected.media?.nationalIdBack}
                    label="ID — back"
                  />
                </div>
              </div>

              {/* Rejection reason */}
              {selected.status === "rejected" && selected.rejectionReason && (
                <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-800/20">
                  <p className="text-xs font-bold text-red-600 mb-1">
                    Rejection Reason
                  </p>
                  <p className="text-sm text-on-surface-variant">
                    {selected.rejectionReason}
                  </p>
                </div>
              )}
            </div>
          </aside>
        ) : (
          <div className="w-[420px] shrink-0 border-l border-outline-variant/15 hidden lg:flex flex-col items-center justify-center text-center p-10 bg-surface-container-low/30">
            <FileText className="h-10 w-10 text-outline mb-4" />
            <p className="font-headline font-bold text-primary mb-1">
              No application selected
            </p>
            <p className="text-xs text-on-surface-variant">
              Click a row to review the applicant's details.
            </p>
          </div>
        )}
      </div>

      {/* Floating Bulk Actions Bar */}
      <AdminBulkActionBar
        selectedCount={selectedIds.size}
        onClearSelection={() => setSelectedIds(new Set())}
      >
        <button
          type="button"
          onClick={handleExportSelected}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Export (CSV)
        </button>
        {activeTab === "pending" && (
          <>
            <button
              type="button"
              disabled={isBulkOperating}
              onClick={handleBulkApprove}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/80 hover:bg-emerald-600 text-white font-medium text-xs transition-colors disabled:opacity-50"
            >
              {isBulkOperating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              Bulk Approve
            </button>
            <button
              type="button"
              disabled={isBulkOperating}
              onClick={() => setShowBulkReject(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600/80 hover:bg-red-600 text-white font-medium text-xs transition-colors disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" />
              Bulk Reject
            </button>
          </>
        )}
      </AdminBulkActionBar>

      {showBulkReject && (
        <RejectModal
          onClose={() => setShowBulkReject(false)}
          loading={isBulkOperating}
          onConfirm={handleBulkReject}
        />
      )}

      {showReject && selected && (
        <RejectModal
          onClose={() => setShowReject(false)}
          loading={rejectMutation.isPending}
          onConfirm={(reason) =>
            rejectMutation.mutate({ id: selected._id, reason })
          }
        />
      )}
    </>
  );
}
