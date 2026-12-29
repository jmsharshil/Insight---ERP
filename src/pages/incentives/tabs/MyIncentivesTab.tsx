import { useCallback, useEffect, useState } from "react";
import { Calendar, Clock, Award, CheckCircle2, XCircle, Wallet, RefreshCw, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { incentiveService } from "@/service/incentiveService";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import type { IncentiveEntryStatus, MyIncentivesData } from "@/types/incentives";
import { ENTRY_STATUS_META, extractApiError, formatINR } from "../components/incentiveUtils";

export default function MyIncentivesTab() {
  const toast = useToast();
  const { user } = useAuth();

  const storageKey = getFilterStorageKey("incentives_my", user?.id);
  const persistedFilters = loadPersistedFilters(storageKey, {
    statusFilter: "all",
  });

  const [data, setData] = useState<MyIncentivesData | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>(persistedFilters.statusFilter);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    savePersistedFilters(storageKey, { statusFilter });
  }, [storageKey, statusFilter]);

  const loadMyIncentives = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incentiveService.getMyIncentives(
        statusFilter !== "all" ? { status: statusFilter } : undefined
      );
      setData(res);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load your incentives."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadMyIncentives();
  }, [loadMyIncentives]);

  const summary = data?.summary;
  const entries = data?.entries || [];

  return (
    <div className="space-y-6">
      {/* Joining Date & Active 13th-Month Annual Cycle Banner */}
      <Card className="border-primary/25 bg-gradient-to-r from-amber-50/60 via-background to-background">
        <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Calendar className="w-4 h-4 text-primary" />
              Annual Incentive Cycle (13th-Month Salary Payout)
            </div>
            <p className="text-xs text-muted-foreground">
              Joining Date:{" "}
              <strong className="text-foreground">
                {data?.joining_date || "Not configured (contact HR / Admin)"}
              </strong>
              {data?.current_cycle && (
                <>
                  {" · "}Current Cycle:{" "}
                  <strong className="text-foreground">
                    {data.current_cycle.cycle_start_date} to {data.current_cycle.cycle_end_date}
                  </strong>
                </>
              )}
            </p>
          </div>
          {data?.current_cycle && (
            <div className="px-4 py-2 rounded-xl bg-primary/15 border border-primary/30 text-right">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground block">
                Next 13th-Month Payout
              </span>
              <span className="text-base font-bold text-foreground">
                {data.current_cycle.payout_label}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status Totals */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {(
          [
            { key: "pending_approval", title: "Pending Approval", icon: Clock, color: "text-amber-600" },
            { key: "approved", title: "Approved (Scheduled)", icon: CheckCircle2, color: "text-blue-600" },
            { key: "payable", title: "Payable in Payslip", icon: Wallet, color: "text-purple-600" },
            { key: "paid", title: "Paid / Disbursed", icon: Award, color: "text-emerald-600" },
            { key: "rejected", title: "Rejected", icon: XCircle, color: "text-red-600" },
          ] as const
        ).map(({ key, title, icon: Icon, color }) => {
          const item = summary?.[key];
          return (
            <Card key={key}>
              <CardContent className="p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{title}</span>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
                <div className="text-xl font-bold font-mono text-foreground">
                  {formatINR(item?.amount || 0)}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {item?.count ?? 0} entry(s)
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filter & Entries Table */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <CardTitle className="text-base">My Incentive Entries</CardTitle>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48 h-9 text-xs">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {(Object.keys(ENTRY_STATUS_META) as IncentiveEntryStatus[]).map((st) => (
                  <SelectItem key={st} value={st}>
                    {ENTRY_STATUS_META[st].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={loadMyIncentives} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading incentives...</div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No incentive entries found for the selected filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">Earned Date</th>
                    <th className="py-2.5 pr-4">Student & Admission</th>
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5 pr-4">Role / Split</th>
                    <th className="py-2.5 pr-4">Payout Cycle</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {entries.map((entry) => {
                    const meta = ENTRY_STATUS_META[entry.status];
                    return (
                      <tr key={entry.id} className="hover:bg-muted/30">
                        <td className="py-3 pr-4 whitespace-nowrap text-xs font-mono">
                          {entry.earned_date}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-foreground">{entry.student_name}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {entry.admission_number || entry.admission_code || "—"}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-foreground">{entry.source_name}</div>
                          {(entry.school_name || entry.school_name_manual) && (
                            <div className="text-xs text-muted-foreground">
                              {entry.school_name || entry.school_name_manual}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          <span className="font-medium">{entry.role_type_display}</span>
                          <span className="text-muted-foreground block">{entry.percentage}%</span>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          <div className="font-medium text-foreground">
                            {entry.payout_month_label || "—"}
                          </div>
                          {entry.cycle_start_date && entry.cycle_end_date && (
                            <div className="text-[11px] text-muted-foreground">
                              {entry.cycle_start_date} → {entry.cycle_end_date}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline" className={`text-[11px] ${meta?.badgeClass || ""}`}>
                            {entry.status_display || meta?.label || entry.status}
                          </Badge>
                          {entry.rejection_reason && (
                            <p className="text-[11px] text-destructive mt-1">{entry.rejection_reason}</p>
                          )}
                        </td>
                        <td className="py-3 text-right font-mono font-semibold text-foreground">
                          {formatINR(entry.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
