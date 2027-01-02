import { useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useDispatch, useSelector } from "react-redux";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import {
  Users,
  UserPlus,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  Calendar as CalIcon,
  Clock,
  MapPin,
  FileText,
  ChevronRight,
  Loader2,
  RefreshCw,
  GripVertical,
  Pencil,
  Filter,
  X,
  FileSpreadsheet,
} from "lucide-react";

import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/common/StatCard";
import EditLeadDialog from "./EditLeadDialog";
import { AppDispatch, RootState } from "@/store";
import { crmActions, leadActions } from "@/redux/actions";
import {
  setCRMAnalytics,
  setCRMLoading,
  setCRMError,
  setLeads,
  setLeadsLoading,
  setLeadsPagination,
  type CRMAnalytics,
  type APILead,
} from "@/redux/slices/crmSlice";
import { API } from "@/service/api";
import DataTable, { type DataTableColumn } from "@/components/common/DataTable";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { TableSkeleton } from "@/components/common/Skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { useUI } from "@/hooks/useUI";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { LEAD_STATUS_META, STAGE_COLORS, type LeadStatus } from "@/constants/dummy/crm";
import { formatDate, cn } from "@/lib/utils";

import LeadsTable from "./components/LeadsTable";
import AnalyticsTab from "./components/AnalyticsTab";
import KanbanBoard from "./components/KanbanBoard";
import LeadDetailSheet from "./components/LeadDetailSheet";
import TransferRequestsTab from "./components/TransferRequestsTab";
import SalesActivitiesTab from "./components/SalesActivitiesTab";
import ScholarshipsTab from "./components/ScholarshipsTab";
import ScholarshipConversionFields, {
  EMPTY_SCHOLARSHIP_FORM,
  validateScholarshipForm,
} from "./components/ScholarshipConversionFields";
import SalesExcelUploadDialog from "@/pages/incentives/components/SalesExcelUploadDialog";
import type { ScholarshipFormValues } from "@/types/crm";

/* ─── Stage config ───────────────────────────────────────────── */

