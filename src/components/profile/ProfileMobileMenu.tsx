import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  Bell,
  BookOpen,
  ChevronRight,
  Compass,
  LayoutDashboard,
  LogOut,
  Shield,
  User,
} from "lucide-react";
import { PROFILE_NAV_META, type ProfileTab } from "@/components/profile/profileUtils";
import { UserAvatar } from "@/components/UserAvatar";

const TAB_ICONS: Record<ProfileTab, ReactNode> = {
  personal: <User className="h-4 w-4" />,
  bookings: <BookOpen className="h-4 w-4" />,
  security: <Shield className="h-4 w-4" />,
  notifications: <Bell className="h-4 w-4" />,
};

export function ProfileMobileMenu({
  displayName,
  userEmail,
  userPhoto,
  isAdmin,
  isHost,
  onSelectTab,
  onSignOut,
}: {
  displayName: string;
  userEmail?: string;
  userPhoto?: string;
  isAdmin: boolean;
  isHost: boolean;
  onSelectTab: (t: ProfileTab) => void;
  onSignOut: () => void;
}) {
  return (
    <div className="px-4 pt-5 pb-10 space-y-4">
      <div className="rounded-[1.4rem] border border-[#e3e1d5] bg-white p-5 flex items-center gap-4 shadow-[0_12px_32px_rgba(49,53,38,0.06)] dark:border-white/10 dark:bg-night-900">
        <UserAvatar
          name={displayName || "User"}
          photo={userPhoto}
          className="w-14 h-14 rounded-2xl bg-[#eef0e7] border-2 border-white dark:border-white/10"
          initialsClassName="text-primary text-xl font-black"
          imgClassName="w-full h-full object-cover"
          alt=""
        />
        <div className="min-w-0">
          <p className="font-headline font-extrabold text-primary text-base truncate dark:text-night-100">
            {displayName}
          </p>
          <p className="text-on-surface-variant text-xs mt-0.5 dark:text-night-400">{userEmail}</p>
          <span className="inline-block mt-1.5 bg-[#f4e9de] text-[#8e4b2f] text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
            {isAdmin ? "Administrator" : isHost ? "Superhost" : "Traveler"}
          </span>
        </div>
      </div>

      <div className="rounded-[1.4rem] border border-[#e3e1d5] bg-white shadow-[0_12px_32px_rgba(49,53,38,0.06)] overflow-hidden dark:border-white/10 dark:bg-night-900">
        {PROFILE_NAV_META.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`flex items-center gap-3 w-full px-4 py-4 text-left transition-colors hover:bg-surface-container-low dark:hover:bg-night-700 ${
              i < PROFILE_NAV_META.length - 1
                ? "border-b border-[#eeede6] dark:border-night-700"
                : ""
            }`}
          >
            <div className="w-8 h-8 rounded-xl bg-[#eef0e7] dark:bg-white/10 flex items-center justify-center text-primary dark:text-mint-400 shrink-0">
              {TAB_ICONS[item.id]}
            </div>
            <span className="flex-1 font-headline font-semibold text-sm text-on-surface dark:text-night-100 flex items-center gap-1.5 flex-wrap">
              {item.label}
              {item.id === "notifications" && (
                <span className="text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400 bg-amber-100/90 dark:bg-amber-900/40 px-1.5 py-0.5 rounded-md">
                  Unavailable
                </span>
              )}
            </span>
            <ChevronRight className="h-4 w-4 text-on-surface-variant/40" />
          </button>
        ))}
      </div>

      {(isHost || isAdmin) && (
        <div className="rounded-[1.4rem] border border-[#e3e1d5] bg-white shadow-[0_12px_32px_rgba(49,53,38,0.06)] overflow-hidden dark:border-white/10 dark:bg-night-900">
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest px-4 pt-3 pb-1">
            Portals
          </p>
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-3 w-full px-4 py-4 transition-colors hover:bg-surface-container-low dark:hover:bg-night-700 border-t border-outline-variant/10 dark:border-night-700"
            >
              <div className="w-8 h-8 rounded-xl bg-[#f4e9de] dark:bg-amber-900/30 flex items-center justify-center text-[#a14f2e] dark:text-amber-400 shrink-0">
                <LayoutDashboard className="h-4 w-4" />
              </div>
              <span className="flex-1 font-headline font-semibold text-sm text-on-surface dark:text-night-100">
                Admin Dashboard
              </span>
              <ChevronRight className="h-4 w-4 text-on-surface-variant/40" />
            </Link>
          )}
          {isHost && !isAdmin && (
            <Link
              to="/host-dashboard"
              className="flex items-center gap-3 w-full px-4 py-4 transition-colors hover:bg-surface-container-low dark:hover:bg-night-700 border-t border-outline-variant/10 dark:border-night-700"
            >
              <div className="w-8 h-8 rounded-xl bg-[#eef0e7] dark:bg-mint-900/30 flex items-center justify-center text-primary dark:text-mint-400 shrink-0">
                <Compass className="h-4 w-4" />
              </div>
              <span className="flex-1 font-headline font-semibold text-sm text-on-surface dark:text-night-100">
                Host Dashboard
              </span>
              <ChevronRight className="h-4 w-4 text-on-surface-variant/40" />
            </Link>
          )}
        </div>
      )}

      <div className="rounded-[1.4rem] border border-[#e3e1d5] bg-white shadow-[0_12px_32px_rgba(49,53,38,0.06)] overflow-hidden dark:border-white/10 dark:bg-night-900">
        <button
          type="button"
          onClick={onSignOut}
          className="flex items-center gap-3 w-full px-4 py-4 text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900/10"
        >
          <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-500 shrink-0">
            <LogOut className="h-4 w-4" />
          </div>
          <span className="font-headline font-semibold text-sm">Sign Out</span>
        </button>
      </div>
    </div>
  );
}
