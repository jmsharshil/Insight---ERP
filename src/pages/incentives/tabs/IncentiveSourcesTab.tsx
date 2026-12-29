import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Building2, Edit3, Info, Loader2, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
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
import { useAuth } from "@/hooks/useAuth";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import type {
  IncentiveBreakdown,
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
  role_distributions: [],
  description: "",
  is_active: true,
};

export default function IncentiveSourcesTab({
  isSuperAdmin,
  onDataChanged,
}: IncentiveSourcesTabProps) {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const storageKey = getFilterStorageKey("incentives_sources", user?.id);
  const persistedFilters = loadPersistedFilters(storageKey, {
    search: "",
    typeFilter: "all",
  });

  const [sources, setSources] = useState<IncentiveSource[]>([]);
  const [activeBreakdown, setActiveBreakdown] = useState<IncentiveBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(persistedFilters.search);
  const [typeFilter, setTypeFilter] = useState(persistedFilters.typeFilter);

  useEffect(() => {
    savePersistedFilters(storageKey, { search, typeFilter });
  }, [storageKey, search, typeFilter]);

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
      const [srcRes, bdRes] = await Promise.all([
        incentiveService.listSources({
          search: search.trim() || undefined,
          source_type: typeFilter,
          page_size: 100,
        }),
        incentiveService.listBreakdowns({ is_active: true, page_size: 20 }).catch(() => null),
      ]);
      setSources(srcRes.data || []);
      const bds = bdRes?.data || [];
      const currentYear = new Date().getFullYear();
      const matched =
        bds.find((b) => b.year === currentYear && b.is_active) ||
        bds.find((b) => b.is_active) ||
        null;
      setActiveBreakdown(matched);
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
    setForm({
      ...EMPTY_FORM,
      total_incentive_amount: String(activeBreakdown?.total_incentive_amount ?? ""),
      role_distributions: (activeBreakdown?.role_distributions || []).map((r) => ({
        role: r.role,
        percentage: String(r.percentage ?? "0"),
      })),
    });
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
      total_incentive_amount: String(
        activeBreakdown?.total_incentive_amount ?? src.total_incentive_amount ?? ""
      ),
      commission_amount: String(src.commission_amount ?? "0"),
      school_percentage: String(src.school_percentage ?? "0"),
      role_distributions: (
        activeBreakdown?.role_distributions ||
        src.role_distributions ||
        []
      ).map((r) => ({
        role: r.role,
        percentage: String(r.percentage ?? "0"),
      })),
      description: src.description || "",
      is_active: src.is_active,
    });
    setDialogOpen(true);
  };

  const isSeminarType = form.source_type === "seminar_workshop";
  const resolvedSourceName =
    SOURCE_TYPE_OPTIONS.find((t) => t.value === form.source_type)?.label || form.source_type;

  const effectiveTotalAmount = activeBreakdown
    ? Number(activeBreakdown.total_incentive_amount || 0)
    : Number(editingSource?.total_incentive_amount || 0);
  const effectiveCommissionAmount = isSeminarType ? 0 : Number(form.commission_amount || 0);
  const distributablePreview = Math.max(0, effectiveTotalAmount - effectiveCommissionAmount);
  const isCommissionExhausted =
    !isSeminarType && effectiveTotalAmount > 0 && effectiveCommissionAmount >= effectiveTotalAmount;

  const handleSave = async () => {
    if (!form.source_type) {
      toast.error("Source type is required.");
      return;
    }
    if (!editingSource && !activeBreakdown) {
      toast.error(
        `Please configure an active Yearly Breakdown for ${new Date().getFullYear()} first.`
      );
      return;
    }
    if (!isSeminarType && (Number.isNaN(effectiveCommissionAmount) || effectiveCommissionAmount < 0)) {
      toast.error("Commission amount cannot be negative.");
      return;
    }

    const payload: IncentiveSourcePayload = {
      name: resolvedSourceName,
      source_type: form.source_type,
      requires_school: form.requires_school,
      school: form.requires_school ? form.school || null : null,
      branch: form.branch || null,
      commission_amount: isSeminarType ? "0.00" : effectiveCommissionAmount.toFixed(2),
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
      {activeBreakdown && (
        <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-primary shrink-0" />
            <span>
              Active Yearly Breakdown <strong>({activeBreakdown.year})</strong>: Pool{" "}
              <strong className="font-mono">{formatINR(activeBreakdown.total_incentive_amount)}</strong>{" "}
              auto-applies to new sources. Each source sets its own <strong>Commission Amount</strong>.
            </span>
          </div>
        </div>
      )}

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
                    <th className="py-2.5 pr-4">Pool / Commission / Distributable</th>
                    <th className="py-2.5 pr-4">Role Split</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isSuperAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {sources.map((src) => {
                    const isSeminarRow = src.source_type === "seminar_workshop";
                    const distributable = isSeminarRow
                      ? Number(src.total_incentive_amount || 0)
                      : src.distributable_incentive_amount !== undefined &&
                          src.distributable_incentive_amount !== null
                        ? Number(src.distributable_incentive_amount)
                        : Math.max(0, Number(src.total_incentive_amount || 0) - Number(src.commission_amount || 0));
                    return (
                      <tr
                        key={src.id}
                        onClick={
                          isSeminarRow
                            ? () => navigate(`/incentives/sources/${src.id}/schools`)
                            : undefined
                        }
                        className={`hover:bg-muted/30 ${isSeminarRow ? "cursor-pointer" : ""}`}
                      >
                        <td className="py-3 pr-4 align-top">
                          <div className="font-semibold text-foreground">{src.name}</div>
                          <div className="text-xs text-muted-foreground">{src.branch_name || "All Branches"}</div>
                        </td>
                        <td className="py-3 pr-4 text-xs align-top">
                          <Badge variant="outline" className="mb-1">
                            {src.source_type_display || src.source_type}
                          </Badge>
                          {src.requires_school && (
                            <div className="text-muted-foreground">
                              School: <strong className="text-foreground">{src.school_name || "Selected at lead capture"}</strong>
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs font-mono align-top space-y-0.5">
                          <div>
                            <span className="text-muted-foreground">Pool: </span>
                            <span className="font-bold text-foreground">{formatINR(src.total_incentive_amount)}</span>
                          </div>
                          {isSeminarRow ? (
                            <div className="text-[11px] font-sans text-muted-foreground">
                              Comm: <span className="font-medium text-foreground">Per School Slabs</span>
                            </div>
                          ) : (
                            <>
                              <div>
                                <span className="text-muted-foreground">Comm: </span>
                                <span className="text-amber-700 font-semibold">{formatINR(src.commission_amount || 0)}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Dist: </span>
                                <span className="text-emerald-700 font-bold">{formatINR(distributable)}</span>
                              </div>
                            </>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs align-top">
                          <div className="flex flex-wrap gap-1.5">
                            {src.requires_school && Number(src.school_percentage || 0) > 0 && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                School {src.school_percentage}%
                              </Badge>
                            )}
                            {Array.isArray(src.role_distributions) && src.role_distributions.length > 0 ? (
                              src.role_distributions.map((rd, idx) => (
                                <Badge key={rd.id || `${rd.role}-${idx}`} variant="secondary">
                                  {rd.role_label || rd.role.replace(/_/g, " ")} {rd.percentage}%
                                  {rd.calculated_amount !== undefined ? ` (${formatINR(rd.calculated_amount)})` : ""}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-muted-foreground">No dynamic role splits</span>
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground mt-1 block">
                            Total: {src.total_percentage ?? "100.00"}%
                          </span>
                        </td>
                        <td className="py-3 pr-4 align-top">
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
                          <td
                            className="py-3 text-right whitespace-nowrap align-top"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              {isSeminarRow && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs gap-1 mr-1"
                                  onClick={() => navigate(`/incentives/sources/${src.id}/schools`)}
                                >
                                  <Building2 className="w-3.5 h-3.5 text-primary" />
                                  Schools
                                </Button>
                              )}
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
                    );
                  })}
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
              Staff role splits are calculated on distributable amount = max(0, total incentive − commission amount).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                <p className="text-[11px] text-muted-foreground">
                  Source name will be saved as <strong>{resolvedSourceName}</strong>.
                </p>
              </div>

              {!isSeminarType && (
                <div className="space-y-1.5">
                  <Label>Reference Amount (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.commission_amount ?? ""}
                    onChange={(e) => setForm((p) => ({ ...p, commission_amount: e.target.value }))}
                    placeholder="e.g. 4000.00"
                  />
                </div>
              )}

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

            {/* Yearly Breakdown (Always auto-applied) */}
            {activeBreakdown ? (
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-2.5 text-xs">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground">
                    Auto-applied from {activeBreakdown.year} Yearly Breakdown
                  </p>
                  <p className="text-muted-foreground">
                    Total Pool:{" "}
                    <strong className="font-mono text-foreground">
                      {formatINR(activeBreakdown.total_incentive_amount)}
                    </strong>{" "}
                    · {(activeBreakdown.role_distributions || []).length} staff role(s)
                  </p>
                  {(activeBreakdown.role_distributions || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {activeBreakdown.role_distributions.map((r, idx) => (
                        <Badge key={r.id || `${r.role}-${idx}`} variant="secondary" className="text-[11px]">
                          {r.role_label || r.role.replace(/_/g, " ")} {r.percentage}%
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  No active Yearly Breakdown found for {new Date().getFullYear()}. Please configure it under the <strong>Yearly Breakdown</strong> tab first.
                </span>
              </div>
            )}

            {/* Distributable Preview */}
            <div className={`grid gap-2 p-3 rounded-xl bg-muted/30 border border-border text-xs ${isSeminarType ? "grid-cols-2" : "grid-cols-3"}`}>
              <div>
                <span className="text-muted-foreground block">Total Pool</span>
                <span className="font-bold font-mono">{formatINR(effectiveTotalAmount)}</span>
              </div>
              {isSeminarType ? (
                <div>
                  <span className="text-muted-foreground block">Commission</span>
                  <span className="font-medium text-foreground">Per School Slabs & Bonus</span>
                </div>
              ) : (
                <>
                  <div>
                    <span className="text-muted-foreground block">Commission Deducted</span>
                    <span className="font-bold font-mono text-amber-700">-{formatINR(effectiveCommissionAmount)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Distributable to Staff</span>
                    <span className="font-bold font-mono text-emerald-700">{formatINR(distributablePreview)}</span>
                  </div>
                </>
              )}
            </div>

            {isCommissionExhausted && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 flex items-start gap-2 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Commission amount is greater than or equal to the total pool, and <strong>no staff entries</strong> will be created (0% distribution).
                </span>
              </div>
            )}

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
            <Button
              onClick={handleSave}
              disabled={saving || (!editingSource && !activeBreakdown)}
            >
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
