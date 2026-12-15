import { Link } from "react-router-dom";
import {
  CalendarCheck,
  Copy,
  CreditCard,
  ExternalLink,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { hostInitials } from "@/components/admin-experiences/experienceAdminUtils";
import type { AdminExperience } from "@/services/admin.service";

export function AdminExperienceHostCard({ exp }: { exp: AdminExperience }) {
  const host = exp.host;
  if (!host) return null;
  const memberSince = host.createdAt
    ? new Date(host.createdAt).toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      })
    : null;

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  return (
    <div className="bg-white dark:bg-night-900 rounded-xl border border-outline-variant/20 dark:border-night-700 p-4 space-y-3">
      <div className="flex items-center gap-3">
        <Link
          to={`/admin/users?search=${encodeURIComponent(host.email)}`}
          className="shrink-0 hover:opacity-85 transition-opacity"
          title="Inspect host in Admin Users"
        >
          {host.photo ? (
            <img
              src={host.photo}
              alt={host.name}
              className="w-12 h-12 rounded-full object-cover border border-outline-variant/30 dark:border-night-700"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-primary/15 dark:bg-mint-400/20 text-primary dark:text-mint-400 text-sm font-bold flex items-center justify-center">
              {hostInitials(host.name ?? "")}
            </div>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to={`/admin/users?search=${encodeURIComponent(host.email)}`}
            className="text-sm font-headline font-bold text-on-surface dark:text-night-100 truncate hover:text-primary dark:hover:text-mint-400 hover:underline flex items-center gap-1 group"
            title="Inspect host in Admin Users"
          >
            <span className="truncate">{host.name}</span>
            <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-primary dark:text-mint-400" />
          </Link>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            {host.hostStatus && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  host.hostStatus === "approved"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-mint-900/30 dark:text-mint-400 dark:border-mint-800"
                    : host.hostStatus === "pending"
                      ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800"
                      : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-night-800 dark:text-night-300 dark:border-night-600"
                }`}
              >
                {String(host.hostStatus).charAt(0).toUpperCase() +
                  String(host.hostStatus).slice(1)}
              </span>
            )}
            {memberSince && (
              <span className="text-[11px] text-on-surface-variant dark:text-night-400">
                Host since {memberSince}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
        <Link
          to={`/admin/users?search=${encodeURIComponent(host.email)}`}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline px-2 py-1 rounded bg-surface-container-low hover:bg-surface-container dark:bg-night-800 dark:hover:bg-night-700 transition-colors"
          title="Inspect host in Admin Users"
        >
          <User className="h-3 w-3" /> Profile
        </Link>
        <Link
          to={`/admin/bookings?search=${encodeURIComponent(host.email)}`}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline px-2 py-1 rounded bg-surface-container-low hover:bg-surface-container dark:bg-night-800 dark:hover:bg-night-700 transition-colors"
          title="Search host bookings"
        >
          <CalendarCheck className="h-3 w-3" /> Bookings
        </Link>
        <Link
          to={`/admin/payouts?search=${encodeURIComponent(host.email)}`}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline px-2 py-1 rounded bg-surface-container-low hover:bg-surface-container dark:bg-night-800 dark:hover:bg-night-700 transition-colors"
          title="View host payouts"
        >
          <CreditCard className="h-3 w-3" /> Payouts
        </Link>
      </div>

      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => copyToClipboard(host.email, "Email")}
          className="w-full flex items-center gap-2 text-left text-xs text-on-surface-variant dark:text-night-300 hover:text-primary dark:hover:text-mint-400 transition-colors"
        >
          <Mail className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{host.email}</span>
          <Copy className="h-3 w-3 opacity-50 ml-auto shrink-0" />
        </button>
        {host.phone && (
          <button
            type="button"
            onClick={() => copyToClipboard(host.phone!, "Phone")}
            className="w-full flex items-center gap-2 text-left text-xs text-on-surface-variant dark:text-night-300 hover:text-primary dark:hover:text-mint-400 transition-colors"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{host.phone}</span>
            <Copy className="h-3 w-3 opacity-50 ml-auto shrink-0" />
          </button>
        )}
      </div>

      {host.hostStory && (
        <p className="text-xs text-on-surface-variant dark:text-night-400 leading-relaxed line-clamp-3 border-t border-outline-variant/10 dark:border-night-700 pt-3">
          {host.hostStory}
        </p>
      )}
    </div>
  );
}
