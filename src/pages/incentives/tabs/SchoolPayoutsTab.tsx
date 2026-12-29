import { useCallback, useEffect, useState } from "react";
import { Building2, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { incentiveService } from "@/service/incentiveService";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import type {
  IncentiveEntry,
  IncentiveEntryStatus,
  IncentiveSchool,
  SchoolPayoutsData,
} from "@/types/incentives";
import { ENTRY_STATUS_META, extractApiError, formatINR } from "../components/incentiveUtils";

interface SchoolPayoutsTabProps {
  isSuperAdmin: boolean;
  onDataChanged?: () => void;
}

export default function SchoolPayoutsTab({
  isSuperAdmin,
  onDataChanged,
}: SchoolPayoutsTabProps) {
  const toast = useToast();
  const { user } = useAuth();

  const storageKey = getFilterStorageKey("incentives_school_payouts", user?.id);
  const persistedFilters = loadPersistedFilters(storageKey, {
    schoolFilter: "all",
    statusFilter: "all",
  });

  const [data, setData] = useState<SchoolPayoutsData | null>(null);
  const [schools, setSchools] = useState<IncentiveSchool[]>([]);
  const [schoolFilter, setSchoolFilter] = useState(persistedFilters.schoolFilter);
  const [statusFilter, setStatusFilter] = useState(persistedFilters.statusFilter);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    savePersistedFilters(storageKey, { schoolFilter, statusFilter });
  }, [storageKey, schoolFilter, statusFilter]);

  const [payingEntry, setPayingEntry] = useState<IncentiveEntry | null>(null);
  const [paymentRef, setPaymentRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [markingPaid, setMarkingPaid] = useState(false);

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    try {
      const [payoutRes, schoolRes] = await Promise.all([
        incentiveService.getSchoolPayouts({
          school_id: schoolFilter,
          status: statusFilter,
        }),
        incentiveService.listSchools({ page_size: 100 }),
      ]);
      setData(payoutRes);
      setSchools(schoolRes.data || []);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load school payouts."));
    } finally {
      setLoading(false);
    }
  }, [schoolFilter, statusFilter, toast]);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  const handleMarkPaid = async () => {
    if (!payingEntry) return;
    if (!paymentRef.trim()) {
      toast.error("Payment reference (e.g. NEFT / UTR / Cheque No.) is required.");
      return;
    }

    setMarkingPaid(true);
    try {
      await incentiveService.markSchoolPayoutPaid(payingEntry.id, {
        payment_reference: paymentRef.trim(),
        review_notes: payNotes.trim() || undefined,
      });
      toast.success("School incentive marked as paid.");
      setPayingEntry(null);
      setPaymentRef("");
      setPayNotes("");
      loadPayouts();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to mark school payout as paid."));
    } finally {
      setMarkingPaid(false);
    }
  };

  const summaryList = data?.schools_summary || [];
  const entries = data?.entries || [];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Select value={schoolFilter} onValueChange={setSchoolFilter}>
              <SelectTrigger className="w-56 h-9 text-xs">
                <SelectValue placeholder="Filter by School" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Schools</SelectItem>
                {schools.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48 h-9 text-xs">
                <SelectValue placeholder="Filter by Status" />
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
          </div>

          <Button variant="outline" size="sm" onClick={loadPayouts} disabled={loading} className="h-9">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </Button>
        </CardContent>
      </Card>

      {/* School Summary Ledger */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            School Payout Ledger Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading ledger...</div>
          ) : summaryList.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No school payout summaries yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">School</th>
                    <th className="py-2.5 pr-4 text-right">Entries</th>
                    <th className="py-2.5 pr-4 text-right">Pending Approval</th>
                    <th className="py-2.5 pr-4 text-right">Approved</th>
                    <th className="py-2.5 pr-4 text-right">Payable</th>
                    <th className="py-2.5 pr-4 text-right">Paid</th>
                    <th className="py-2.5 text-right">Total Eligible</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {summaryList.map((row, idx) => (
                    <tr key={row.school_id || `${row.school_name}-${idx}`} className="hover:bg-muted/30">
                      <td className="py-3 pr-4 font-semibold text-foreground">{row.school_name}</td>
                      <td className="py-3 pr-4 text-right font-mono">{row.entries_count}</td>
                      <td className="py-3 pr-4 text-right font-mono text-amber-700">
                        {formatINR(row.pending_approval_amount)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-blue-700">
                        {formatINR(row.approved_amount)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-purple-700">
                        {formatINR(row.payable_amount)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-emerald-700">
                        {formatINR(row.paid_amount)}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-foreground">
                        {formatINR(row.total_eligible_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Itemized School Entries */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Itemized School Incentive Entries ({entries.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading entries...</div>
          ) : entries.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No itemized school entries found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">School</th>
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Payment Ref</th>
                    {isSuperAdmin && <th className="py-2.5 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {entries.map((entry) => {
                    const meta = ENTRY_STATUS_META[entry.status];
                    const canSettle = entry.status === "approved" || entry.status === "payable";
                    return (
                      <tr key={entry.id} className="hover:bg-muted/30">
                        <td className="py-3 pr-4 font-medium text-foreground">
                          {entry.recipient_display_name ||
                            entry.school_name ||
                            entry.school_name_manual ||
                            "—"}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-foreground">{entry.student_name}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {entry.earned_date}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          <div className="font-medium">{entry.source_name}</div>
                          <div className="text-muted-foreground">{entry.percentage}%</div>
                        </td>
                        <td className="py-3 pr-4 font-mono font-semibold text-foreground">
                          {formatINR(entry.amount)}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline" className={`text-[11px] ${meta?.badgeClass || ""}`}>
                            {entry.status_display || meta?.label || entry.status}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs font-mono text-muted-foreground">
                          {entry.payment_reference ? (
                            <>
                              <div>{entry.payment_reference}</div>
                              {entry.paid_at && <div className="text-[11px]">{entry.paid_at}</div>}
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        {isSuperAdmin && (
                          <td className="py-3 text-right">
                            {canSettle ? (
                              <Button
                                size="sm"
                                className="h-8 text-xs gap-1"
                                onClick={() => {
                                  setPayingEntry(entry);
                                  setPaymentRef("");
                                  setPayNotes("");
                                }}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark Paid
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {entry.is_paid ? "Settled" : "—"}
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mark Paid Dialog */}
      <Dialog open={!!payingEntry} onOpenChange={(o) => !o && setPayingEntry(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mark School Incentive Paid</DialogTitle>
            <DialogDescription>
              {payingEntry?.recipient_display_name || payingEntry?.school_name || payingEntry?.school_name_manual}{" "}
              · {payingEntry ? formatINR(payingEntry.amount) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5 py-2">
            <div className="space-y-1.5">
              <Label>Payment Reference (NEFT / UTR / Cheque) *</Label>
              <Input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="e.g. NEFT-DPS-202607"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Settlement Notes (Optional)</Label>
              <Textarea
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                rows={2}
                placeholder="e.g. Transferred to school bank account"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayingEntry(null)}>
              Cancel
            </Button>
            <Button onClick={handleMarkPaid} disabled={markingPaid}>
              {markingPaid && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
              Confirm Settlement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
