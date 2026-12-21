import { useCallback, useEffect, useState } from "react";
import { Edit3, Loader2, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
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
  IncentiveSchool,
  IncentiveSource,
  IncentiveSourcePayload,
  IncentiveSourceType,
} from "@/types/incentives";
import {
  extractApiError,
  formatINR,
  NON_SCHOOL_SOURCE_TYPES,
  SOURCE_TYPE_OPTIONS,
} from "../components/incentiveUtils";

interface IncentiveSourcesTabProps {
  isSuperAdmin: boolean;
  onDataChanged?: () => void;
}

const EMPTY_FORM: IncentiveSourcePayload = {
  name: "",
  source_type: "seminar_workshop",
  requires_school: true,
  school: null,
  branch: null,
  total_incentive_amount: "",
  commission_amount: "0",
  school_percentage: "0",
  tele_caller_percentage: "0",
  counsellor_percentage: "0",
  sales_person_percentage: "0",
  front_desk_percentage: "0",
  description: "",
  is_active: true,
};

export default function IncentiveSourcesTab({
  isSuperAdmin,
  onDataChanged,
}: IncentiveSourcesTabProps) {
  const toast = useToast();

  const [sources, setSources] = useState<IncentiveSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [schools, setSchools] = useState<IncentiveSchool[]>([]);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<IncentiveSource | null>(null);
  const [form, setForm] = useState<IncentiveSourcePayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IncentiveSource | null>(null);

  const loadSources = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incentiveService.listSources({
        search: search.trim() || undefined,
        source_type: typeFilter,
        page_size: 100,
      });
      setSources(res.data || []);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load incentive sources."));
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, toast]);

  useEffect(() => {
    loadSources();
  }, [loadSources]);

  useEffect(() => {
    if (!dialogOpen) return;
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const baseURL = import.meta.env.VITE_APP_BASE_URL || "";

    Promise.all([
      incentiveService.listSchools({ is_active: true, page_size: 100 }),
      axiosRequest({ baseURL, method: "GET", url: API.DROPDOWNS.AUTH({ type: "branches" }), headers }),
    ])
      .then(([schRes, brRes]) => {
        setSchools(schRes.data || []);
        const list = brRes.data?.branches || brRes.data?.data || brRes.data || [];
        setBranches(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  }, [dialogOpen]);

  const handleSourceTypeChange = (nextType: IncentiveSourceType) => {
    setForm((prev) => {
      if (NON_SCHOOL_SOURCE_TYPES.has(nextType)) {
        return {
          ...prev,
          source_type: nextType,
          requires_school: false,
          school: null,
          school_percentage: "0",
        };
      }
      if (nextType === "seminar_workshop") {
        return {
          ...prev,
          source_type: nextType,
          requires_school: true,
        };
      }
      return {
        ...prev,
        source_type: nextType,
      };
    });
  };

  const handleRequiresSchoolToggle = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      requires_school: checked,
      ...(checked ? {} : { school: null, school_percentage: "0" }),
    }));
  };

  const openCreate = () => {
    setEditingSource(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (src: IncentiveSource) => {
    setEditingSource(src);
    setForm({
      name: src.name,
      source_type: src.source_type,
      requires_school: src.requires_school,
      school: src.school || null,
      branch: src.branch || null,
      total_incentive_amount: String(src.total_incentive_amount ?? ""),
      commission_amount: String(src.commission_amount ?? "0"),
      school_percentage: String(src.school_percentage ?? "0"),
      tele_caller_percentage: String(src.tele_caller_percentage ?? "0"),
      counsellor_percentage: String(src.counsellor_percentage ?? "0"),
      sales_person_percentage: String(src.sales_person_percentage ?? "0"),
      front_desk_percentage: String(src.front_desk_percentage ?? "0"),
      description: src.description || "",
      is_active: src.is_active,
    });
    setDialogOpen(true);
  };

  const totalPct =
    Number(form.school_percentage || 0) +
    Number(form.tele_caller_percentage || 0) +
    Number(form.counsellor_percentage || 0) +
    Number(form.sales_person_percentage || 0) +
    Number(form.front_desk_percentage || 0);

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Source name is required.");
      return;
    }
    const amt = Number(form.total_incentive_amount);
    if (form.total_incentive_amount === "" || Number.isNaN(amt) || amt <= 0) {
      toast.error("Total incentive amount must be greater than 0.");
      return;
    }
    const commissionAmt = Number(form.commission_amount || 0);
    if (Number.isNaN(commissionAmt) || commissionAmt < 0) {
      toast.error("Commission amount cannot be negative.");
      return;
    }
    if (totalPct > 100) {
      toast.error("Total percentage across roles cannot exceed 100%.");
      return;
    }
    if (!form.requires_school && Number(form.school_percentage || 0) > 0) {
      toast.error("School percentage must be 0 when this source does not require a school.");
      return;
    }

    const payload: IncentiveSourcePayload = {
      name: form.name.trim(),
      source_type: form.source_type,
      requires_school: form.requires_school,
      school: form.requires_school ? form.school || null : null,
      branch: form.branch || null,
      total_incentive_amount: amt.toFixed(2),
      commission_amount: commissionAmt.toFixed(2),
      school_percentage: form.requires_school ? Number(form.school_percentage || 0).toFixed(2) : "0.00",
      tele_caller_percentage: Number(form.tele_caller_percentage || 0).toFixed(2),
      counsellor_percentage: Number(form.counsellor_percentage || 0).toFixed(2),
      sales_person_percentage: Number(form.sales_person_percentage || 0).toFixed(2),
      front_desk_percentage: Number(form.front_desk_percentage || 0).toFixed(2),
      description: form.description?.trim() || "",
      is_active: form.is_active,
    };

    setSaving(true);
    try {
      if (editingSource) {
        await incentiveService.updateSource(editingSource.id, payload);
        toast.success("Incentive source updated.");
      } else {
        await incentiveService.createSource(payload);
        toast.success("Incentive source & rules saved.");
      }
      setDialogOpen(false);
      loadSources();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save incentive source."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await incentiveService.deleteSource(deleteTarget.id);
      toast.success("Incentive source deleted.");
      setDeleteTarget(null);
      loadSources();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete source."));
    }
  };

  const isSchoolToggleLocked =
    NON_SCHOOL_SOURCE_TYPES.has(form.source_type) || form.source_type === "seminar_workshop";

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[220px] max-w-xs flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search source name..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-48 h-9 text-xs">
                <SelectValue placeholder="Source Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Source Types</SelectItem>
                {SOURCE_TYPE_OPTIONS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <Button size="sm" onClick={openCreate} className="gap-1.5 h-9">
                <Plus className="w-4 h-4" />
                Add Source & Rules
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={loadSources} disabled={loading} className="h-9">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Configured Incentive Sources ({sources.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading sources...</div>
          ) : sources.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">No incentive sources configured.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5 pr-4">Type & School</th>
                    <th className="py-2.5 pr-4">Total Incentive</th>
                    <th className="py-2.5 pr-4">Commission Amount</th>
                    <th className="py-2.5 pr-4">Role Split (%)</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isSuperAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {sources.map((src) => (
                    <tr key={src.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-foreground">{src.name}</div>
                        <div className="text-xs text-muted-foreground">{src.branch_name || "All Branches"}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <Badge variant="outline" className="mb-1">
                          {src.source_type_display || src.source_type}
                        </Badge>
                        {src.requires_school && (
                          <div className="text-muted-foreground">
                            School: <strong className="text-foreground">{src.school_name || "Selected at lead capture"}</strong>
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold text-foreground">
                        {formatINR(src.total_incentive_amount)}
                      </td>
                      <td className="py-3 pr-4 font-mono text-foreground">
                        {formatINR(src.commission_amount)}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div className="flex flex-wrap gap-1.5">
                          {src.requires_school && (
                            <Badge variant="secondary">School {src.school_percentage}%</Badge>
                          )}
                          <Badge variant="secondary">TC {src.tele_caller_percentage}%</Badge>
                          <Badge variant="secondary">Counsellor {src.counsellor_percentage}%</Badge>
                          <Badge variant="secondary">Sales {src.sales_person_percentage}%</Badge>
                          <Badge variant="secondary">FD {src.front_desk_percentage}%</Badge>
                        </div>
                        <span className="text-[11px] text-muted-foreground mt-1 block">
                          Total: {src.total_percentage ?? "100.00"}%
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant="outline"
                          className={
                            src.is_active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-600"
                          }
                        >
                          {src.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      {isSuperAdmin && (
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={() => openEdit(src)}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-destructive hover:bg-red-50"
                              onClick={() => setDeleteTarget(src)}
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

      {/* Add / Edit Source Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingSource ? "Edit Incentive Source" : "Add Incentive Source & Rules"}</DialogTitle>
            <DialogDescription>
              Configure total incentive payout and percentage splits across school and staff roles (total ≤ 100%).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label>Source Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. DPS Career Seminar 2026"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Source Type *</Label>
                <Select
                  value={form.source_type}
                  onValueChange={(v) => handleSourceTypeChange(v as IncentiveSourceType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOURCE_TYPE_OPTIONS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Total Incentive Amount (₹) *</Label>
                <Input
                  type="number"
                  min={1}
                  step="0.01"
                  value={form.total_incentive_amount}
                  onChange={(e) => setForm((p) => ({ ...p, total_incentive_amount: e.target.value }))}
                  placeholder="e.g. 2000.00"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Commission Amount (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.commission_amount ?? ""}
                  onChange={(e) => setForm((p) => ({ ...p, commission_amount: e.target.value }))}
                  placeholder="e.g. 500.00"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Branch (Optional)</Label>
                <Select
                  value={form.branch || "none"}
                  onValueChange={(v) => setForm((p) => ({ ...p, branch: v === "none" ? null : v }))}
                >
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

            {/* Requires School & Default School */}
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">Requires School Attribution</p>
                  <p className="text-xs text-muted-foreground">
                    {NON_SCHOOL_SOURCE_TYPES.has(form.source_type)
                      ? "Disabled for Social Media, Google Ads, and Existing Student sources."
                      : form.source_type === "seminar_workshop"
                        ? "Always enabled for Seminar / Workshop sources."
                        : "Toggle whether leads from this source must specify a school."}
                  </p>
                </div>
                <Switch
                  checked={Boolean(form.requires_school)}
                  disabled={isSchoolToggleLocked}
                  onCheckedChange={handleRequiresSchoolToggle}
                />
              </div>

              {form.requires_school && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Default School (Optional fallback)</Label>
                  <Select
                    value={form.school || "none"}
                    onValueChange={(v) => setForm((p) => ({ ...p, school: v === "none" ? null : v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select default school (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None (User picks school on form)</SelectItem>
                      {schools.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name} ({s.city})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* 5-Role Percentage Split */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Percentage Split Across Roles</Label>
                <Badge variant={totalPct > 100 ? "destructive" : "secondary"}>
                  Total: {totalPct.toFixed(2)}% / 100%
                </Badge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">School %</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    disabled={!form.requires_school}
                    value={form.requires_school ? form.school_percentage : "0"}
                    onChange={(e) => setForm((p) => ({ ...p, school_percentage: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tele Caller %</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.tele_caller_percentage}
                    onChange={(e) => setForm((p) => ({ ...p, tele_caller_percentage: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Counsellor %</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.counsellor_percentage}
                    onChange={(e) => setForm((p) => ({ ...p, counsellor_percentage: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Sales Person %</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.sales_person_percentage}
                    onChange={(e) => setForm((p) => ({ ...p, sales_person_percentage: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Front Desk %</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.front_desk_percentage}
                    onChange={(e) => setForm((p) => ({ ...p, front_desk_percentage: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={form.description || ""}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={2}
                placeholder="Optional description or rules note..."
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <Label className="text-sm">Active Source</Label>
              <Switch
                checked={Boolean(form.is_active)}
                onCheckedChange={(c) => setForm((p) => ({ ...p, is_active: c }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || totalPct > 100}>
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
              {editingSource ? "Update Source" : "Save Source"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Incentive Source"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
