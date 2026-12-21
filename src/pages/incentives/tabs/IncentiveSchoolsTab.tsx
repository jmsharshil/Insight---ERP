import { useCallback, useEffect, useState } from "react";
import { Building2, Edit3, Loader2, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import type { IncentiveSchool, IncentiveSchoolPayload } from "@/types/incentives";
import { extractApiError } from "../components/incentiveUtils";

interface IncentiveSchoolsTabProps {
  isSuperAdmin: boolean;
  onDataChanged?: () => void;
}

const EMPTY_SCHOOL: IncentiveSchoolPayload = {
  name: "",
  city: "",
  address: "",
  branch: null,
  contact_person: "",
  contact_phone: "",
  contact_email: "",
  is_active: true,
};

export default function IncentiveSchoolsTab({
  isSuperAdmin,
  onDataChanged,
}: IncentiveSchoolsTabProps) {
  const toast = useToast();

  const [schools, setSchools] = useState<IncentiveSchool[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<IncentiveSchool | null>(null);
  const [form, setForm] = useState<IncentiveSchoolPayload>(EMPTY_SCHOOL);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IncentiveSchool | null>(null);

  const loadSchools = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incentiveService.listSchools({
        search: search.trim() || undefined,
        is_active: activeFilter === "all" ? undefined : activeFilter === "active",
        page_size: 100,
      });
      setSchools(res.data || []);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load schools."));
    } finally {
      setLoading(false);
    }
  }, [search, activeFilter, toast]);

  useEffect(() => {
    loadSchools();
  }, [loadSchools]);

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
    setForm(EMPTY_SCHOOL);
    setDialogOpen(true);
  };

  const openEdit = (sch: IncentiveSchool) => {
    setEditing(sch);
    setForm({
      name: sch.name,
      city: sch.city || "",
      address: sch.address || "",
      branch: sch.branch || null,
      contact_person: sch.contact_person || "",
      contact_phone: sch.contact_phone || "",
      contact_email: sch.contact_email || "",
      is_active: sch.is_active,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("School name is required.");
      return;
    }
    if (form.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email.trim())) {
      toast.error("Please enter a valid contact email.");
      return;
    }

    const payload: IncentiveSchoolPayload = {
      name: form.name.trim(),
      city: form.city?.trim() || "",
      address: form.address?.trim() || "",
      branch: form.branch || null,
      contact_person: form.contact_person?.trim() || "",
      contact_phone: form.contact_phone?.trim() || "",
      contact_email: form.contact_email?.trim() || "",
      is_active: form.is_active,
    };

    setSaving(true);
    try {
      if (editing) {
        await incentiveService.updateSchool(editing.id, payload);
        toast.success("School updated.");
      } else {
        await incentiveService.createSchool(payload);
        toast.success("School created.");
      }
      setDialogOpen(false);
      loadSchools();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save school."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await incentiveService.deleteSchool(deleteTarget.id);
      toast.success("School deleted.");
      setDeleteTarget(null);
      loadSchools();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete school."));
    }
  };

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
                placeholder="Search school name or city..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Select value={activeFilter} onValueChange={setActiveFilter}>
              <SelectTrigger className="w-40 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Schools</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <Button size="sm" onClick={openCreate} className="gap-1.5 h-9">
                <Plus className="w-4 h-4" />
                Add School
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={loadSchools} disabled={loading} className="h-9">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            Partner Schools ({schools.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading schools...</div>
          ) : schools.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">No partner schools found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">School Name</th>
                    <th className="py-2.5 pr-4">City / Branch</th>
                    <th className="py-2.5 pr-4">Contact</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isSuperAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {schools.map((sch) => (
                    <tr key={sch.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-foreground">{sch.name}</div>
                        {sch.address && (
                          <div className="text-xs text-muted-foreground">{sch.address}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div className="font-medium text-foreground">{sch.city || "—"}</div>
                        <div className="text-muted-foreground">{sch.branch_name || "All Branches"}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div className="font-medium text-foreground">{sch.contact_person || "—"}</div>
                        <div className="text-muted-foreground">
                          {[sch.contact_phone, sch.contact_email].filter(Boolean).join(" · ") || "—"}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant="outline"
                          className={
                            sch.is_active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-600"
                          }
                        >
                          {sch.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      {isSuperAdmin && (
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={() => openEdit(sch)}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-destructive hover:bg-red-50"
                              onClick={() => setDeleteTarget(sch)}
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

      {/* Create / Edit School Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit School" : "Add Partner School"}</DialogTitle>
            <DialogDescription>
              Partner schools can be linked to Seminar/Workshop or Other incentive sources and tracked in the payout ledger.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5 py-2">
            <div className="space-y-1.5">
              <Label>School Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Delhi Public School"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input
                  value={form.city || ""}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="e.g. Ahmedabad"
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

            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input
                value={form.address || ""}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="e.g. Bopal, Ahmedabad"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Contact Person</Label>
                <Input
                  value={form.contact_person || ""}
                  onChange={(e) => setForm((p) => ({ ...p, contact_person: e.target.value }))}
                  placeholder="e.g. Principal Verma"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Contact Phone</Label>
                <Input
                  value={form.contact_phone || ""}
                  onChange={(e) => setForm((p) => ({ ...p, contact_phone: e.target.value }))}
                  placeholder="e.g. 9876543200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Contact Email</Label>
              <Input
                type="email"
                value={form.contact_email || ""}
                onChange={(e) => setForm((p) => ({ ...p, contact_email: e.target.value }))}
                placeholder="e.g. principal@dps.edu"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <Label className="text-sm">Active School</Label>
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
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
              {editing ? "Update School" : "Create School"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete School"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