const STAGES: LeadStatus[] = [
  "new",
  "contacted",
  "interested",
  "visit",
  "visited",
  "follow_up",
  "converted",
  "lost",
];
const COURSE_LABELS: Record<string, string> = {
  cs_executive: "CS Executive",
  cs_professional: "CS Professional",
  cseet: "CSEET",
};

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function CRMPage() {
  const { setPageTitle } = useUI();
  const { user } = useAuth();
  const toast = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const { analytics, leads, leadsLoading, count, pageSize, currentPage } = useSelector(
    (state: RootState) => state.crm
  );

  const canReviewTransfers = ["super_admin", "branch_manager", "sales_senior_executive"].includes(
    user?.role || ""
  );

  const filteredLeads = useMemo(() => {
    if (!user || user.role === "super_admin" || !user.branch) return leads;
    return leads.filter((l: any) => {
      const branchId = typeof l.branch === "object" && l.branch !== null ? l.branch.id : l.branch;
      return branchId === user.branch;
    });
  }, [leads, user]);

  const [searchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const urlLeadId = searchParams.get("leadId");

  const crmStorageKey = getFilterStorageKey("crm_page", user?.id);
  const crmPageStorageKey = `${crmStorageKey}:page`;
  const validTabs = ["table", "pipeline", "analytics", "field-activities", "transfer-requests", "scholarships"];
  const isCounsellor = user?.role === "counsellor";
  const canViewScholarships = Boolean(
    user &&
      [
        "super_admin",
        "counsellor",
        "branch_manager",
        "cmo",
        "associate_bdm",
        "senior_bdm",
        "deputy_bdm",
      ].includes(user.role)
  );
  const persistedCrmState = loadPersistedFilters(crmStorageKey, {
    tab: "table",
    stageFilter: "all",
  });
  const savedCrmPage = Number(loadPersistedFilters(crmPageStorageKey, { page: 1 }).page);
  const initialPage = Number.isFinite(savedCrmPage) && savedCrmPage >= 1 ? savedCrmPage : 1;

  const isUrlTabValid =
    Boolean(urlTab) &&
    validTabs.includes(urlTab as string) &&
    (urlTab !== "transfer-requests" || canReviewTransfers) &&
    (urlTab !== "scholarships" || canViewScholarships);

  const initialTab = isUrlTabValid
    ? (urlTab as string)
    : validTabs.includes(persistedCrmState.tab) &&
        (persistedCrmState.tab !== "transfer-requests" || canReviewTransfers) &&
        (persistedCrmState.tab !== "scholarships" || canViewScholarships)
      ? persistedCrmState.tab
      : "table";

  const initialStageFilter = initialTab === "pipeline" ? "all" : persistedCrmState.stageFilter;

  const [tab, setTab] = useState(initialTab);
  const [stageFilter, setStageFilter] = useState(initialStageFilter);

  useEffect(() => {
    savePersistedFilters(crmStorageKey, { tab, stageFilter });
  }, [crmStorageKey, tab, stageFilter]);
  const [selectedLead, setSelectedLead] = useState<APILead | null>(null);
  const [isLeadDetailLoading, setIsLeadDetailLoading] = useState(false);
  const [isEditLeadOpen, setIsEditLeadOpen] = useState(false);
  const [excelUploadOpen, setExcelUploadOpen] = useState(false);

  const [pendingMove, setPendingMove] = useState<{ leadId: string; stage: string } | null>(null);
  const [moveNote, setMoveNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [scholarshipForm, setScholarshipForm] = useState<ScholarshipFormValues>(EMPTY_SCHOLARSHIP_FORM);
  const [moveSubmitting, setMoveSubmitting] = useState(false);

  useEffect(() => {
    setPageTitle("CRM & Pre-Admission");
  }, [setPageTitle]);

  /* ─── Fetch analytics ──────────────────────────────────────── */
  const fetchAnalytics = useCallback(() => {
    const endPoint =
      user && user.role === "branch_manager" && user.branch
        ? `${API.REPORTS.LEADS}${API.REPORTS.LEADS.includes("?") ? "&" : "?"}branch_id=${user.branch}`
        : API.REPORTS.LEADS;

    dispatch({
      type: crmActions.GET_CRM_ANALYTICS,
      method: "GET",
      endPoint: endPoint,
      auth: true,
      setLoading: (val: boolean) => dispatch(setCRMLoading(val)),
      getResponse: (res: any) => {
        if (res.data) dispatch(setCRMAnalytics(res.data));
      },
      getError: (err: any) => {
        dispatch(setCRMError(err.message));
        toast.error("Failed to load CRM analytics");
      },
    });
  }, [dispatch, toast, user]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  /* ─── Fetch leads list ─────────────────────────────────────── */
  const fetchLeads = useCallback(
    (page: number = 1, stage: string = stageFilter) => {
      savePersistedFilters(crmPageStorageKey, { page });
      const params = new URLSearchParams();
      params.set("page", String(page));
      if (user && user.role === "branch_manager" && user.branch) {
        params.set("branch_id", user.branch);
      }
      if (stage && stage !== "all") {
        params.set("current_stage", stage);
      }

      const endPoint = `${API.LEADS.LIST}?${params.toString()}`;

      dispatch({
        type: leadActions.GET_LEADS,
        method: "GET",
        endPoint: endPoint,
        auth: true,
        setLoading: (val: boolean) => dispatch(setLeadsLoading(val)),
        getResponse: (res: any) => {
          const leadsData = Array.isArray(res) ? res : (res?.data ?? res?.results ?? []);
          dispatch(setLeads(leadsData));
          dispatch(
            setLeadsPagination({
              count: res?.count ?? leadsData.length,
              pageSize: res?.page_size ?? 50,
              next: res?.next ?? null,
              previous: res?.previous ?? null,
              currentPage: page,
            })
          );
        },
        getError: (err: any) => {
          toast.error("Failed to load leads");
        },
      });
    },
    [dispatch, toast, user, stageFilter, crmPageStorageKey],
  );

  const handleStageChange = useCallback(
    (newStage: string) => {
      setStageFilter(newStage);
      fetchLeads(1, newStage);
    },
    [fetchLeads],
  );

  const handleStatCardClick = useCallback(
    (newStage: string) => {
      setTab("table");
      setStageFilter(newStage);
      fetchLeads(1, newStage);
    },
    [fetchLeads],
  );

  useEffect(() => {
    fetchLeads(initialPage, initialStageFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Support notification deep-links (?tab=... and ?leadId=...)
  useEffect(() => {
    const validTabs = ["table", "pipeline", "analytics", "field-activities", "transfer-requests", "scholarships"];
  const isCounsellor = user?.role === "counsellor";
  const canViewScholarships = Boolean(
    user &&
      [
        "super_admin",
        "counsellor",
        "branch_manager",
        "cmo",
        "associate_bdm",
        "senior_bdm",
        "deputy_bdm",
      ].includes(user.role)
  );
    if (urlTab && validTabs.includes(urlTab)) {
      if (urlTab === "transfer-requests" && !canReviewTransfers) return;
      setTab(urlTab);
    }
  }, [urlTab, canReviewTransfers]);

  useEffect(() => {
    if (!urlLeadId) return;
    setIsLeadDetailLoading(true);
    dispatch({
      type: leadActions.GET_LEAD_DETAILS,
      method: "GET",
      endPoint: API.LEADS.GET(urlLeadId),
      auth: true,
      getResponse: (res: any) => {
        setIsLeadDetailLoading(false);
        const lead = res?.data ?? res;
        if (lead?.id) setSelectedLead(lead);
      },
      getError: () => {
        setIsLeadDetailLoading(false);
      },
    });
  }, [urlLeadId, dispatch]);

  /* ─── Fetch single lead details ────────────────────────────── */
  const fetchLeadDetails = useCallback(
    (lead: APILead) => {
      // Show the sheet immediately with partial list data
      setSelectedLead(lead);
      setIsLeadDetailLoading(true);

      // Fetch full data in the background and update it silently
      dispatch({
        type: leadActions.GET_LEAD_DETAILS,
        method: "GET",
        endPoint: API.LEADS.GET(lead.id),
        auth: true,
        getResponse: (res: any) => {
          setIsLeadDetailLoading(false);
          if (res.data) setSelectedLead(res.data);
        },
        getError: (err: any) => {
          setIsLeadDetailLoading(false);
          toast.error("Failed to load full lead details");
        },
      });
    },
    [dispatch, toast],
  );

  /* ─── Stats from analytics ─────────────────────────────────── */
  const stats = useMemo(() => {
    if (analytics) {
      return {
        total: analytics.total_leads,
        new: analytics.new,
        contacted: analytics.contacted,
        interested: analytics.interested,
        visit: (analytics as any).visit || 0,
        visited: (analytics as any).visited || 0,
        follow_up: analytics.follow_up,
        converted: analytics.converted,
        lost: analytics.lost,
      };
    }
    const countByStage = (stage: string) => filteredLeads.filter((l) => l.current_stage === stage).length;
    return {
      total: count || filteredLeads.length,
      new: countByStage("new"),
      contacted: countByStage("contacted"),
      interested: countByStage("interested"),
      visit: countByStage("visit"),
      visited: countByStage("visited"),
      follow_up: countByStage("follow_up"),
      converted: countByStage("converted"),
      lost: countByStage("lost"),
    };
  }, [analytics, filteredLeads, count]);

  /* ─── Drag & Drop handler ──────────────────────────────────── */
  const onDragEnd = useCallback((result: DropResult) => {
    const { draggableId, source, destination } = result;
    if (!destination || source.droppableId === destination.droppableId) return;

    const targetStage = destination.droppableId;
    setPendingMove({ leadId: draggableId, stage: targetStage });
  }, []);

  const handleConfirmMove = useCallback(() => {
    if (!pendingMove) return;
    const { leadId, stage } = pendingMove;

    if (stage === "follow_up" && !followUpDate) {
      toast.error("Follow-up date and time is required");
      return;
    }
    if (stage === "visit" && !visitDate) {
      toast.error("Visit date and time is required");
      return;
    }
    if (!moveNote.trim()) {
      toast.error("Note is required");
      return;
    }

    const body: any = { stage, note: moveNote };
    if (stage === "follow_up" && followUpDate) {
      // Format datetime string slightly if needed, but standard datetime-local outputs "YYYY-MM-DDTHH:mm"
      // the backend might expect "YYYY-MM-DD HH:mm:ss", but let's pass it straight first or format it:
      body.followup_date = followUpDate.replace("T", " ") + ":00";
    }
    if (stage === "visit" && visitDate) {
      body.visit_date = visitDate.replace("T", " ") + ":00";
    }

    const canSubmitScholarship = stage === "converted" && isCounsellor;
    const hasScholarshipRequest = canSubmitScholarship && scholarshipForm.enabled;
    if (hasScholarshipRequest) {
      const { error, payload } = validateScholarshipForm(scholarshipForm);
      if (error) {
        toast.error(error);
        return;
      }
      if (payload) {
        Object.assign(body, payload);
      }
    }

    const leadToMove = leads.find((l) => String(l.id) === leadId);
    if (!leadToMove) return;

    const resetMoveDialog = () => {
      setPendingMove(null);
      setMoveNote("");
      setFollowUpDate("");
      setVisitDate("");
      setScholarshipForm(EMPTY_SCHOLARSHIP_FORM);
    };

    if (hasScholarshipRequest) {
      setMoveSubmitting(true);
      dispatch({
        type: "UPDATE_LEAD_STATUS",
        method: "PATCH",
        endPoint: API.LEADS.STATUS(leadId),
        auth: true,
        body,
        getResponse: (res: any) => {
          setMoveSubmitting(false);
          toast.success(
            res?.message || "Lead converted and scholarship request submitted for Super Admin approval."
          );
          resetMoveDialog();
          fetchAnalytics();
          fetchLeads(currentPage, stageFilter);
        },
        getError: (err: any) => {
          setMoveSubmitting(false);
          const apiErr = err?.response?.data;
          const msg =
            apiErr?.message ||
            (apiErr?.errors ? Object.values(apiErr.errors).flat().join(" ") : null) ||
            "Failed to update lead status";
          toast.error(msg);
        },
      } as any);
      return;
    }

    const leadsWithoutMoved = leads.filter((l) => String(l.id) !== leadId);
    const updatedLeads = [{ ...leadToMove, current_stage: stage }, ...leadsWithoutMoved];

    dispatch(setLeads(updatedLeads));
    toast.success(`Lead moved to ${LEAD_STATUS_META[stage as LeadStatus]?.label || stage}`);

    dispatch({
      type: "UPDATE_LEAD_STATUS",
      method: "PATCH",
      endPoint: API.LEADS.STATUS(leadId),
      auth: true,
      body,
      getResponse: () => {
        fetchAnalytics();
        fetchLeads(currentPage, stageFilter);
      },
      getError: () => {
        toast.error("Failed to update lead status");
        dispatch(setLeads(leads));
      },
    } as any);

    resetMoveDialog();
  }, [pendingMove, moveNote, followUpDate, visitDate, isCounsellor, scholarshipForm, leads, dispatch, toast, fetchAnalytics, currentPage, stageFilter, fetchLeads]);

  const pendingLead = pendingMove ? leads.find((l) => String(l.id) === pendingMove.leadId) : null;
  const pendingTitle =
    pendingLead && pendingMove ? (
      <span className="flex items-center gap-1.5 flex-wrap font-medium">
        Converting{" "}
        <span className="font-bold text-primary">
          {pendingLead.first_name} {pendingLead.surname}
        </span>{" "}
        from
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold",
            LEAD_STATUS_META[pendingLead.current_stage as LeadStatus]?.bg,
            LEAD_STATUS_META[pendingLead.current_stage as LeadStatus]?.color,
          )}
        >
          {LEAD_STATUS_META[pendingLead.current_stage as LeadStatus]?.label ||
            pendingLead.current_stage}
        </span>
        to
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold",
            LEAD_STATUS_META[pendingMove.stage as LeadStatus]?.bg,
            LEAD_STATUS_META[pendingMove.stage as LeadStatus]?.color,
          )}
        >
          {LEAD_STATUS_META[pendingMove.stage as LeadStatus]?.label || pendingMove.stage}
        </span>
      </span>
    ) : (
      "Change Lead Stage"
    );

  return (
    <div>
      <PageHeader
        title="CRM & Pre-Admission"
        subtitle="Manage inquiries through the admission pipeline."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() =>
                window.open("/insight/public/lead-inquiry-form", "_blank")
              }
              variant="default"
              className="gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Inquiry Form
            </Button>
            <Button
              onClick={() =>
                window.open("/insight/student/admission-form", "_blank")
              }
              variant="default"
              className="gap-2"
            >
              <FileText className="w-4 h-4" />
              Admission Form
            </Button>
            <Button
              onClick={() => setExcelUploadOpen(true)}
              variant="outline"
              className="gap-2"
            >
              <FileSpreadsheet className="w-4 h-4 text-primary" />
              Bulk Upload Excel
            </Button>
            <Button
              onClick={() => {
                fetchAnalytics();
                fetchLeads(currentPage, stageFilter);
              }}
              variant="outline"
              disabled={leadsLoading}
              className="gap-2"
            >
              {leadsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Refresh
            </Button>
          </div>
        }
      />

      {/* ─── Stat cards ─────────────────────────────────────── */}
      {tab !== "field-activities" && tab !== "transfer-requests" && tab !== "scholarships" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-6">
          <StatCard
            title="Total Leads"
            value={stats.total}
            icon={Users}
            onClick={() => handleStatCardClick("all")}
          />
          <StatCard
            title="New"
            value={stats.new}
            icon={UserPlus}
            onClick={() => handleStatCardClick("new")}
          />
          <StatCard
            title="Contacted"
            value={stats.contacted}
            icon={Phone}
            onClick={() => handleStatCardClick("contacted")}
          />
          <StatCard
            title={<span className="flex flex-wrap items-center gap-1.5">Interested <span className="inline-flex shrink-0 items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 uppercase tracking-wider leading-none">🔥 Hot</span></span>}
            value={stats.interested}
            icon={TrendingUp}
            iconBgClassName="bg-red-100"
            iconClassName="text-red-700"
            onClick={() => handleStatCardClick("interested")}
          />
          <StatCard
            title={<span className="flex flex-wrap items-center gap-1.5">Visit <span className="inline-flex shrink-0 items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 uppercase tracking-wider leading-none">🌡️ Warm</span></span>}
            value={stats.visit}
            icon={MapPin}
            iconBgClassName="bg-amber-100"
            iconClassName="text-amber-700"
            onClick={() => handleStatCardClick("visit")}
          />
          <StatCard
            title={<span className="flex flex-wrap items-center gap-1.5">Visited <span className="inline-flex shrink-0 items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 uppercase tracking-wider leading-none">🌡️ Warm</span></span>}
            value={stats.visited}
            icon={CheckCircle2}
            iconBgClassName="bg-amber-100"
            iconClassName="text-amber-700"
            onClick={() => handleStatCardClick("visited")}
          />
          <StatCard
            title={<span className="flex flex-wrap items-center gap-1.5">Follow Up <span className="inline-flex shrink-0 items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 uppercase tracking-wider leading-none">🌡️ Warm</span></span>}
            value={stats.follow_up}
            icon={Clock}
            iconBgClassName="bg-amber-100"
            iconClassName="text-amber-700"
            onClick={() => handleStatCardClick("follow_up")}
          />
          <StatCard
            title="Converted"
            value={stats.converted}
            icon={CheckCircle2}
            trendType="up"
            onClick={() => handleStatCardClick("converted")}
          />
          <StatCard
            title={<span className="flex flex-wrap items-center gap-1.5">Lost <span className="inline-flex shrink-0 items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 uppercase tracking-wider leading-none">🧊 Cold</span></span>}
            value={stats.lost}
            icon={XCircle}
            iconBgClassName="bg-blue-100"
            iconClassName="text-blue-700"
            onClick={() => handleStatCardClick("lost")}
          />
        </div>
      )}

      {/* ─── Tabs ────────────────────────────────────────────── */}
      <Tabs
        value={tab}
        onValueChange={(t) => {
          setTab(t);
          if (t === "pipeline" && stageFilter !== "all") {
            setStageFilter("all");
            fetchLeads(1, "all");
          }
        }}
      >
        <TabsList>
          <TabsTrigger value="table">Table</TabsTrigger>
          <TabsTrigger value="pipeline">Kanban Board</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="field-activities">Field Activities</TabsTrigger>
          {canReviewTransfers && (
            <TabsTrigger value="transfer-requests">Transfer Requests</TabsTrigger>
          )}
          {canViewScholarships && (
            <TabsTrigger value="scholarships">Scholarships</TabsTrigger>
          )}
        </TabsList>

        {/* Table View */}
        <TabsContent value="table">
          {/* Stage Filters Bar */}
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 mb-4 shadow-sm flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-semibold text-text-primary">Stage Filter:</span>
                {stageFilter !== "all" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleStageChange("all")}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reset filter
                  </Button>
                )}
              </div>

              {/* Mobile / Compact Select */}
              <div className="sm:hidden w-full">
                <Select value={stageFilter} onValueChange={handleStageChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Stage" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      All Stages ({stats.total})
                    </SelectItem>
                    {STAGES.map((s) => {
                      const meta = LEAD_STATUS_META[s];
                      const countForStage = (stats as any)[s] ?? 0;
                      return (
                        <SelectItem key={s} value={s}>
                          {meta?.label || s} ({countForStage})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Quick filter pill buttons */}
            <div className="hidden sm:flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStageChange("all")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 flex items-center gap-1.5 border",
                  stageFilter === "all"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-muted/40 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                )}
              >
                <span>All Stages</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-semibold leading-none",
                    stageFilter === "all"
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {stats.total}
                </span>
              </button>

              {STAGES.map((s) => {
                const meta = LEAD_STATUS_META[s];
                const stageCount = (stats as any)[s] ?? 0;
                const isSelected = stageFilter === s;

                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleStageChange(s)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 flex items-center gap-1.5 border",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-muted/40 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <span>{meta?.label || s}</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-semibold leading-none",
                        isSelected
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : cn(meta?.bg, meta?.color)
                      )}
                    >
                      {stageCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {leadsLoading && leads.length === 0 ? (
            <TableSkeleton rows={10} columns={8} className="mt-3" />
          ) : (
            <LeadsTable
              leads={filteredLeads}
              onView={(lead) => {
                setSelectedLead(lead);
                fetchLeadDetails(lead);
              }}
              onChangeStage={(lead, stage) => {
                setPendingMove({ leadId: String(lead.id), stage });
              }}
              onAssignSuccess={() => {
                fetchLeads(currentPage, stageFilter);
                fetchAnalytics();
              }}
              currentPage={currentPage}
              totalCount={count}
              pageSize={pageSize}
              onPageChange={(p) => fetchLeads(p, stageFilter)}
              loading={leadsLoading}
            />
          )}
        </TabsContent>

        {/* Pipeline (Kanban) */}
        <TabsContent value="pipeline">
          <KanbanBoard
            leads={filteredLeads}
            leadsLoading={leadsLoading}
            stages={STAGES}
            onDragEnd={onDragEnd}
            onView={(lead) => {
              setSelectedLead(lead);
              fetchLeadDetails(lead);
            }}
            onAssignSuccess={() => {
              fetchLeads(currentPage, "all");
              fetchAnalytics();
            }}
            currentPage={currentPage}
            totalCount={count}
            pageSize={pageSize}
            onPageChange={(p) => fetchLeads(p, "all")}
            stageTotals={stats}
          />
        </TabsContent>

        {/* Analytics */}
        <TabsContent value="analytics">
          <AnalyticsTab analytics={analytics} />
        </TabsContent>

        {/* Field Activities */}
        <TabsContent value="field-activities">
          <SalesActivitiesTab />
        </TabsContent>

        {/* Transfer Requests */}
        {canReviewTransfers && (
          <TabsContent value="transfer-requests">
            <TransferRequestsTab />
          </TabsContent>
        )}

        {/* Scholarships */}
        {canViewScholarships && (
          <TabsContent value="scholarships">
            <ScholarshipsTab />
          </TabsContent>
        )}
      </Tabs>

      {/* ─── Lead Detail Sheet ───────────────────────────────── */}
      <LeadDetailSheet
        lead={selectedLead}
        isLoading={isLeadDetailLoading}
        onClose={() => setSelectedLead(null)}
        onEditClick={() => setIsEditLeadOpen(true)}
        onChangeStage={(lead, stage) => {
          setPendingMove({ leadId: String(lead.id), stage });
        }}
      />

      {/* ─── Edit Lead Dialog ────────────────────────────────── */}
      <EditLeadDialog
        lead={selectedLead}
        open={isEditLeadOpen}
        onOpenChange={setIsEditLeadOpen}
        onSuccess={() => {
          fetchLeads(currentPage);
          fetchAnalytics();
          if (selectedLead) {
            fetchLeadDetails(selectedLead);
          }
        }}
      />

      {/* ─── Confirm Move Dialog ─────────────────────────────── */}
      <Dialog
        open={!!pendingMove}
        onOpenChange={(open) => {
          if (!open && !moveSubmitting) {
            setPendingMove(null);
            setMoveNote("");
            setFollowUpDate("");
            setVisitDate("");
            setScholarshipForm(EMPTY_SCHOLARSHIP_FORM);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading break-all whitespace-pre-wrap">
              {pendingTitle}
            </DialogTitle>
            <DialogDescription>
              Please provide a note for this stage change.
            </DialogDescription>
          </DialogHeader>
          <div className="pt-2 pb-1 space-y-3">
            {pendingMove?.stage === "follow_up" && (
              <div>
                <Label htmlFor="followUpDate" className="text-xs text-muted-foreground mb-1 block">
                  Follow Up Date & Time <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="followUpDate"
                  type="datetime-local"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="text-sm h-10"
                />
              </div>
            )}
            {pendingMove?.stage === "visit" && (
              <div>
                <Label htmlFor="visitDate" className="text-xs text-muted-foreground mb-1 block">
                  Visit Date & Time <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="visitDate"
                  type="datetime-local"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="text-sm h-10"
                />
              </div>
            )}
            <div>
              <Label htmlFor="note" className="text-xs text-muted-foreground mb-1 block">
                Note <span className="text-destructive">*</span>
              </Label>
              <Input
                id="note"
                placeholder="Enter note..."
                value={moveNote}
                onChange={(e) => setMoveNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !(pendingMove?.stage === "converted" && isCounsellor && scholarshipForm.enabled)) {
                    e.preventDefault();
                    handleConfirmMove();
                  }
                }}
                className="text-sm h-10"
              />
            </div>
            {pendingMove?.stage === "converted" && isCounsellor && (
              <ScholarshipConversionFields
                values={scholarshipForm}
                onChange={setScholarshipForm}
                existingScholarship={(pendingLead as any)?.scholarship || null}
              />
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              disabled={moveSubmitting}
              onClick={() => {
                setPendingMove(null);
                setMoveNote("");
                setFollowUpDate("");
                setVisitDate("");
                setScholarshipForm(EMPTY_SCHOLARSHIP_FORM);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmMove} disabled={moveSubmitting}>
              {moveSubmitting ? "Saving..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SalesExcelUploadDialog
        open={excelUploadOpen}
        onOpenChange={setExcelUploadOpen}
        onSuccess={() => {
          fetchLeads(1, stageFilter);
          fetchAnalytics();
        }}
      />
    </div>
  );
}
