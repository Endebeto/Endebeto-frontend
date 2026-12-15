import { useRef, useState } from "react";
import {
  Wallet,
  ArrowDownToLine,
  FileText,
  TrendingUp,
  Loader2,
  AlertTriangle,
  Clock,
  ArrowUpFromLine,
  TrendingDown,
  Search,
  Download,
  CheckCircle2,
} from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { WithdrawModal } from "@/components/host-wallet/WithdrawModal";
import { PayoutAccountCard } from "@/components/host-wallet/PayoutAccountCard";
import { WalletEarningRow } from "@/components/host-wallet/WalletEarningRow";
import { WalletWithdrawalRow } from "@/components/host-wallet/WalletWithdrawalRow";
import { WithdrawalsPager } from "@/components/host-wallet/WithdrawalsPager";
import { TaxInvoiceModal } from "@/components/tax-invoice/TaxInvoiceModal";
import { etb, fmtDate } from "@/components/host-wallet/walletFormatters";
import { useHostWallet } from "@/hooks/useHostWallet";

export default function HostWallet() {
  const [selectedInvoiceBookingId, setSelectedInvoiceBookingId] = useState<string | null>(null);
  const [payoutEditing, setPayoutEditing] = useState(false);
  const payoutSectionRef = useRef<HTMLElement>(null);
  const {
    user,
    refreshUser,
    walletActivityRef,
    wallet,
    walletLoading,
    earnings,
    earningsLoading,
    earningsPage,
    setEarningsPage,
    totalE,
    totalEPages,
    pendingWithdrawalsRows,
    pendingWithdrawalsTotal,
    pendingWithdrawalsPages,
    pendingWithdrawalsPage,
    setPendingWithdrawalsPage,
    historyWithdrawalsRows,
    historyWithdrawalsTotal,
    historyWithdrawalsPages,
    historyWithdrawalsPage,
    setHistoryWithdrawalsPage,
    search,
    setSearch,
    activeTab,
    setActiveTab,
    withdrawModalKey,
    setWithdrawModalKey,
    showWithdraw,
    setShowWithdraw,
    availableETB,
    canWithdraw,
    debtCents,
    hasDebt,
    cooldownActive,
    nextAvailableAt,
    hasPendingWithdrawal,
    totalWithdrawalsCount,
    withdrawalsLoading,
    legalHostName,
    invalidateAll,
    resetWithdrawalPaging,
    scrollToStatement,
    exportEarningsCSV,
    exportingStatement,
  } = useHostWallet();

  return (
    <>
      {showWithdraw && (
        <WithdrawModal
          key={withdrawModalKey}
          availableETB={availableETB}
          onChangeAccount={() => {
            setShowWithdraw(false);
            setPayoutEditing(true);
            requestAnimationFrame(() =>
              payoutSectionRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              }),
            );
          }}
          onClose={() => setShowWithdraw(false)}
          onWithdrawComplete={async () => {
            await refreshUser();
            invalidateAll();
          }}
        />
      )}

      <main className="p-10 max-w-[1440px]">
        <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
          <UserAvatar
            name={user?.name ?? "Host"}
            photo={user?.photo}
            className="h-14 w-14 rounded-full bg-primary text-white ring-2 ring-primary/20 dark:ring-mint-400/30"
            initialsClassName="text-lg text-white"
            imgClassName="h-full w-full object-cover"
            alt={user?.name ?? "Host"}
          />
          <div className="min-w-0">
            <h1 className="text-3xl font-headline font-extrabold text-primary dark:text-mint-400 tracking-tight">
              Host Wallet
            </h1>
            <p className="text-on-surface-variant dark:text-night-400 mt-1">
              Manage your earnings, payouts, and financial history.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
          <div className="lg:col-span-1 relative overflow-hidden bg-primary-container dark:bg-primary-container p-8 rounded-2xl text-white shadow-lg flex flex-col justify-between min-h-[220px]">
            <div
              className="absolute right-[-10%] bottom-[-20%] w-64 h-64 rounded-full blur-3xl pointer-events-none"
              style={{ background: "rgba(0,53,39,0.4)" }}
            />
            <div
              className="absolute right-[5%] top-[-10%]  w-32 h-32 rounded-full blur-2xl pointer-events-none"
              style={{ background: "rgba(76,99,89,0.2)" }}
            />

            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Wallet className="h-4 w-4 opacity-70" />
                <span className="text-white/70 font-semibold text-xs uppercase tracking-widest">
                  Available Balance
                </span>
              </div>
              {walletLoading ? (
                <div className="flex items-center gap-2 mt-3">
                  <Loader2 className="h-6 w-6 animate-spin text-white/60" />
                  <span className="text-white/60 text-sm">Loading…</span>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-5xl font-headline font-black tracking-tighter">
                      {etb(wallet?.availableBalanceCents ?? 0)}
                    </span>
                    <span className="text-xl font-bold opacity-60">ETB</span>
                  </div>
                  <p className="text-white/60 text-xs mt-2 flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Ready to withdraw — 15% platform fee already deducted
                  </p>
                  {(wallet?.totalEarnedCents ?? 0) > 0 && wallet ? (
                    <p className="text-white/40 text-[11px] mt-1">
                      Gross earned: ETB{" "}
                      {etb(wallet.totalEarnedCents + wallet.totalFeesCents)}{" "}
                      &nbsp;·&nbsp; Fee: ETB {etb(wallet.totalFeesCents)}
                    </p>
                  ) : null}
                </>
              )}
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3 mt-8">
              <button
                type="button"
                onClick={() => {
                  setWithdrawModalKey((k) => k + 1);
                  setShowWithdraw(true);
                }}
                disabled={!canWithdraw}
                className="px-7 py-3 bg-[#ffddb8] text-[#2a1700] font-bold rounded-xl hover:opacity-90 active:scale-95 transition-all flex items-center gap-2 text-sm shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowDownToLine className="h-4 w-4" />
                Withdraw Funds
              </button>
              <button
                type="button"
                onClick={scrollToStatement}
                className="px-6 py-3 border border-white/20 hover:bg-white/10 transition-colors rounded-xl font-bold text-sm flex items-center gap-2"
              >
                <FileText className="h-4 w-4 opacity-70" />
                View Statement
              </button>
            </div>
            <div className="relative z-10 mt-3 space-y-1">
              {hasDebt && (
                <p className="flex items-start gap-1.5 text-[11px] text-red-200 max-w-md leading-snug">
                  <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                  <span>
                    You owe <span className="font-semibold">ETB {etb(debtCents)}</span> from a
                    cancellation. It&apos;s taken automatically from your next earnings, and
                    withdrawals reopen once it&apos;s paid.
                  </span>
                </p>
              )}
              {cooldownActive && nextAvailableAt && (
                <p className="flex items-center gap-1.5 text-[11px] text-amber-300/90">
                  <Clock className="h-3 w-3 shrink-0" />
                  Next payout available:{" "}
                  <span className="font-semibold">
                    {nextAvailableAt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </p>
              )}
              {hasPendingWithdrawal && !cooldownActive && (
                <p className="flex items-center gap-1.5 text-[11px] text-blue-300/90">
                  <Loader2 className="h-3 w-3 shrink-0" />A payout request is
                  already in progress
                </p>
              )}
              {!cooldownActive && !hasPendingWithdrawal && !hasDebt && (
                <p className="text-white/50 text-[10px] max-w-md leading-snug">
                  You can start a new payout request at most{" "}
                  <span className="text-white/70 font-semibold">
                    once every 7 days
                  </span>
                  .
                </p>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-night-900 p-6 rounded-2xl shadow-sm border border-outline-variant/15 dark:border-night-700 border-l-4 border-l-amber-400 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                <span className="text-on-surface-variant dark:text-night-400 font-semibold text-xs uppercase tracking-widest">
                  Held Earnings
                </span>
              </div>
              {walletLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-amber-500 mt-2" />
              ) : (
                <div className="flex items-baseline gap-2 text-amber-600 dark:text-amber-400 mt-1">
                  <span className="text-3xl font-headline font-black tracking-tighter">
                    {etb(wallet?.heldEarningsCents ?? 0)}
                  </span>
                  <span className="text-base font-bold opacity-60">ETB</span>
                </div>
              )}
            </div>
            <p className="text-[11px] text-on-surface-variant dark:text-night-500 mt-4 leading-relaxed">
              Paid by guests — released to your available balance once the
              experience date passes.
            </p>
          </div>

          <div className="bg-white dark:bg-night-900 p-6 rounded-2xl shadow-sm border border-outline-variant/15 dark:border-night-700 border-l-4 border-l-blue-400 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <ArrowUpFromLine className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                <span className="text-on-surface-variant dark:text-night-400 font-semibold text-xs uppercase tracking-widest">
                  In Transit
                </span>
              </div>
              {walletLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-blue-500 mt-2" />
              ) : (
                <div className="flex items-baseline gap-2 text-blue-600 dark:text-blue-400 mt-1">
                  <span className="text-3xl font-headline font-black tracking-tighter">
                    {etb(wallet?.payoutInTransitCents ?? 0)}
                  </span>
                  <span className="text-base font-bold opacity-60">ETB</span>
                </div>
              )}
            </div>
            <p className="text-[11px] text-on-surface-variant dark:text-night-500 mt-4 leading-relaxed">
              Money for pending bank transfers — typically arrives in 3–5
              business days. Each request stays in your history.
            </p>
          </div>
        </div>

        <PayoutAccountCard
          sectionRef={payoutSectionRef}
          editing={payoutEditing}
          onEditingChange={setPayoutEditing}
          legalHostName={legalHostName}
        />

        <div
          ref={walletActivityRef}
          id="wallet-activity"
          className="scroll-mt-28 bg-white dark:bg-night-900 rounded-2xl shadow-sm border border-outline-variant/10 dark:border-night-700 overflow-hidden"
        >
          <div className="px-8 py-0 flex items-center justify-between border-b border-outline-variant/10 dark:border-night-700">
            <div className="flex">
              {(["earnings", "withdrawals"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-4 text-xs font-bold uppercase tracking-widest transition-colors border-b-2 ${
                    activeTab === tab
                      ? "border-primary text-primary dark:border-mint-400 dark:text-mint-400"
                      : "border-transparent text-on-surface-variant dark:text-night-400 hover:text-primary dark:hover:text-mint-400"
                  }`}
                >
                  {tab === "earnings" ? (
                    <span className="flex items-center gap-1.5">
                      <TrendingDown className="h-3.5 w-3.5" />
                      Earnings{" "}
                      {totalE > 0 && (
                        <span className="bg-primary/10 dark:bg-mint-900/40 text-primary dark:text-mint-400 rounded-full px-1.5 py-0.5 text-[9px]">
                          {totalE}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <ArrowUpFromLine className="h-3.5 w-3.5" />
                      Withdrawals{" "}
                      {totalWithdrawalsCount > 0 && (
                        <span className="bg-primary/10 dark:bg-mint-900/40 text-primary dark:text-mint-400 rounded-full px-1.5 py-0.5 text-[9px]">
                          {totalWithdrawalsCount}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === "earnings" && (
              <button
                type="button"
                onClick={() => void exportEarningsCSV()}
                disabled={earnings.length === 0 || exportingStatement}
                aria-busy={exportingStatement}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant/30 dark:border-night-700 bg-white dark:bg-night-800 text-xs font-semibold text-on-surface dark:text-night-100 hover:bg-surface-container-low dark:hover:bg-night-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                title="Download earnings ledger as CSV"
              >
                <Download className="h-3.5 w-3.5 text-primary dark:text-mint-400" />
                <span className="hidden sm:inline">Export Statement</span>
                <span className="sm:hidden">Export</span>
              </button>
            )}

            {activeTab === "withdrawals" && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-on-surface-variant dark:text-night-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    resetWithdrawalPaging();
                  }}
                  placeholder="Search withdrawals…"
                  className="pl-8 pr-3 py-1.5 bg-surface-container-low dark:bg-night-800 rounded-lg text-xs border-0 focus:outline-none focus:ring-2 focus:ring-primary/20 dark:text-night-100 placeholder:text-on-surface-variant/50 dark:placeholder:text-night-500 w-36 sm:w-48"
                />
              </div>
            )}
          </div>

          {activeTab === "earnings" && (
            <>
              {/* Mobile Earnings Cards */}
              <div className="md:hidden divide-y divide-outline-variant/10 dark:divide-night-800">
                {earningsLoading ? (
                  <div className="py-12 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary dark:text-mint-400 mx-auto" />
                  </div>
                ) : earnings.length === 0 ? (
                  <p className="px-6 py-8 text-center text-sm text-on-surface-variant dark:text-night-400">
                    No earnings yet — earnings appear here when guests book your experiences.
                  </p>
                ) : (
                  earnings.map((row) => (
                    <div key={row._id} className="p-4 space-y-2 bg-white dark:bg-night-900">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-on-surface-variant dark:text-night-400 font-medium">
                          {fmtDate(row.date)}
                        </span>
                        {row.status === "held" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 uppercase">
                            <Clock className="h-2.5 w-2.5" /> Held
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-secondary-container dark:bg-mint-900/40 text-on-secondary-fixed-variant dark:text-mint-400 uppercase">
                            <CheckCircle2 className="h-2.5 w-2.5" /> Released
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        {row.booking?.experience?.imageCover && (
                          <img
                            src={row.booking.experience.imageCover}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="w-8 h-8 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <p className="text-xs font-semibold text-on-surface dark:text-night-100 line-clamp-2">
                          {row.booking?.experience?.title ?? "Hosted Experience"}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-outline-variant/10 dark:border-night-800">
                        <span className="text-on-surface-variant dark:text-night-400">Gross: ETB {etb(row.grossCents)}</span>
                        <span className="text-error dark:text-red-400">Fee: −ETB {etb(row.feeCents)}</span>
                        <span className="font-bold text-primary dark:text-mint-400">Net: ETB {etb(row.netCents)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Earnings Table */}
              <div className="hidden md:block overflow-x-auto scrollbar-hide">
                <table className="w-full text-left min-w-[640px]">
                  <thead>
                    <tr className="bg-surface-container-low dark:bg-night-800 text-on-surface-variant dark:text-night-400 text-[10px] uppercase tracking-widest font-bold">
                      <th className="px-8 py-4">Date</th>
                      <th className="px-4 py-4 min-w-[200px]">Experience</th>
                      <th className="px-4 py-4">Gross</th>
                      <th className="px-4 py-4">Fee (15%)</th>
                      <th className="px-4 py-4">You Receive</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/10 dark:divide-night-800">
                    {earningsLoading ? (
                      <tr>
                        <td colSpan={7} className="px-8 py-12 text-center">
                          <Loader2 className="h-6 w-6 animate-spin text-primary dark:text-mint-400 mx-auto" />
                        </td>
                      </tr>
                    ) : earnings.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-8 py-12 text-center text-sm text-on-surface-variant dark:text-night-400"
                        >
                          No earnings yet — earnings appear here when guests
                          book your experiences.
                        </td>
                      </tr>
                    ) : (
                      earnings.map((row) => (
                        <WalletEarningRow
                          key={row._id}
                          row={row}
                          onViewInvoice={setSelectedInvoiceBookingId}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <WithdrawalsPager
                page={earningsPage}
                totalPages={totalEPages}
                total={totalE}
                onPageChange={setEarningsPage}
              />
            </>
          )}

          {activeTab === "withdrawals" && (
            <>
              <p className="px-8 py-3 text-[11px] text-on-surface-variant dark:text-night-500 border-b border-outline-variant/10 dark:border-night-700 leading-relaxed">
                Past and pending payouts are listed below.{" "}
                <span className="text-on-surface dark:text-night-400 font-medium">
                  You can start one new payout request every 7 days.
                </span>
              </p>

              {withdrawalsLoading ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="h-8 w-8 animate-spin text-primary dark:text-mint-400" />
                </div>
              ) : (
                <>
                  <div className="px-8 py-3 bg-amber-50/70 dark:bg-amber-950/25 border-b border-outline-variant/10 dark:border-night-800">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-amber-900 dark:text-amber-400">
                      Pending requests ({pendingWithdrawalsTotal})
                    </h3>
                    <p className="text-[10px] text-on-surface-variant dark:text-night-500 mt-0.5">
                      In queue for bank transfer
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-surface-container-low dark:bg-night-800 text-on-surface-variant dark:text-night-400 text-[10px] uppercase tracking-widest font-bold">
                          <th className="px-8 py-4">Date</th>
                          <th className="px-4 py-4">Reference</th>
                          <th className="px-4 py-4">Type</th>
                          <th className="px-4 py-4">Destination</th>
                          <th className="px-4 py-4">Amount</th>
                          <th className="px-4 py-4">Receipt</th>
                          <th className="px-8 py-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant/10 dark:divide-night-800">
                        {pendingWithdrawalsRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-8 py-8 text-center text-sm text-on-surface-variant dark:text-night-400"
                            >
                              {search
                                ? "No pending withdrawals match your search."
                                : "No pending withdrawals."}
                            </td>
                          </tr>
                        ) : (
                          pendingWithdrawalsRows.map((w) => (
                            <WalletWithdrawalRow key={w._id} w={w} />
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <WithdrawalsPager
                    page={pendingWithdrawalsPage}
                    totalPages={pendingWithdrawalsPages}
                    total={pendingWithdrawalsTotal}
                    onPageChange={setPendingWithdrawalsPage}
                  />

                  <div className="px-8 py-3 bg-surface-container-low/60 dark:bg-night-800/40 border-t border-b border-outline-variant/10 dark:border-night-800">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-primary dark:text-mint-400">
                      Withdrawal history ({historyWithdrawalsTotal})
                    </h3>
                    <p className="text-[10px] text-on-surface-variant dark:text-night-500 mt-0.5">
                      Paid, failed, or cancelled — permanent record
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-surface-container-low dark:bg-night-800 text-on-surface-variant dark:text-night-400 text-[10px] uppercase tracking-widest font-bold">
                          <th className="px-8 py-4">Date</th>
                          <th className="px-4 py-4">Reference</th>
                          <th className="px-4 py-4">Type</th>
                          <th className="px-4 py-4">Destination</th>
                          <th className="px-4 py-4">Amount</th>
                          <th className="px-4 py-4">Receipt</th>
                          <th className="px-8 py-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant/10 dark:divide-night-800">
                        {historyWithdrawalsRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-8 py-8 text-center text-sm text-on-surface-variant dark:text-night-400"
                            >
                              {search
                                ? "No past withdrawals match your search."
                                : "No completed withdrawals yet."}
                            </td>
                          </tr>
                        ) : (
                          historyWithdrawalsRows.map((w) => (
                            <WalletWithdrawalRow key={w._id} w={w} />
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <WithdrawalsPager
                    page={historyWithdrawalsPage}
                    totalPages={historyWithdrawalsPages}
                    total={historyWithdrawalsTotal}
                    onPageChange={setHistoryWithdrawalsPage}
                  />
                </>
              )}
            </>
          )}
        </div>
      </main>

      <TaxInvoiceModal
        bookingId={selectedInvoiceBookingId}
        isOpen={Boolean(selectedInvoiceBookingId)}
        onClose={() => setSelectedInvoiceBookingId(null)}
        viewerContext="host"
      />
    </>
  );
}
