import { useEffect, useState, useId } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  Compass,
  CreditCard,
  ExternalLink,
  FileText,
  LockKeyhole,
  ShieldOff,
  X,
} from "lucide-react";
import { adminQueryKeys } from "@/lib/adminQueryKeys";
import {
  effectiveRole,
  formatUserDate,
  HOST_BADGE,
  loginMethodLabel,
  ROLE_BADGE,
} from "@/components/admin-users/adminUsersUtils";
import { UserAvatar } from "@/components/UserAvatar";
import { adminService, type AdminUser } from "@/services/admin.service";
import { useModalA11y } from "@/hooks/useModalA11y";
import { getFriendlyErrorMessage } from "@/lib/errors";

export function AdminUserDrawer({
  user,
  onClose,
}: {
  user: AdminUser;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [revealedAccount, setRevealedAccount] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);
  useEffect(() => setMounted(true), []);

  const { data: auditData, isLoading: auditLoading } = useQuery({
    queryKey: adminQueryKeys.auditLogs({ targetType: "User", targetId: user._id }),
    queryFn: async () => {
      const res = await adminService.getAuditLogs({
        targetType: "User",
        targetId: user._id,
        limit: 10,
      });
      return res.data?.data || [];
    },
    enabled: Boolean(user._id),
  });

  const titleId = useId();
  const dialogRef = useModalA11y<HTMLElement>({ onClose, active: mounted });
  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9990] flex pointer-events-auto">
      <button
        type="button"
        className="absolute inset-0 bg-black/20 backdrop-blur-sm border-0 cursor-default"
        aria-label="Close user details"
        onClick={onClose}
      />
      <aside
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-96 h-full ml-auto relative bg-white dark:bg-night-900 shadow-2xl flex flex-col overflow-y-auto outline-none">
        <div className="flex items-center justify-between p-5 border-b border-outline-variant/10">
          <h3 id={titleId} className="font-headline font-extrabold text-base text-primary">
            User Details
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full hover:bg-surface-container text-on-surface-variant transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-col items-center py-8 px-6 border-b border-outline-variant/10">
          <UserAvatar
            name={user.name}
            photo={user.photo}
            className="w-20 h-20 rounded-2xl bg-secondary-container shadow-md mb-4"
            initialsClassName="text-3xl text-on-secondary-container font-black"
            imgClassName="w-full h-full object-cover"
          />
          <p className="font-headline font-extrabold text-lg text-primary">
            {user.name}
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5">{user.email}</p>
          <div className="flex items-center gap-2 mt-3">
            <span
              className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${ROLE_BADGE[effectiveRole(user)] ?? ""}`}
            >
              {effectiveRole(user)}
            </span>
            {user.hostStatus && user.hostStatus !== "none" && (
              <span
                className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded ${HOST_BADGE[user.hostStatus] ?? ""}`}
              >
                {user.hostStatus}
              </span>
            )}
            {user.active === false && (
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-red-100 text-red-700">
                Suspended
              </span>
            )}
            {user.hostStatus === "approved" && user.hostListingSuspended && (
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                Listings on hold
              </span>
            )}
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          {user.hostPayoutAccountNumber && (
            <section className="rounded-xl border border-outline-variant/20 p-3 space-y-2">
              <p className="text-xs font-bold">Payout account</p>
              <p className="text-sm font-mono">{revealedAccount || user.hostPayoutAccountNumber}</p>
              {!revealedAccount && <button type="button" disabled={revealing} onClick={async () => {
                setRevealing(true); setRevealError(null);
                try { const result = await adminService.revealPayoutAccount(user._id); setRevealedAccount(result.data.data.accountNumber); }
                catch (error) { setRevealError(getFriendlyErrorMessage(error, "Could not reveal payout account.")); }
                finally { setRevealing(false); }
              }} className="text-xs font-semibold text-primary underline">{revealing ? "Loading…" : "Reveal"}</button>}
              <p className="text-[11px] text-on-surface-variant">Viewing the full number is logged.</p>
              {revealError && <p role="alert" className="text-xs text-red-600">{revealError}</p>}
            </section>
          )}
          {[
            { label: "Login method", value: loginMethodLabel(user) },
            { label: "Verified", value: user.isVerified ? "Yes" : "No" },
            {
              label: "Member Since",
              value: formatUserDate(user.createdAt, user._id),
            },
          ].map(({ label, value }) => (
            <div
              key={label}
              className="flex items-center justify-between py-2.5 border-b border-outline-variant/10 last:border-none"
            >
              <span className="text-xs text-on-surface-variant font-medium">
                {label}
              </span>
              <span className="text-xs font-bold text-on-surface">{value}</span>
            </div>
          ))}
        </div>

        {/* Quick Cross-Module Drilldowns */}
        <div className="px-6 py-4 border-t border-outline-variant/10 space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-2">
            Related Modules &amp; Records
          </p>
          <div className="space-y-1.5">
            <Link
              to={`/admin/bookings?search=${encodeURIComponent(user.email)}`}
              onClick={onClose}
              className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-primary transition-colors border border-outline-variant/10 group"
            >
              <div className="flex items-center gap-2.5">
                <CalendarCheck className="h-4 w-4 text-primary" />
                <span>View User Bookings</span>
              </div>
              <ExternalLink className="h-3 w-3 text-on-surface-variant group-hover:text-primary transition-colors" />
            </Link>

            {(user.role === "host" ||
              (user.hostStatus && user.hostStatus !== "none")) && (
              <>
                <Link
                  to={`/admin/experiences?search=${encodeURIComponent(user.name || user.email)}`}
                  onClick={onClose}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-primary transition-colors border border-outline-variant/10 group"
                >
                  <div className="flex items-center gap-2.5">
                    <Compass className="h-4 w-4 text-primary" />
                    <span>View Hosted Experiences</span>
                  </div>
                  <ExternalLink className="h-3 w-3 text-on-surface-variant group-hover:text-primary transition-colors" />
                </Link>

                <Link
                  to={`/admin/host-applications?search=${encodeURIComponent(user.email)}`}
                  onClick={onClose}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-primary transition-colors border border-outline-variant/10 group"
                >
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-primary" />
                    <span>View Host Application</span>
                  </div>
                  <ExternalLink className="h-3 w-3 text-on-surface-variant group-hover:text-primary transition-colors" />
                </Link>

                <Link
                  to={`/admin/payouts?search=${encodeURIComponent(user.name || user.email)}`}
                  onClick={onClose}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-primary transition-colors border border-outline-variant/10 group"
                >
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="h-4 w-4 text-primary" />
                    <span>View Payout Requests</span>
                  </div>
                  <ExternalLink className="h-3 w-3 text-on-surface-variant group-hover:text-primary transition-colors" />
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Audit Trail & Action History */}
        <div className="px-6 py-4 border-t border-outline-variant/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
              Audit &amp; Action History
            </p>
            {auditData && auditData.length > 0 && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 bg-surface-container rounded-full text-primary">
                {auditData.length}
              </span>
            )}
          </div>

          {auditLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-10 bg-surface-container rounded-xl" />
              <div className="h-10 bg-surface-container rounded-xl" />
            </div>
          ) : auditData && auditData.length > 0 ? (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {auditData.map((log) => {
                const actionLabel = log.action
                  .replace(/^user\./, "")
                  .replace(/_/g, " ");
                return (
                  <div
                    key={log._id}
                    className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/10 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-primary capitalize text-[11px]">
                        {actionLabel}
                      </span>
                      <span className="text-[10px] text-on-surface-variant">
                        {new Date(log.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[10px] text-on-surface-variant">
                      by <span className="font-semibold text-primary">{log.admin?.name || "Admin"}</span>
                    </p>
                    {log.details && typeof log.details.reason === "string" && (
                      <p className="text-[10px] italic text-on-surface-variant bg-surface-container px-2 py-0.5 rounded border border-outline-variant/10">
                        &ldquo;{log.details.reason}&rdquo;
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-on-surface-variant italic py-1">
              No administrative actions recorded for this user.
            </p>
          )}
        </div>

        {user.hostStatus === "approved" && user.hostListingSuspended && (
          <div className="px-6 pb-4">
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl p-4 space-y-2">
              <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                <LockKeyhole className="h-3.5 w-3.5" /> Host listing suspension
              </p>
              {user.hostListingSuspendedReason && (
                <p className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                  {user.hostListingSuspendedReason}
                </p>
              )}
              <p className="text-[11px] text-amber-900/80 dark:text-amber-200/80">
                {user.hostListingSuspendedAt
                  ? new Date(user.hostListingSuspendedAt).toLocaleString()
                  : "—"}
                {user.hostListingSuspendedBy?.name &&
                  ` · by ${user.hostListingSuspendedBy.name}`}
              </p>
            </div>
          </div>
        )}

        {user.active === false && (
          <div className="px-6 pb-6">
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 rounded-xl p-4 space-y-2">
              <p className="text-[11px] font-bold text-red-700 dark:text-red-400 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldOff className="h-3.5 w-3.5" /> Suspension details
              </p>
              {user.suspensionReason && (
                <p className="text-sm text-red-900 dark:text-red-100 leading-relaxed">
                  {user.suspensionReason}
                </p>
              )}
              <p className="text-[11px] text-red-800/80 dark:text-red-400/90">
                {user.suspendedAt
                  ? new Date(user.suspendedAt).toLocaleString()
                  : "Unknown date"}
                {user.suspendedBy?.name && ` · by ${user.suspendedBy.name}`}
              </p>
              {!user.suspensionReason && !user.suspendedAt && (
                <p className="text-[11px] text-red-800/80 dark:text-red-400/90">
                  Legacy suspension — no audit trail was captured.
                </p>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}
