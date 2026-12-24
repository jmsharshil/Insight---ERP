import { useCallback, useEffect, useState } from "react";
import {
  CalendarRange,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { incentiveService } from "@/service/incentiveService";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import { useToast } from "@/hooks/useToast";
import type {
  IncentiveBreakdown,
  IncentiveBreakdownPayload,
  IncentiveRoleDistributionPayload,
} from "@/types/incentives";
import { extractApiError, formatINR } from "../components/incentiveUtils";
import RoleDistributionsEditor, { useStaffRoles } from "../components/RoleDistributionsEditor";

interface IncentiveBreakdownsTabProps {
  isSuperAdmin: boolean;
  onDataChanged?: () => void;
}

const DEFAULT_ROLES: IncentiveRoleDistributionPayload[] = [
  { role: "tele_caller", percentage: "15.00" },
  { role: "counsellor", percentage: "35.00" },
  { role: "seminar_taken_by", percentage: "30.00" },
  { role: "seminar_reference_by", percentage: "20.00" },
];

export default function IncentiveBreakdownsTab({
  isSuperAdmin,
  onDataChanged,
}: IncentiveBreakdownsTabProps) {
  const toast = useToast();
  const roles = useStaffRoles();

  const [breakdowns, setBreakdowns] = useState<IncentiveBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<IncentiveBreakdown | null>(null);
  const [year, setYear] = useState<string>(String(new Date().getFullYear()));
  const [branch, setBranch] = useState<string>("none");
  const [totalAmount, setTotalAmount] = useState<string>("10000");
  const [roleDistributions, setRoleDistributions] =
    useState<IncentiveRoleDistributionPayload[]>(DEFAULT_ROLES);
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IncentiveBreakdown | null>(null);

  const loadBreakdowns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incentiveService.listBreakdowns({ page_size: 100 });
      setBreakdowns(res.data || []);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load yearly breakdowns."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBreakdowns();
  }, [loadBreakdowns]);

  useEffect(() => {
    if (!dialogOpen || branches.length > 0) return;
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
  }, [dialogOpen, branches.length]);

  const openCreate = () => {
    setEditing(null);
    setYear(String(new Date().getFullYear()));
    setBranch("none");
    setTotalAmount("10000");
    setRoleDistributions(DEFAULT_ROLES);
    setDescription("");
    setIsActive(true);
    setDialogOpen(true);
  };

  const openEdit = (bd: IncentiveBreakdown) => {
    setEditing(bd);
    setYear(String(bd.year));
    setBranch(bd.branch || "none");
    setTotalAmount(String(bd.total_incentive_amount ?? ""));
    setRoleDistributions(
      (bd.role_distributions || []).map((r) => ({
        role: r.role,
        percentage: String(r.percentage ?? "0"),
      }))
    );
    setDescription(bd.description || "");
    setIsActive(bd.is_active);
    setDialogOpen(true);
  };

  const totalPct = roleDistributions.reduce((s, r) => s + Number(r.percentage || 0), 0);

  const handleSave = async () => {
    const yearNum = parseInt(year, 10);
    if (!Number.isFinite(yearNum) || yearNum < 2000) {
      toast.error("Please enter a valid year.");
      return;
    }
    const amt = Number(totalAmount);
    if (totalAmount === "" || Number.isNaN(amt) || amt <= 0) {
      toast.error("Total incentive amount must be greater than 0.");
      return;
    }
    const cleanedRoles = roleDistributions.filter((r) => r.role.trim());
    if (cleanedRoles.length === 0) {
      toast.error("Please add at least one staff role distribution.");
      return;
    }
    if (totalPct > 100) {
      toast.error("Total percentage across roles cannot exceed 100%.");
      return;
    }

    const payload: IncentiveBreakdownPayload = {
      year: yearNum,
      branch: branch === "none" ? null : branch,
      total_incentive_amount: amt.toFixed(2),
      role_distributions: cleanedRoles.map((r) => ({
        role: r.role,
        percentage: Number(r.percentage || 0).toFixed(2),
      })),
      description: description.trim(),
      is_active: isActive,
    };

    setSaving(true);
    try {
      if (editing) {
        const res = await incentiveService.updateBreakdown(editing.id, payload);
        toast.success(
          res.message ||
            `Breakdown updated${res.applied_sources_count ? ` and applied to ${res.applied_sources_count} source(s).` : "."}`
        );
      } else {
        const res = await incentiveService.createBreakdown(payload);
        toast.success(
          res.message ||
            `Breakdown saved${res.applied_sources_count ? ` and applied to ${res.applied_sources_count} source(s).` : "."}`
        );
      }
      setDialogOpen(false);
      loadBreakdowns();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save yearly breakdown."));
    } finally {
      setSaving(false);
    }
  };

  const handleApply = async (bd: IncentiveBreakdown) => {
    setApplyingId(bd.id);
    try {
      const res = await incentiveService.applyBreakdown(bd.id);
      toast.success(
        res.message ||
          `Applied breakdown for ${bd.year} to ${res.applied_sources_count ?? 0} source(s).`
      );
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to apply breakdown."));
    } finally {
      setApplyingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await incentiveService.deleteBreakdown(deleteTarget.id);
      toast.success("Yearly breakdown deleted.");
      setDeleteTarget(null);
      loadBreakdowns();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete breakdown."));
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-primary" />
              Global Yearly Incentive Breakdown
            </p>
            <p className="text-xs text-muted-foreground">
              Saving or updating a yearly breakdown automatically syncs total incentive amount and dynamic role splits to all matching sources (preserving each source&apos;s own commission amount).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <Button size="sm" onClick={openCreate} className="gap-1.5 h-9">
                <Plus className="w-4 h-4" />
                Add Yearly Breakdown
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={loadBreakdowns} disabled={loading} className="h-9">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Configured Yearly Breakdowns ({breakdowns.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading breakdowns...</div>
          ) : breakdowns.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No yearly incentive breakdowns configured yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">Year / Branch</th>
                    <th className="py-2.5 pr-4">Total Pool</th>
                    <th className="py-2.5 pr-4">Dynamic Role Splits</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isSuperAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {breakdowns.map((bd) => (
                    <tr key={bd.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <div className="font-bold text-foreground text-base">{bd.year}</div>
                        <div className="text-xs text-muted-foreground">
                          {bd.branch_name || "All Branches"}
                        </div>
                        {bd.description && (
                          <div className="text-[11px] text-muted-foreground mt-0.5 max-w-xs">
                            {bd.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold text-primary">
                        {formatINR(bd.total_incentive_amount)}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          {(bd.role_distributions || []).map((r, i) => (
                            <Badge key={r.id || `${r.role}-${i}`} variant="secondary" className="text-xs">
                              {r.role_label || r.role.replace(/_/g, " ")}: {r.percentage}%
                            </Badge>
                          ))}
                        </div>
                        <span className="text-[11px] text-muted-foreground mt-1 block">
                          Total: {bd.total_percentage ?? "100.00"}%
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant="outline"
                          className={
                            bd.is_active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-600"
                          }
                        >
                          {bd.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      {isSuperAdmin && (
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs gap-1"
                              disabled={applyingId === bd.id}
                              onClick={() => handleApply(bd)}
                              title="Re-apply breakdown to all matching sources"
                            >
                              {applyingId === bd.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Send className="w-3 h-3" />
                              )}
                              Apply to Sources
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={() => openEdit(bd)}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-destructive hover:bg-red-50"
                              onClick={() => setDeleteTarget(bd)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Breakdown Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit Yearly Breakdown (${editing.year})` : "Add Yearly Incentive Breakdown"}
            </DialogTitle>
            <DialogDescription>
              Applies to all matching incentive sources automatically while keeping each source&apos;s own commission amount intact.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <Label>Year *</Label>
                <Input
                  type="number"
                  min={2000}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Total Incentive Pool (₹) *</Label>
                <Input
                  type="number"
                  min={1}
                  step="0.01"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  placeholder="10000.00"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Branch (Optional)</Label>
                <Select value={branch} onValueChange={setBranch}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Branches" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">All Branches</SelectItem>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <RoleDistributionsEditor
              value={roleDistributions}
              onChange={setRoleDistributions}
              roles={roles}
              distributableAmount={Number(totalAmount || 0)}
              label="Dynamic Role Distributions (Total ≤ 100%)"
            />

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="e.g. 2026 standard incentive breakdown for all sources"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <Label className="text-sm">Active Breakdown</Label>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || totalPct > 100}>
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
              {editing ? "Save & Re-Apply" : "Save & Apply to All Sources"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Yearly Breakdown"
        description={`Are you sure you want to delete the ${deleteTarget?.year} incentive breakdown?`}
      />
    </div>
  );
}
