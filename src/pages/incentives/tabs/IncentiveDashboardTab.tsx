import { useCallback, useEffect, useState } from "react";
import {
  Award,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Wallet,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { incentiveService } from "@/service/incentiveService";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import { useToast } from "@/hooks/useToast";
import type { IncentiveDashboardData, IncentiveEntryStatus } from "@/types/incentives";
import {
  extractApiError,
  formatINR,
  MONTH_OPTIONS,
  ROLE_TYPE_LABELS,
} from "../components/incentiveUtils";

interface IncentiveDashboardTabProps {
  isSuperAdmin: boolean;
  onDataChanged?: () => void;
}

export default function IncentiveDashboardTab({
  isSuperAdmin,
  onDataChanged,
}: IncentiveDashboardTabProps) {
  const toast = useToast();
  const [data, setData] = useState<IncentiveDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [releaseYear, setReleaseYear] = useState<string>(String(now.getFullYear()));
  const [releaseMonth, setReleaseMonth] = useState<string>(String(now.getMonth() + 1));
  const [releaseBranch, setReleaseBranch] = useState<string>("all");
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [releasing, setReleasing] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incentiveService.getDashboard();
      setData(res);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load incentive dashboard."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!releaseOpen || branches.length > 0) return;
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    axiosRequest({
      baseURL: import.meta.env.VITE_APP_BASE_URL || "",
      method: "GET",
      url: API.DROPDOWNS.AUTH({ type: "branches" }),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        const list = res.data?.branches || res.data?.data || res.data || [];
        setBranches(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  }, [releaseOpen, branches.length]);

  const handleReleaseDue = async () => {
    setReleasing(true);
    try {
      const payload: { year?: number; month?: number; branch_id?: string } = {
        year: Number(releaseYear),
        month: Number(releaseMonth),
      };
      if (releaseBranch !== "all") payload.branch_id = releaseBranch;
      const res = await incentiveService.releaseDueIncentives(payload);
      toast.success(res.message || `Released ${res.count} incentive(s).`);
      setReleaseOpen(false);
      loadDashboard();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to release due incentives."));
    } finally {
      setReleasing(false);
    }
  };

  const statusOrder: { key: IncentiveEntryStatus; icon: React.ElementType; color: string }[] = [
    { key: "pending_approval", icon: Clock, color: "text-amber-600" },
    { key: "approved", icon: CheckCircle2, color: "text-blue-600" },
    { key: "payable", icon: Wallet, color: "text-purple-600" },
    { key: "paid", icon: Award, color: "text-emerald-600" },
    { key: "rejected", icon: XCircle, color: "text-red-600" },
  ];

  const yearOptions = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 1 + i);

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-xs px-3 py-1">
            Active Sources: {data?.active_sources_count ?? 0}
          </Badge>
          <Badge variant="secondary" className="text-xs px-3 py-1">
            Active Schools: {data?.active_schools_count ?? 0}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {isSuperAdmin && (
            <Button
              size="sm"
              onClick={() => setReleaseOpen(true)}
              className="gap-1.5"
            >
              <Send className="w-4 h-4" />
              Release Due Incentives
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={loadDashboard} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Status Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statusOrder.map(({ key, icon: Icon, color }) => {
          const item = data?.status_summary?.[key];
          return (
            <Card key={key}>
              <CardContent className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground truncate">
                    {item?.label || key.replace(/_/g, " ")}
                  </span>
                  <Icon className={`w-4 h-4 shrink-0 ${color}`} />
                </div>
                <div className="text-xl font-bold font-mono text-foreground">
                  {formatINR(item?.total_amount || 0)}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {item?.count ?? 0} entry(s)
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Role Breakdown & Upcoming Annual Payouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Breakdown by Role
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Loading...</p>
            ) : (data?.role_breakdown?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No role data yet.</p>
            ) : (
              <div className="space-y-3">
                {data?.role_breakdown.map((row) => (
                  <div
                    key={row.role_type}
                    className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/60"
                  >
                    <div className="flex items-center gap-2.5">
                      {row.role_type === "school" ? (
                        <Building2 className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Award className="w-4 h-4 text-amber-600" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {ROLE_TYPE_LABELS[row.role_type] || row.role_type}
                        </p>
                        <p className="text-xs text-muted-foreground">{row.count} entry(s)</p>
                      </div>
                    </div>
                    <span className="text-base font-bold font-mono text-foreground">
                      {formatINR(row.total_amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-primary" />
              Upcoming 13th-Month Annual Payouts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Loading...</p>
            ) : (data?.upcoming_annual_payouts?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No scheduled annual payouts yet.
              </p>
            ) : (
              <div className="space-y-3">
                {data?.upcoming_annual_payouts.map((item) => (
                  <div
                    key={`${item.payout_year}-${item.payout_month}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/60"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.count} scheduled entry(s)
                      </p>
                    </div>
                    <span className="text-base font-bold font-mono text-primary">
                      {formatINR(item.total_amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Release Due Dialog */}
      <Dialog open={releaseOpen} onOpenChange={setReleaseOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Release Due Annual Incentives</DialogTitle>
            <DialogDescription>
              Transitions approved incentives whose 13th-month payout month/year is on or before the selected cutoff into Payable status.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Cutoff Month</Label>
                <Select value={releaseMonth} onValueChange={setReleaseMonth}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTH_OPTIONS.map((m) => (
                      <SelectItem key={m.value} value={String(m.value)}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Cutoff Year</Label>
                <Select value={releaseYear} onValueChange={setReleaseYear}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Branch (Optional)</Label>
              <Select value={releaseBranch} onValueChange={setReleaseBranch}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReleaseOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleReleaseDue} disabled={releasing} className="gap-1.5">
              {releasing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Release Due
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
