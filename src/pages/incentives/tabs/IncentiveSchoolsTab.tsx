import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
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
import { useAuth } from "@/hooks/useAuth";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import type {
  IncentiveSchool,
  IncentiveSchoolPayload,
  SchoolContactPerson,
  SchoolPayoutDestination,
} from "@/types/incentives";
import { extractApiError, formatINR } from "../components/incentiveUtils";
import SchoolExcelUploadDialog from "../components/SchoolExcelUploadDialog";

interface IncentiveSchoolsTabProps {
  isSuperAdmin: boolean;
  sourceId?: string;
  onDataChanged?: () => void;
}

const MAX_CONTACT_PERSONS = 3;

const EMPTY_CONTACT: SchoolContactPerson = { name: "", phone: "", email: "" };

const normalizeSchoolContacts = (sch: IncentiveSchool): SchoolContactPerson[] => {
  if (Array.isArray(sch.contact_persons) && sch.contact_persons.length > 0) {
    return sch.contact_persons.slice(0, MAX_CONTACT_PERSONS).map((c) => ({
      name: c.name || "",
      phone: c.phone || "",
      email: c.email || "",
    }));
  }
  const rows: SchoolContactPerson[] = [];
  if (sch.contact_person || sch.contact_phone || sch.contact_email) {
    rows.push({
      name: sch.contact_person || "",
      phone: sch.contact_phone || "",
      email: sch.contact_email || "",
    });
  }
  if (sch.contact_person_2 || sch.contact_phone_2 || sch.contact_email_2) {
    rows.push({
      name: sch.contact_person_2 || "",
      phone: sch.contact_phone_2 || "",
      email: sch.contact_email_2 || "",
    });
  }
  if (sch.contact_person_3 || sch.contact_phone_3 || sch.contact_email_3) {
    rows.push({
      name: sch.contact_person_3 || "",
      phone: sch.contact_phone_3 || "",
      email: sch.contact_email_3 || "",
    });
  }
  return rows.length > 0 ? rows : [{ ...EMPTY_CONTACT }];
};

interface InternalUserOption {
  id: string;
  full_name?: string;
  name?: string;
  email?: string;
  employee_id?: string;
  role?: string;
}

const EXCLUDED_USER_ROLES = new Set(["student", "parent", "parents"]);

const EMPTY_SCHOOL: IncentiveSchoolPayload = {
  name: "",
  city: "",
  address: "",
  google_map_link: "",
  branch: null,
  contact_person: "",
  contact_phone: "",
  contact_email: "",
  payout_to: "school",
  agent_name: "",
  agent_contact: "",
  seminar_taken_by: null,
  seminar_reference_by: null,
  commission_slab_1_to_5: "0",
  commission_slab_6_to_10: "0",
  commission_slab_above_10: "0",
  bonus_pct_twelfth_90_plus: "0",
  bonus_pct_twelfth_80_to_90: "0",
  bonus_pct_cbse: "0",
  bonus_pct_english_medium: "0",
  is_active: true,
};

export default function IncentiveSchoolsTab({
  isSuperAdmin,
  sourceId,
  onDataChanged,
}: IncentiveSchoolsTabProps) {
  const toast = useToast();
  const { user } = useAuth();

  const storageKey = getFilterStorageKey(
    sourceId ? `incentives_schools_${sourceId}` : "incentives_schools",
    user?.id
  );
  const persistedFilters = loadPersistedFilters(storageKey, {
    search: "",
    activeFilter: "all",
  });

  const [schools, setSchools] = useState<IncentiveSchool[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(persistedFilters.search);
  const [activeFilter, setActiveFilter] = useState(persistedFilters.activeFilter);

  useEffect(() => {
    savePersistedFilters(storageKey, { search, activeFilter });
  }, [storageKey, search, activeFilter]);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [internalUsers, setInternalUsers] = useState<InternalUserOption[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [excelOpen, setExcelOpen] = useState(false);
  const [editing, setEditing] = useState<IncentiveSchool | null>(null);
  const [form, setForm] = useState<IncentiveSchoolPayload>(EMPTY_SCHOOL);
  const [contacts, setContacts] = useState<SchoolContactPerson[]>([{ ...EMPTY_CONTACT }]);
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
    if (!dialogOpen) return;
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const baseURL = import.meta.env.VITE_APP_BASE_URL || "";

    const requests: Promise<unknown>[] = [];
    if (branches.length === 0) {
      requests.push(
        axiosRequest({
          baseURL,
          method: "GET",
          url: API.DROPDOWNS.AUTH({ type: "branches" }),
          headers,
        })
          .then((res) => {
            const list = res.data?.branches || res.data?.data || res.data || [];
            setBranches(Array.isArray(list) ? list : []);
          })
          .catch(() => {})
      );
    }
    if (internalUsers.length === 0) {
      requests.push(
        axiosRequest({
          baseURL,
          method: "GET",
          url: `${API.USERS.LIST}?page_size=200`,
          headers,
        })
          .then((res) => {
            const rawList = res.data?.results || res.data?.data || res.data || [];
            const filtered = (Array.isArray(rawList) ? rawList : []).filter((u: any) => {
              const role = String(u?.role || "").toLowerCase();
              return u?.id && !EXCLUDED_USER_ROLES.has(role);
            });
            setInternalUsers(filtered);
          })
          .catch(() => {})
      );
    }
    if (requests.length > 0) {
      Promise.all(requests).catch(() => {});
    }
  }, [dialogOpen, branches.length, internalUsers.length]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_SCHOOL);
    setContacts([{ ...EMPTY_CONTACT }]);
    setDialogOpen(true);
  };

  const openEdit = (sch: IncentiveSchool) => {
    setEditing(sch);
    setContacts(normalizeSchoolContacts(sch));
    setForm({
      name: sch.name,
      city: sch.city || "",
      address: sch.address || "",
      google_map_link: sch.google_map_link || "",
      branch: sch.branch || null,
      contact_person: sch.contact_person || "",
      contact_phone: sch.contact_phone || "",
      contact_email: sch.contact_email || "",
      payout_to: sch.payout_to || "school",
      agent_name: sch.agent_name || "",
      agent_contact: sch.agent_contact || "",
      seminar_taken_by: sch.seminar_taken_by || null,
      seminar_reference_by: sch.seminar_reference_by || null,
      commission_slab_1_to_5: String(sch.commission_slab_1_to_5 ?? "0"),
      commission_slab_6_to_10: String(sch.commission_slab_6_to_10 ?? "0"),
      commission_slab_above_10: String(sch.commission_slab_above_10 ?? "0"),
      bonus_pct_twelfth_90_plus: String(sch.bonus_pct_twelfth_90_plus ?? "0"),
      bonus_pct_twelfth_80_to_90: String(sch.bonus_pct_twelfth_80_to_90 ?? "0"),
      bonus_pct_cbse: String(sch.bonus_pct_cbse ?? "0"),
      bonus_pct_english_medium: String(sch.bonus_pct_english_medium ?? "0"),
      is_active: sch.is_active,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("School name is required.");
      return;
    }
    if (form.payout_to === "agent" && !form.agent_name?.trim()) {
      toast.error("Reference name is required when payout destination is Agent.");
      return;
    }
    const mapUrl = form.google_map_link?.trim() || "";
    if (mapUrl && !/^https?:\/\/\S+$/i.test(mapUrl)) {
      toast.error("Please enter a valid Google Maps URL starting with http:// or https://.");
      return;
    }
    for (let i = 0; i < contacts.length; i += 1) {
      const email = contacts[i].email?.trim() || "";
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast.error(`Please enter a valid email for Contact Person ${i + 1}.`);
        return;
      }
    }

    const cleanedContacts = contacts
      .slice(0, MAX_CONTACT_PERSONS)
      .map((c) => ({
        name: c.name.trim(),
        phone: c.phone?.trim() || "",
        email: c.email?.trim() || "",
      }))
      .filter((c) => c.name || c.phone || c.email);

    const [c1, c2, c3] = cleanedContacts;

    const toFixed2 = (val: string | number | undefined) => {
      const n = Number(val || 0);
      return Number.isFinite(n) && n >= 0 ? n.toFixed(2) : "0.00";
    };

    const payload: IncentiveSchoolPayload = {
      name: form.name.trim(),
      city: form.city?.trim() || "",
      address: form.address?.trim() || "",
      google_map_link: mapUrl,
      branch: form.branch || null,
      contact_person: c1?.name || "",
      contact_phone: c1?.phone || "",
      contact_email: c1?.email || "",
      contact_person_2: c2?.name || "",
      contact_phone_2: c2?.phone || "",
      contact_email_2: c2?.email || "",
      contact_person_3: c3?.name || "",
      contact_phone_3: c3?.phone || "",
      contact_email_3: c3?.email || "",
      contact_persons: cleanedContacts,
      payout_to: form.payout_to || "school",
      agent_name: form.agent_name?.trim() || "",
      agent_contact: form.agent_contact?.trim() || "",
      seminar_taken_by: form.seminar_taken_by || null,
      seminar_reference_by: form.seminar_reference_by || null,
      commission_slab_1_to_5: toFixed2(form.commission_slab_1_to_5),
      commission_slab_6_to_10: toFixed2(form.commission_slab_6_to_10),
      commission_slab_above_10: toFixed2(form.commission_slab_above_10),
      bonus_pct_twelfth_90_plus: toFixed2(form.bonus_pct_twelfth_90_plus),
      bonus_pct_twelfth_80_to_90: toFixed2(form.bonus_pct_twelfth_80_to_90),
      bonus_pct_cbse: toFixed2(form.bonus_pct_cbse),
      bonus_pct_english_medium: toFixed2(form.bonus_pct_english_medium),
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

          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setExcelOpen(true)}
                  className="gap-1.5 h-9"
                >
                  <FileSpreadsheet className="w-4 h-4 text-primary" />
                  Bulk Upload Excel
                </Button>
                <Button size="sm" onClick={openCreate} className="gap-1.5 h-9">
                  <Plus className="w-4 h-4" />
                  Add School
                </Button>
              </>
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
                    <th className="py-2.5 pr-4">Payout To / Agent</th>
                    <th className="py-2.5 pr-4">Commission Slabs</th>
                    <th className="py-2.5 pr-4">Priority Bonus (%)</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isSuperAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {schools.map((sch) => (
                    <tr key={sch.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4 align-top">
                        <div className="font-semibold text-foreground">{sch.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {[sch.city, sch.branch_name || "All Branches"].filter(Boolean).join(" · ")}
                        </div>
                        {sch.google_map_link && (
                          <a
                            href={sch.google_map_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline mt-0.5"
                          >
                            <MapPin className="w-3 h-3 shrink-0" />
                            View on Map
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        )}
                        {normalizeSchoolContacts(sch)
                          .filter((c) => c.name || c.phone || c.email)
                          .map((c, idx) => (
                            <div key={idx} className="text-[11px] text-muted-foreground mt-0.5">
                              {[c.name, c.phone].filter(Boolean).join(" · ")}
                            </div>
                          ))}
                      </td>
                      <td className="py-3 pr-4 text-xs align-top">
                        <Badge
                          variant="outline"
                          className={
                            sch.payout_to === "agent"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }
                        >
                          {sch.payout_to_display || (sch.payout_to === "agent" ? "Agent" : "School")}
                        </Badge>
                        {sch.agent_name && (
                          <div className="mt-1 font-medium text-foreground">{sch.agent_name}</div>
                        )}
                        {sch.agent_contact && (
                          <div className="text-[11px] text-muted-foreground">{sch.agent_contact}</div>
                        )}
                        {(sch.seminar_taken_by_name || sch.seminar_reference_by_name) && (
                          <div className="mt-1.5 pt-1.5 border-t border-border/50 space-y-0.5 text-[11px]">
                            {sch.seminar_taken_by_name && (
                              <div className="text-muted-foreground">
                                Taken by: <span className="text-foreground font-medium">{sch.seminar_taken_by_name}</span>
                              </div>
                            )}
                            {sch.seminar_reference_by_name && (
                              <div className="text-muted-foreground">
                                Ref by: <span className="text-foreground font-medium">{sch.seminar_reference_by_name}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs font-mono align-top space-y-0.5">
                        <div>1–5: {formatINR(sch.commission_slab_1_to_5 || 0)}</div>
                        <div>6–10: {formatINR(sch.commission_slab_6_to_10 || 0)}</div>
                        <div>&gt;10: {formatINR(sch.commission_slab_above_10 || 0)}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs align-top space-y-0.5">
                        <div>1. 12th ≥90%: {sch.bonus_pct_twelfth_90_plus ?? "0"}%</div>
                        <div>2. 12th 80–90%: {sch.bonus_pct_twelfth_80_to_90 ?? "0"}%</div>
                        <div>3. CBSE: {sch.bonus_pct_cbse ?? "0"}%</div>
                        <div>4. English: {sch.bonus_pct_english_medium ?? "0"}%</div>
                      </td>
                      <td className="py-3 pr-4 align-top">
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
                        <td className="py-3 text-right whitespace-nowrap align-top">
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit School" : "Add Partner School"}</DialogTitle>
            <DialogDescription>
              Configure payout destination (School or Agent), tiered commission slabs, and priority bonus percentages (first match wins).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>School Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Delhi Public School"
                />
              </div>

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

              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input
                  value={form.address || ""}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="e.g. Bopal, Ahmedabad"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Google Maps Link (Optional)</Label>
                <Input
                  type="url"
                  value={form.google_map_link || ""}
                  onChange={(e) => setForm((p) => ({ ...p, google_map_link: e.target.value }))}
                  placeholder="https://maps.google.com/?q=..."
                />
              </div>
            </div>

            {/* Contact Persons (Up to 3) */}
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Label className="text-sm font-semibold">Contact Persons</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Add up to {MAX_CONTACT_PERSONS} school contact persons.
                  </p>
                </div>
                {contacts.length < MAX_CONTACT_PERSONS && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs gap-1"
                    onClick={() =>
                      setContacts((prev) =>
                        prev.length < MAX_CONTACT_PERSONS
                          ? [...prev, { ...EMPTY_CONTACT }]
                          : prev
                      )
                    }
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Contact Person
                  </Button>
                )}
              </div>

              <div className="space-y-3">
                {contacts.map((contact, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-background border border-border space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Contact Person {idx + 1}
                      </span>
                      {contacts.length > 1 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-destructive hover:bg-red-50"
                          onClick={() =>
                            setContacts((prev) => prev.filter((_, i) => i !== idx))
                          }
                          title={`Remove Contact Person ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Contact Person</Label>
                        <Input
                          value={contact.name}
                          onChange={(e) =>
                            setContacts((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, name: e.target.value } : row
                              )
                            )
                          }
                          placeholder={idx === 0 ? "e.g. Principal Verma" : "Full name"}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Contact Phone</Label>
                        <Input
                          value={contact.phone || ""}
                          onChange={(e) =>
                            setContacts((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, phone: e.target.value } : row
                              )
                            )
                          }
                          placeholder="e.g. 9876543200"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Contact Email</Label>
                        <Input
                          type="email"
                          value={contact.email || ""}
                          onChange={(e) =>
                            setContacts((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, email: e.target.value } : row
                              )
                            )
                          }
                          placeholder="e.g. principal@dps.edu"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payout Destination & Agent */}
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-3">
              <Label className="text-sm font-semibold">Payout Destination & Reference</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Payout To *</Label>
                  <Select
                    value={form.payout_to || "school"}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, payout_to: v as SchoolPayoutDestination }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="school">School</SelectItem>
                      <SelectItem value="agent">Reference</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Reference Name {form.payout_to === "agent" && "*"}
                  </Label>
                  <Input
                    value={form.agent_name || ""}
                    required={form.payout_to === "agent" ? true : false}
                    onChange={(e) => setForm((p) => ({ ...p, agent_name: e.target.value }))}
                    placeholder="e.g. Ramesh Bhai"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Reference Contact {form.payout_to === "agent" && "*"}</Label>
                  <Input
                    value={form.agent_contact || ""}
                    required={form.payout_to === "agent" ? true : false}
                    onChange={(e) => setForm((p) => ({ ...p, agent_contact: e.target.value }))}
                    placeholder="e.g. 9898001122"
                  />
                </div>
              </div>
            </div>

            {/* Seminar Attribution (Internal ERP Users) */}
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-3">
              <div>
                <Label className="text-sm font-semibold">Seminar Attribution (Optional)</Label>
                <p className="text-[11px] text-muted-foreground">
                  Assign internal ERP staff users who receive Seminar Taken By / Seminar Reference By incentive splits.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Seminar Taken By</Label>
                  <Select
                    value={form.seminar_taken_by || "none"}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, seminar_taken_by: v === "none" ? null : v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select ERP User" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {internalUsers.map((u) => {
                        const label = u.full_name || u.name || u.email || u.id;
                        const roleSuffix = u.role ? ` (${u.role.replace(/_/g, " ")})` : "";
                        return (
                          <SelectItem key={u.id} value={u.id}>
                            {label}
                            {roleSuffix}
                          </SelectItem>
                        );
                      })}
                      {form.seminar_taken_by &&
                        !internalUsers.some((u) => u.id === form.seminar_taken_by) && (
                          <SelectItem value={form.seminar_taken_by}>
                            {editing?.seminar_taken_by_name || form.seminar_taken_by}
                          </SelectItem>
                        )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Seminar Reference By</Label>
                  <Select
                    value={form.seminar_reference_by || "none"}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, seminar_reference_by: v === "none" ? null : v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select ERP User" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {internalUsers.map((u) => {
                        const label = u.full_name || u.name || u.email || u.id;
                        const roleSuffix = u.role ? ` (${u.role.replace(/_/g, " ")})` : "";
                        return (
                          <SelectItem key={u.id} value={u.id}>
                            {label}
                            {roleSuffix}
                          </SelectItem>
                        );
                      })}
                      {form.seminar_reference_by &&
                        !internalUsers.some((u) => u.id === form.seminar_reference_by) && (
                          <SelectItem value={form.seminar_reference_by}>
                            {editing?.seminar_reference_by_name || form.seminar_reference_by}
                          </SelectItem>
                        )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Tiered Base Commission Slabs */}
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-3">
              <Label className="text-sm font-semibold">
                Tiered Base Referral Amount Slabs (Annual Enrolled Students)
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">1–5 Students (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.commission_slab_1_to_5 ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, commission_slab_1_to_5: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">6–10 Students (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.commission_slab_6_to_10 ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, commission_slab_6_to_10: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">&gt;10 Students (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.commission_slab_above_10 ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, commission_slab_above_10: e.target.value }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* Priority Bonus Percentages */}
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-3">
              <div>
                <Label className="text-sm font-semibold">
                  Priority Bonus Percentages (First Match Wins)
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Priority order: 1. 12th ≥ 90% → 2. 12th 80–90% → 3. CBSE → 4. English Medium.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">1. 12th ≥ 90% (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.bonus_pct_twelfth_90_plus ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, bonus_pct_twelfth_90_plus: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">2. 12th 80–90% (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.bonus_pct_twelfth_80_to_90 ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, bonus_pct_twelfth_80_to_90: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">3. CBSE Board (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.bonus_pct_cbse ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, bonus_pct_cbse: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">4. English Medium (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.bonus_pct_english_medium ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, bonus_pct_english_medium: e.target.value }))
                    }
                  />
                </div>
              </div>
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

      <SchoolExcelUploadDialog
        open={excelOpen}
        onOpenChange={setExcelOpen}
        defaultSourceId={sourceId}
        onSuccess={() => {
          loadSchools();
          onDataChanged?.();
        }}
      />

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
