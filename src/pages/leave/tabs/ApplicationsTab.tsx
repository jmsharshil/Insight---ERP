import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Plus, CheckCircle2, XCircle, Clock, FileText, Trash2, Pencil, Search, AlertCircle } from "lucide-react";
import { leaveActions } from "@/redux/actions";
import { dropdownActions } from "@/redux/actions";
import { API } from "@/service/api";
import {
  setApplications,
  setApplicationsLoading,
  addApplication,
  updateApplicationInList,
  removeApplication,
} from "@/redux/slices/leaveSlice";
import type { LeaveApplication } from "@/redux/slices/leaveSlice";
import type { RootState, AppDispatch } from "@/store";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import { TableSkeleton } from "@/components/common/Skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import {
  type FieldErrors,
  validateRequired,
  validateDateRange,
  validateTimeRange,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { FieldError, errorInputClass } from "@/components/common/FieldError";

const STATUS_BADGE: Record<string, string> = {
  approval_pending: "bg-yellow-100 text-yellow-700",
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  cancelled: "bg-gray-100 text-gray-500",
};

const LEAVE_TYPE_OPTS = [
  { value: "paid", label: "Paid Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "casual", label: "Unpaid/Casual Leave" },
];

const STUDENT_LEAVE_TYPE_OPTS = [
  { value: "casual", label: "Casual Leave" },
  { value: "medical", label: "Medical Leave" },
  { value: "emergency", label: "Emergency Leave" },
  { value: "exam", label: "Exam Leave" },
  { value: "mobile_usage", label: "Mobile Usage Permission" },
  { value: "uniform", label: "Uniform Leave" },
];

const STUDENT_LEAVE_ADMIN_ROLES = ["super_admin", "branch_manager", "parents", "parent"];
const ADMIN_ROLES = ["super_admin", "branch_manager", "cmo", "head_coordinator"];
const APPLY_ROLES = [
  "super_admin",
  "branch_manager",
  "cmo",
  "head_coordinator",
  "admin_senior_executive",
  "faculty",
  "front_desk",
  "counsellor",
  "student",
  "parents",
  "parent",
  "sales_senior_executive",
  "sales_executive",
  "tele_caller",
  "admin_executive",
  "exam_supervisor",
  "accountant",
];
const APPROVE_ROLES = ["super_admin", "branch_manager", "cmo", "head_coordinator"];

// Shared detail helpers
function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 border-b border-border/40 last:border-0">
      <p className="text-xs text-muted-foreground whitespace-nowrap">{label}</p>
      <p className="text-xs font-medium text-right">{value}</p>
    </div>
  );
}

function isStudentApplication(app?: Partial<LeaveApplication> | null): boolean {
  if (!app) return false;
  if (app.student_name || app.student || (app as any).student_id) return true;
  const applicantRole = app.applied_by_role || app.user_role;
  if (applicantRole === "student" || applicantRole === "parents" || applicantRole === "parent") return true;
  if (["medical", "emergency", "exam", "mobile_usage", "uniform"].includes(app.leave_type ?? "")) return true;
  return false;
}

function isSandwichLeave(app?: LeaveApplication | null): boolean {
  if (!app) return false;
  return Boolean(
    app.is_sandwich ||
      String(app.effective_leave_type || "").toLowerCase() === "sandwich",
  );
}

function getSandwichDates(app?: LeaveApplication | null): string[] {
  return Array.isArray(app?.sandwich_dates) ? app.sandwich_dates : [];
}

function LeaveApplicationDetail({
  item,
  isStudentLeave,
}: {
  item: LeaveApplication;
  isStudentLeave: boolean;
}) {
  const isSandwich = isSandwichLeave(item);
  const sandwichDates = getSandwichDates(item);
  const sandwichDays = Number(item.sandwich_days || 0);

  return (
    <div className="space-y-4 mt-4">
      <div className="space-y-1">
        <DetailRow label="Applicant" value={item.applied_by_name || item.student_name} />
        <DetailRow label="Leave Type" value={item.leave_type_display} />
        {(isSandwich ||
          (item.effective_leave_type_display &&
            item.effective_leave_type !== item.leave_type)) && (
          <DetailRow
            label="Effective Type"
            value={
              <Badge
                variant="outline"
                className="text-[11px] font-semibold bg-amber-50 text-amber-800 border-amber-300"
              >
                {item.effective_leave_type_display ||
                  item.effective_leave_type?.replace(/_/g, " ") ||
                  "Sandwich Leave"}
              </Badge>
            }
          />
        )}
        <DetailRow label="From" value={item.from_date} />
        <DetailRow label="To" value={item.to_date} />
        <DetailRow label="Total Days" value={item.total_days || "-"} />
        {isSandwich && (
          <DetailRow
            label="Sandwich Days"
            value={item.sandwich_days ?? (sandwichDays > 0 ? String(sandwichDays) : "-")}
          />
        )}
        <DetailRow
          label="Half Day"
          value={item.is_half_day ? `Yes (${item.half_day_session})` : "No"}
        />
        <DetailRow label="Auto Generated" value={item.is_auto_generated ? "Yes" : "No"} />
      </div>
      {isSandwich && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1.5 text-xs text-amber-900">
          <div className="flex items-center justify-between gap-2 font-semibold">
            <span>{item.effective_leave_type_display || "Sandwich Leave"} Applied</span>
            {sandwichDays > 0 && (
              <span className="font-mono">
                {sandwichDays} bridged {sandwichDays === 1 ? "day" : "days"}
              </span>
            )}
          </div>
          {sandwichDates.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-amber-800 font-medium">Sandwich Date(s):</span>
              {sandwichDates.map((sd, idx) => (
                <span
                  key={idx}
                  className="font-mono bg-white border border-amber-200 px-1.5 py-0.5 rounded text-[11px]"
                >
                  {sd}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      <div>
        <p className="text-xs text-muted-foreground mb-1">Status</p>
        <Badge className={`${STATUS_BADGE[item.status] ?? ""} text-xs capitalize`}>
          {item.status_display}
        </Badge>
      </div>
      <div>
        <p className="text-xs text-muted-foreground mb-1">Reason</p>
        <p className="text-sm bg-muted/30 rounded p-2">{item.reason || "No reason provided."}</p>
      </div>
      {item.rejection_reason && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Rejection Reason</p>
          <p className="text-sm bg-red-50 text-red-700 rounded p-2">{item.rejection_reason}</p>
        </div>
      )}
      <div className="border border-border rounded-lg p-3 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          Approval Trail
        </p>
        {isStudentLeave ? (
          <div className="flex items-center gap-2 text-sm">
            {item.status === "approved" ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            ) : item.status === "rejected" ? (
              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-yellow-500 shrink-0" />
            )}
            <span>Status — {item.status_display}</span>
            {item.reviewed_at && (
              <span className="text-xs text-muted-foreground ml-auto">
                {new Date(item.reviewed_at).toLocaleString()}
              </span>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-sm">
              {item.first_approved_at ? (
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-yellow-500 shrink-0" />
              )}
              <span>Step 1 — {item.first_approver_name || "Pending"}</span>
              {item.first_approved_at && (
                <span className="text-xs text-muted-foreground ml-auto">
                  {new Date(item.first_approved_at).toLocaleString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm">
              {item.status === "approved" ? (
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-yellow-500 shrink-0" />
              )}
              <span>Step 2 — {item.second_approver_name || "Pending"}</span>
              {item.second_approved_at && (
                <span className="text-xs text-muted-foreground ml-auto">
                  {new Date(item.second_approved_at).toLocaleString()}
                </span>
              )}
            </div>
          </>
        )}
      </div>
      {(item.supporting_document_url || item.proof_document_url) && (
        <a
          href={(item.supporting_document_url || item.proof_document_url) as string}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 text-sm text-primary underline"
        >
          <FileText className="w-4 h-4" /> View Supporting Document
        </a>
      )}
    </div>
  );
}

export default function ApplicationsTab({
  mode = "all_leaves",
}: {
  mode?: "my_leaves" | "all_leaves" | "staff_leaves" | "student_leaves";
}) {
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();
  const { user } = useAuth();
  const { applications, applicationsCount, applicationsLoading } = useSelector(
    (s: RootState) => s.leave,
  );

  const role = user?.role ?? "";
  const isSuperAdmin = role === "super_admin";
  const isAdmin = ADMIN_ROLES.includes(role);
  const isStudentUser = role === "student" || role === "parents" || role === "parent";
  const canApply = APPLY_ROLES.includes(role) || isSuperAdmin;
  const canApprove = APPROVE_ROLES.includes(role);
  const canManageStudentLeaves = STUDENT_LEAVE_ADMIN_ROLES.includes(role);

  const today = format(new Date(), "yyyy-MM-dd");
  const storageKey = getFilterStorageKey(`leave_applications_${mode}`, user?.id);
  const defaultFilters = {
    search: "",
    statusFilter: "",
    typeFilter: "",
    selectedBranch: "",
  };
  const initialFilters = loadPersistedFilters(storageKey, defaultFilters);

  // ── Filters & Subtabs ───────────────────────────────────────────────────
  const [search, setSearch] = useState(initialFilters.search);
  const [statusFilter, setStatusFilter] = useState(initialFilters.statusFilter);
  const [typeFilter, setTypeFilter] = useState(initialFilters.typeFilter);
  const [activeTab, setActiveTab] = useState<"staff" | "student">(
    mode === "student_leaves" ? "student" : "staff"
  );

  const isStudentContext =
    mode === "student_leaves" ||
    activeTab === "student" ||
    (mode === "my_leaves" && isStudentUser) ||
    (isStudentUser && mode !== "staff_leaves");

  // ── Dropdown data ────────────────────────────────────────────────────────
  const [branches, setBranches] = useState<{ id: string; name: string; city: string }[]>([]);
  const [selectedBranch, setSelectedBranch] = useState(initialFilters.selectedBranch);

  useEffect(() => {
    savePersistedFilters(storageKey, {
      search,
      statusFilter,
      typeFilter,
      selectedBranch,
    });
  }, [storageKey, search, statusFilter, typeFilter, selectedBranch]);

  useEffect(() => {
    if (isSuperAdmin) {
      dispatch({
        type: dropdownActions.GET_DROPDOWN,
        method: "GET",
        endPoint: "/api/v1/batches/dropdowns/",
        auth: true,
        getResponse: (res: any) => {
          const data = res?.data || res;
          if (data?.branches) setBranches(data.branches);
        },
        getError: () => {},
      });
    }
  }, [isSuperAdmin]);

  const isFirstActiveTabEffect = useRef(true);
  useEffect(() => {
    if (isFirstActiveTabEffect.current) {
      isFirstActiveTabEffect.current = false;
      return;
    }
    setStatusFilter("");
    setTypeFilter("");
    setSearch("");
  }, [activeTab]);

  // ── Drawer ───────────────────────────────────────────────────────────────
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerItem, setDrawerItem] = useState<LeaveApplication | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const handleRowClick = (app: LeaveApplication) => {
    setDrawerOpen(true);
    setDrawerItem(null);
    setDrawerLoading(true);
    const isStudentLeave = isStudentContext || isStudentApplication(app);
    dispatch({
      type: leaveActions.GET_LEAVE_DETAIL,
      method: "GET",
      endPoint: isStudentLeave ? API.LEAVE.STUDENT_DETAIL(app.id) : API.LEAVE.DETAIL(app.id),
      auth: true,
      getResponse: (res: any) => {
        setDrawerItem(res?.data ?? null);
        setDrawerLoading(false);
      },
      getError: (err: any) => {
        toast.error(err?.response?.data?.message || "Failed to load details");
        setDrawerLoading(false);
      },
    });
  };

  // ── Apply form ────────────────────────────────────────────────────────────
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);
  const [applyErrors, setApplyErrors] = useState<FieldErrors>({});
  const [applyForm, setApplyForm] = useState({
    leave_type: isStudentContext ? "casual" : "casual",
    from_date: "",
    to_date: "",
    is_half_day: false,
    half_day_session: "morning",
    reason: "",
    supporting_document: null as File | null,
    from_time: "",
    to_time: "",
    is_capable_of_proof: false,
    parent_consulted: false,
    parent_signature_date: "",
    student_id: user?.linked_students?.[0] || "",
  });

  // ── Edit form ─────────────────────────────────────────────────────────────
  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<LeaveApplication | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editErrors, setEditErrors] = useState<FieldErrors>({});

  // ── Reject dialog ─────────────────────────────────────────────────────────
  const [rejectTarget, setRejectTarget] = useState<LeaveApplication | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectLoading, setRejectLoading] = useState(false);
  const [rejectError, setRejectError] = useState<string | undefined>(undefined);

  // ── Confirm dialogs ───────────────────────────────────────────────────────
  const [cancelTarget, setCancelTarget] = useState<LeaveApplication | null>(null);
  const [approveTarget, setApproveTarget] = useState<LeaveApplication | null>(null);
  const [approveLoading, setApproveLoading] = useState(false);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchApplications = (overrides?: {
    search?: string;
    statusFilter?: string;
    typeFilter?: string;
  }) => {
    const activeStatus = overrides?.statusFilter !== undefined ? overrides.statusFilter : statusFilter;
    const activeType = overrides?.typeFilter !== undefined ? overrides.typeFilter : typeFilter;
    const activeSearch = overrides?.search !== undefined ? overrides.search : search;
    const params = new URLSearchParams();
    if (activeStatus) params.append("status", activeStatus);
    if (activeType) params.append("leave_type", activeType);
    if (activeSearch) params.append("search", activeSearch);
    const qs = params.toString() ? "?" + params.toString() : "";
    const isStudentFetch = isStudentContext;

    dispatch({
      type: leaveActions.GET_LEAVES,
      method: "GET",
      endPoint: isStudentFetch ? `${API.LEAVE.STUDENT_LIST}${qs}` : `${API.LEAVE.LIST}${qs}`,
      auth: true,
      setLoading: (v: boolean) => dispatch(setApplicationsLoading(v)),
      getResponse: (res: any) => {
        const data = Array.isArray(res?.data) ? res.data : (res?.data?.data ?? []);
        const count = res?.count ?? data.length;
        dispatch(setApplications({ data, count }));
      },
      getError: (err: any) =>
        toast.error(err?.response?.data?.message || "Failed to load applications"),
    });
  };

  useEffect(() => {
    fetchApplications();
  }, [statusFilter, typeFilter, activeTab, isStudentContext]);

  // ── Submit leave — FIXED branch_id ───────────────────────────────────────
  const handleApply = () => {
    const isStudentSubmit =
      isStudentContext ||
      isStudentUser ||
      ["medical", "emergency", "exam", "mobile_usage", "uniform"].includes(applyForm.leave_type) ||
      Boolean(applyForm.student_id);

    const errors = cleanErrors({
      branch_id: isSuperAdmin && !selectedBranch ? "Please select a branch above." : undefined,
      student_id:
        role === "parents" && user?.linked_students && user.linked_students.length > 1
          ? validateRequired(applyForm.student_id, "Student")
          : undefined,
      leave_type: validateRequired(applyForm.leave_type, "Leave type"),
      from_date:
        validateRequired(applyForm.from_date, "From date") ||
        (applyForm.from_date < today ? "From date cannot be in the past." : undefined),
      to_date:
        validateRequired(applyForm.to_date, "To date") ||
        validateDateRange(applyForm.from_date, applyForm.to_date, "From date", "To date"),
      to_time:
        isStudentSubmit &&
        applyForm.from_date &&
        applyForm.to_date &&
        applyForm.from_date === applyForm.to_date &&
        applyForm.from_time &&
        applyForm.to_time
          ? validateTimeRange(applyForm.from_time, applyForm.to_time)
          : undefined,
      reason: validateRequired(applyForm.reason, "Reason"),
    });

    if (hasErrors(errors)) {
      setApplyErrors(errors);
      toast.error(firstError(errors) || "Please fix the highlighted errors.");
      return;
    }
    setApplyErrors({});

    const formData = new FormData();
    formData.append("leave_type", applyForm.leave_type);
    formData.append("from_date", applyForm.from_date);
    formData.append("to_date", applyForm.to_date);
    formData.append("reason", applyForm.reason);

    if (isStudentSubmit) {
      if (applyForm.student_id) formData.append("student_id", applyForm.student_id);
      if (applyForm.from_time) formData.append("from_time", applyForm.from_time);
      if (applyForm.to_time) formData.append("to_time", applyForm.to_time);
      const isCapableOfProof =
        ["medical", "emergency", "exam"].includes(applyForm.leave_type) ||
        Boolean(applyForm.supporting_document);
      formData.append("is_capable_of_proof", String(isCapableOfProof));
      if (applyForm.supporting_document)
        formData.append("proof_document", applyForm.supporting_document);
    } else {
      formData.append("is_half_day", String(applyForm.is_half_day));
      if (applyForm.is_half_day) formData.append("half_day_session", applyForm.half_day_session);
      if (applyForm.supporting_document) {
        formData.append("is_capable_of_proof", "true");
        formData.append("supporting_document", applyForm.supporting_document);
      }
    }

    // ONLY send branch_id for super_admin
    if (isSuperAdmin && selectedBranch) formData.append("branch_id", selectedBranch);

    dispatch({
      type: leaveActions.SUBMIT_LEAVE,
      method: "POST",
      endPoint: isStudentSubmit ? API.LEAVE.STUDENT_LIST : API.LEAVE.LIST,
      body: formData,
      auth: true,
      setLoading: (v: boolean) => setApplyLoading(v),
      getResponse: (res: any) => {
        if (res?.success && res?.data) {
          dispatch(addApplication(res.data));
          toast.success("Leave application submitted.");
          setApplyOpen(false);
          setApplyForm({
            leave_type: isStudentSubmit ? "casual" : "casual",
            from_date: "",
            to_date: "",
            is_half_day: false,
            half_day_session: "morning",
            reason: "",
            supporting_document: null,
            from_time: "",
            to_time: "",
            is_capable_of_proof: false,
            parent_consulted: false,
            parent_signature_date: "",
            student_id: user?.linked_students?.[0] || "",
          });
          fetchApplications();
        } else {
          toast.error("Failed to submit application.");
        }
      },
      getError: (err: any) =>
        toast.error(err?.response?.data?.message || "Failed to submit leave application"),
    });
  };

  // ── Edit ──────────────────────────────────────────────────────────────────
  const handleEdit = () => {
    if (!editTarget) return;
    const errors = cleanErrors({
      from_date:
        validateRequired(editTarget.from_date, "From date") ||
        (editTarget.from_date < today ? "From date cannot be in the past." : undefined),
      to_date:
        validateRequired(editTarget.to_date, "To date") ||
        validateDateRange(editTarget.from_date, editTarget.to_date, "From date", "To date"),
      reason: validateRequired(editTarget.reason, "Reason"),
    });
    if (hasErrors(errors)) {
      setEditErrors(errors);
      toast.error(firstError(errors) || "Please fix the highlighted errors.");
      return;
    }
    setEditErrors({});
    const isStudentLeave = isStudentContext || isStudentApplication(editTarget);
    dispatch({
      type: leaveActions.UPDATE_LEAVE,
      method: "PATCH",
      endPoint: isStudentLeave
        ? API.LEAVE.STUDENT_DETAIL(editTarget.id)
        : API.LEAVE.DETAIL(editTarget.id),
      body: {
        from_date: editTarget.from_date,
        to_date: editTarget.to_date,
        reason: editTarget.reason,
      },
      auth: true,
      setLoading: (v: boolean) => setEditLoading(v),
      getResponse: (res: any) => {
        if (res?.data) {
          dispatch(updateApplicationInList(res.data));
          toast.success("Application updated.");
          setEditOpen(false);
        } else toast.error("Unexpected response.");
      },
      getError: (err: any) =>
        toast.error(err?.response?.data?.message || "Failed to update application"),
    });
  };

  // ── Cancel ────────────────────────────────────────────────────────────────
  const handleCancel = () => {
    if (!cancelTarget) return;
    const isStudentLeave = isStudentContext || isStudentApplication(cancelTarget);
    dispatch({
      type: leaveActions.CANCEL_LEAVE,
      method: "DELETE",
      endPoint: isStudentLeave
        ? API.LEAVE.STUDENT_DETAIL(cancelTarget.id)
        : API.LEAVE.DETAIL(cancelTarget.id),
      auth: true,
      getResponse: () => {
        dispatch(removeApplication(cancelTarget.id));
        toast.success("Leave cancelled.");
        setCancelTarget(null);
      },
      getError: (err: any) => toast.error(err?.response?.data?.message || "Failed to cancel leave"),
    });
  };

  // ── Approve ───────────────────────────────────────────────────────────────
  const handleApprove = () => {
    if (!approveTarget) return;
    const isStudentLeave = isStudentContext || isStudentApplication(approveTarget);
    dispatch({
      type: leaveActions.APPROVE_LEAVE,
      method: "POST",
      endPoint: isStudentLeave
        ? API.LEAVE.STUDENT_APPROVE(approveTarget.id)
        : API.LEAVE.APPROVE(approveTarget.id),
      auth: true,
      setLoading: (v: boolean) => setApproveLoading(v),
      getResponse: (res: any) => {
        toast.success(res?.message || "Leave approved.");
        setApproveTarget(null);
        fetchApplications();
      },
      getError: (err: any) => toast.error(err?.response?.data?.message || "Approval failed"),
    });
  };

  // ── Reject ────────────────────────────────────────────────────────────────
  const handleReject = () => {
    if (!rejectTarget) return;
    const reasonErr = validateRequired(rejectReason, "Rejection reason");
    if (reasonErr) {
      setRejectError(reasonErr);
      toast.error(reasonErr);
      return;
    }
    setRejectError(undefined);
    const isStudentLeave = isStudentContext || isStudentApplication(rejectTarget);
    dispatch({
      type: leaveActions.REJECT_LEAVE,
      method: "POST",
      endPoint: isStudentLeave ? API.LEAVE.STUDENT_REJECT(rejectTarget.id) : API.LEAVE.REJECT(rejectTarget.id),
      body: { rejection_reason: rejectReason },
      auth: true,
      setLoading: (v: boolean) => setRejectLoading(v),
      getResponse: (res: any) => {
        toast.success(res?.message || "Leave rejected.");
        setRejectTarget(null);
        setRejectReason("");
        fetchApplications();
      },
      getError: (err: any) => toast.error(err?.response?.data?.message || "Rejection failed"),
    });
  };

  const filtered = applications.filter((a) => {
    const sId = typeof a.student === "string" ? a.student : ((a as any).student_id || (a.student as any)?.id);
    const applicantId = typeof a.applied_by === "object" ? (a.applied_by as any)?.id : a.applied_by;
    const isMine =
      applicantId === user?.id ||
      a.applied_by === user?.id ||
      (!!sId && sId === user?.id) ||
      (!!sId && Array.isArray(user?.linked_students) && user.linked_students.includes(sId));

    const applicantRole = a.applied_by_role || a.user_role;
    const isStudentLeaveItem = isStudentContext || isStudentApplication(a);

    // Other than STUDENT_LEAVE_ADMIN_ROLES and student viewing own leave, no roles can view student leaves
    if (isStudentLeaveItem && !canManageStudentLeaves && role !== "student") {
      return false;
    }

    // In student_leaves mode, only show student leaves
    if (mode === "student_leaves" && !isStudentLeaveItem) {
      return false;
    }

    // In staff_leaves mode, only show staff leaves
    if (mode === "staff_leaves" && isStudentLeaveItem) {
      return false;
    }

    if (mode === "my_leaves") {
      const isStudentOrParent = isStudentUser;
      if (!isStudentOrParent && !isMine) {
        return false;
      }
    }
    if ((mode === "all_leaves" || mode === "staff_leaves") && isMine && activeTab === "staff") {
      return false;
    }

    if (role === "admin_senior_executive" && applicantRole === "branch_manager") {
      return false;
    }

    if (!search) return true;
    return (
      (a.applied_by_name || a.student_name)?.toLowerCase().includes(search.toLowerCase()) ||
      a.reason?.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-4">
      {/* Super admin branch selector */}
      {isSuperAdmin && (
        <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <Label className="text-xs whitespace-nowrap font-medium">Branch *</Label>
          <Select value={selectedBranch} onValueChange={setSelectedBranch}>
            <SelectTrigger className="h-9 text-sm w-56">
              <SelectValue placeholder="Select Branch" />
            </SelectTrigger>
            <SelectContent>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name} — {b.city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-blue-600">Required for super admin context</p>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={isStudentContext ? "Search student / reason..." : "Search applicant / reason..."}
              className="pl-8 h-9 text-sm w-56"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === "all" ? "" : v)}>
            <SelectTrigger className="h-9 text-sm w-44">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {isStudentContext ? (
                <SelectItem value="pending">Pending</SelectItem>
              ) : (
                <SelectItem value="approval_pending">Pending</SelectItem>
              )}
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          {!isStudentContext && (
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v === "all" ? "" : v)}>
              <SelectTrigger className="h-9 text-sm w-40">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {LEAVE_TYPE_OPTS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {isStudentContext && (
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v === "all" ? "" : v)}>
              <SelectTrigger className="h-9 text-sm w-40">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {STUDENT_LEAVE_TYPE_OPTS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            variant="outline"
            className="h-9 text-sm"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
              setTypeFilter("");
              clearPersistedFilters(storageKey);
              fetchApplications({ search: "", statusFilter: "", typeFilter: "" });
            }}
          >
            Clear
          </Button>
        </div>
        {canApply && (
          <Button
            onClick={() => { setApplyErrors({}); setApplyOpen(true); }}
            className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground text-sm gap-1.5"
          >
            <Plus className="w-4 h-4" /> Apply for Leave
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {mode === "my_leaves"
          ? `${filtered.length} personal application${filtered.length === 1 ? "" : "s"}`
          : mode === "student_leaves"
          ? `${applicationsCount} student application(s) total · ${filtered.length} shown`
          : `${filtered.length} staff application(s)`}
      </p>

      {/* Table */}
      {applicationsLoading ? (
        <TableSkeleton />
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                {[
                  mode === "my_leaves"
                    ? "Applicant (Me)"
                    : isStudentContext
                    ? "Student"
                    : "Applicant",
                  "Type",
                  "From",
                  "To",
                  "Days",
                  "Status",
                  isStudentContext ? "Review Status" : "1st Approval",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-muted-foreground text-sm">
                    {mode === "my_leaves"
                      ? "You haven't submitted any leave applications yet."
                      : mode === "student_leaves"
                      ? "No student leave applications found."
                      : "No staff leave applications found."}
                  </td>
                </tr>
              ) : (
                filtered.map((app, i) => {
                  const applicantRole = app.applied_by_role || app.user_role || "";
                  const applicantId = typeof app.applied_by === "object" ? (app.applied_by as any)?.id : app.applied_by;
                  const isOwnLeave = applicantId === user?.id || app.applied_by === user?.id;

                  let canApproveThis = false;
                  const isStudentLeaveType = isStudentContext || isStudentApplication(app);

                  if (isStudentLeaveType) {
                    if (canManageStudentLeaves && !isOwnLeave) {
                      if (role === "super_admin") {
                        canApproveThis = true;
                      } else if (role === "branch_manager") {
                        canApproveThis = app.parent_consulted === true;
                      } else if (role === "parents") {
                        canApproveThis = app.status === "pending" && app.parent_consulted === false;
                      }
                    }
                  } else if (canApprove && !isOwnLeave) {
                    if (role === "super_admin") {
                      canApproveThis = true;
                    } else if (["cmo", "associate_bdm", "senior_bdm", "deputy_bdm", "sales_executive", "sales_senior_executive", "counsellor", "tele_caller"].includes(applicantRole)) {
                      canApproveThis = !app.is_first_approval_done ? role === "cmo" : false;
                    } else if (applicantRole === "head_coordinator") {
                      canApproveThis = !app.is_first_approval_done ? role === "branch_manager" : false;
                    } else if (applicantRole === "branch_manager") {
                      canApproveThis = false; // already covered by super_admin block
                    } else {
                      canApproveThis = !app.is_first_approval_done ? role === "head_coordinator" : role === "branch_manager";
                    }
                  }

                  return (
                  <motion.tr
                    key={app.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.025 }}
                    onClick={() => handleRowClick(app)}
                    className="border-b border-border/50 hover:bg-muted/20 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 font-medium text-sm">
                      {app.applied_by_name || app.student_name}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      <div className="flex flex-col items-start gap-1">
                        <span>{app.leave_type_display}</span>
                        {isSandwichLeave(app) && (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-semibold bg-amber-50 text-amber-800 border-amber-300 py-0 h-4"
                          >
                            {app.effective_leave_type_display || "Sandwich Leave"}
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">{app.from_date}</td>
                    <td className="px-4 py-3">{app.to_date}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span>{app.total_days || "-"}</span>
                        {isSandwichLeave(app) && Number(app.sandwich_days || 0) > 0 && (
                          <span className="text-[10px] text-amber-700 font-medium whitespace-nowrap">
                            incl. {app.sandwich_days} sandwich
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`${STATUS_BADGE[app.status] ?? ""} text-xs capitalize`}>
                        {app.status_display}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {activeTab === "student" || role === "student" || role === "parents" ? (
                        app.status === "approved" || app.parent_consulted ? (
                          <span className="text-green-600 text-xs flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Done
                          </span>
                        ) : (
                          <span className="text-yellow-600 text-xs flex items-center gap-1">
                            <Clock className="w-3 h-3" />{" "}
                            {app.status === "pending" ? "Pending" : app.status_display}
                          </span>
                        )
                      ) : app.is_first_approval_done ? (
                        <span className="text-green-600 text-xs flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Done
                        </span>
                      ) : (
                        <span className="text-yellow-600 text-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </td>
                    {/* STOP propagation so row click doesn't fire from button clicks */}
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        {(canApproveThis || (role === "parents" && app.status === "pending" && app.parent_consulted === false)) &&
                          (app.status === "approval_pending" || app.status === "pending") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-7 h-7 text-green-600 hover:text-green-700"
                              onClick={() => setApproveTarget(app)}
                              title="Approve"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </Button>
                          )}
                        {(canApproveThis || (role === "parents" && app.status === "pending" && app.parent_consulted === false)) &&
                          (app.status === "approval_pending" || app.status === "pending") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-7 h-7 text-red-500 hover:text-red-600"
                              onClick={() => {
                                setRejectTarget(app);
                                setRejectReason("");
                                setRejectError(undefined);
                              }}
                              title="Reject"
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          )}
                        {isOwnLeave &&
                          (app.status === "approval_pending" || app.status === "pending") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-7 h-7"
                              onClick={() => {
                                setEditTarget(app);
                                setEditErrors({});
                                setEditOpen(true);
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        {isOwnLeave &&
                          (app.status === "approval_pending" || app.status === "pending") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-7 h-7 text-red-500"
                              onClick={() => setCancelTarget(app)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        {(app.supporting_document_url || app.proof_document_url) && (
                          <a
                            href={(app.supporting_document_url || app.proof_document_url) as string}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-7 h-7"
                              title="View Document"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Leave Application Details</SheetTitle>
          </SheetHeader>
          {drawerLoading ? (
            <div className="flex items-center justify-center h-40">
              <span className="text-muted-foreground text-sm animate-pulse">Loading…</span>
            </div>
          ) : drawerItem ? (
            <LeaveApplicationDetail
              item={drawerItem}
              isStudentLeave={isStudentContext || isStudentApplication(drawerItem)}
            />
          ) : (
            <p className="text-sm text-muted-foreground mt-4">No data found.</p>
          )}
        </SheetContent>
      </Sheet>

      {/* Apply Dialog */}
      <Dialog open={applyOpen} onOpenChange={(o) => { setApplyOpen(o); if (!o) setApplyErrors({}); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Apply for Leave</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {applyErrors.branch_id && <FieldError message={applyErrors.branch_id} />}
            {isStudentContext || ["medical", "emergency", "exam", "mobile_usage", "uniform"].includes(applyForm.leave_type) ? (
              <div className="space-y-3">
                {role === "parents" && user?.linked_students && user.linked_students.length > 1 && (
                  <div>
                    <Label className="text-xs mb-1 block">Select Student *</Label>
                    <Select
                      value={applyForm.student_id}
                      onValueChange={(v) => {
                        setApplyForm((f) => ({ ...f, student_id: v }));
                        setApplyErrors((err) => ({ ...err, student_id: undefined }));
                      }}
                    >
                      <SelectTrigger className={errorInputClass(Boolean(applyErrors.student_id), "h-9 text-sm")}>
                        <SelectValue placeholder="Select a student" />
                      </SelectTrigger>
                      <SelectContent>
                        {user.linked_students.map((id) => (
                          <SelectItem key={id} value={id}>
                            Student ({id.slice(0, 4)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={applyErrors.student_id} />
                  </div>
                )}
                <div>
                  <Label className="text-xs mb-1 block">Leave Type *</Label>
                  <Select
                    value={applyForm.leave_type}
                    onValueChange={(v) => {
                      setApplyForm((f) => ({ ...f, leave_type: v }));
                      setApplyErrors((err) => ({ ...err, leave_type: undefined }));
                    }}
                  >
                    <SelectTrigger className={errorInputClass(Boolean(applyErrors.leave_type), "h-9 text-sm")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STUDENT_LEAVE_TYPE_OPTS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={applyErrors.leave_type} />
                </div>
              </div>
            ) : (
              <div>
                <Label className="text-xs mb-1 block">Leave Type *</Label>
                <Select
                  value={applyForm.leave_type}
                  onValueChange={(v) => {
                    setApplyForm((f) => ({ ...f, leave_type: v }));
                    setApplyErrors((err) => ({ ...err, leave_type: undefined }));
                  }}
                >
                  <SelectTrigger className={errorInputClass(Boolean(applyErrors.leave_type), "h-9 text-sm")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAVE_TYPE_OPTS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={applyErrors.leave_type} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs mb-1 block">From Date *</Label>
                <Input
                  type="date"
                  min={today}
                  value={applyForm.from_date}
                  onChange={(e) => {
                    const newFromDate = e.target.value;
                    setApplyForm((f) => ({
                      ...f,
                      from_date: newFromDate,
                      ...(f.to_date && newFromDate > f.to_date ? { to_date: newFromDate } : {}),
                      ...(newFromDate !== f.to_date && { is_half_day: false }),
                    }));
                    setApplyErrors((err) => ({ ...err, from_date: undefined, to_date: undefined }));
                  }}
                  className={errorInputClass(Boolean(applyErrors.from_date), "h-9 text-sm")}
                />
                <FieldError message={applyErrors.from_date} />
              </div>
              <div>
                <Label className="text-xs mb-1 block">To Date *</Label>
                <Input
                  type="date"
                  min={applyForm.from_date || today}
                  value={applyForm.to_date}
                  onChange={(e) => {
                    const newToDate = e.target.value;
                    setApplyForm((f) => ({
                      ...f,
                      to_date: newToDate,
                      ...(newToDate !== f.from_date && { is_half_day: false }),
                    }));
                    setApplyErrors((err) => ({ ...err, to_date: undefined }));
                  }}
                  className={errorInputClass(Boolean(applyErrors.to_date), "h-9 text-sm")}
                />
                <FieldError message={applyErrors.to_date} />
              </div>
            </div>
            {isStudentContext || ["medical", "emergency", "exam", "mobile_usage", "uniform"].includes(applyForm.leave_type) ? (
              <>
                {applyForm.from_date &&
                  applyForm.to_date &&
                  applyForm.from_date === applyForm.to_date && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs mb-1 block">From Time</Label>
                        <Input
                          type="time"
                          value={applyForm.from_time}
                          onChange={(e) => {
                            setApplyForm((f) => ({ ...f, from_time: e.target.value }));
                            setApplyErrors((err) => ({ ...err, to_time: undefined }));
                          }}
                          className="h-9 text-sm"
                        />
                      </div>
                      <div>
                        <Label className="text-xs mb-1 block">To Time</Label>
                        <Input
                          type="time"
                          value={applyForm.to_time}
                          onChange={(e) => {
                            setApplyForm((f) => ({ ...f, to_time: e.target.value }));
                            setApplyErrors((err) => ({ ...err, to_time: undefined }));
                          }}
                          className={errorInputClass(Boolean(applyErrors.to_time), "h-9 text-sm")}
                        />
                        <FieldError message={applyErrors.to_time} />
                      </div>
                    </div>
                  )}
              </>
            ) : (
              (!applyForm.from_date || !applyForm.to_date || applyForm.from_date === applyForm.to_date) && (
                <>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="half_day"
                      checked={applyForm.is_half_day}
                      onChange={(e) => setApplyForm((f) => ({ ...f, is_half_day: e.target.checked }))}
                      className="w-4 h-4 accent-primary"
                    />
                    <Label htmlFor="half_day" className="text-sm cursor-pointer">
                      Half Day Leave
                    </Label>
                  </div>
                  {applyForm.is_half_day && (
                    <div>
                      <Label className="text-xs mb-1 block">Session *</Label>
                      <Select
                        value={applyForm.half_day_session}
                        onValueChange={(v) => setApplyForm((f) => ({ ...f, half_day_session: v }))}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">Morning</SelectItem>
                          <SelectItem value="afternoon">Afternoon</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )
            )}
            <div>
              <Label className="text-xs mb-1 block">Reason *</Label>
              <Textarea
                maxLength={500}
                value={applyForm.reason}
                onChange={(e) => {
                  setApplyForm((f) => ({ ...f, reason: e.target.value }));
                  setApplyErrors((err) => ({ ...err, reason: undefined }));
                }}
                rows={3}
                placeholder="Describe the reason for your leave..."
                className={errorInputClass(Boolean(applyErrors.reason), "text-sm resize-none")}
              />
              <FieldError message={applyErrors.reason} />
            </div>
            {(applyForm.leave_type === "sick" ||
              applyForm.leave_type === "medical" ||
              isStudentContext ||
              isStudentUser ||
              applyForm.is_capable_of_proof) && (
              <div>
                <Label className="text-xs mb-1 block">
                  {isStudentContext || isStudentUser
                    ? "Proof Document"
                    : "Supporting Document (required if > 2 days)"}
                </Label>
                <Input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) =>
                    setApplyForm((f) => ({
                      ...f,
                      supporting_document: e.target.files?.[0] ?? null,
                    }))
                  }
                  className="h-9 text-sm"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApplyOpen(false)} disabled={applyLoading}>
              Cancel
            </Button>
            <Button
              onClick={handleApply}
              disabled={applyLoading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {applyLoading ? "Submitting…" : "Submit Application"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={editOpen}
        onOpenChange={(o) => {
          setEditOpen(o);
          if (!o) {
            setEditTarget(null);
            setEditErrors({});
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Leave Application</DialogTitle>
          </DialogHeader>
          {editTarget && (
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs mb-1 block">From Date *</Label>
                  <Input
                    type="date"
                    min={today}
                    value={editTarget.from_date}
                    onChange={(e) => {
                      const newFromDate = e.target.value;
                      setEditTarget((p) =>
                        p
                          ? {
                              ...p,
                              from_date: newFromDate,
                              ...(p.to_date && newFromDate > p.to_date ? { to_date: newFromDate } : {}),
                            }
                          : null
                      );
                      setEditErrors((err) => ({ ...err, from_date: undefined, to_date: undefined }));
                    }}
                    className={errorInputClass(Boolean(editErrors.from_date), "h-9 text-sm")}
                  />
                  <FieldError message={editErrors.from_date} />
                </div>
                <div>
                  <Label className="text-xs mb-1 block">To Date *</Label>
                  <Input
                    type="date"
                    min={editTarget.from_date || today}
                    value={editTarget.to_date}
                    onChange={(e) => {
                      setEditTarget((p) => (p ? { ...p, to_date: e.target.value } : null));
                      setEditErrors((err) => ({ ...err, to_date: undefined }));
                    }}
                    className={errorInputClass(Boolean(editErrors.to_date), "h-9 text-sm")}
                  />
                  <FieldError message={editErrors.to_date} />
                </div>
              </div>
              <div>
                <Label className="text-xs mb-1 block">Reason *</Label>
                <Textarea
                  maxLength={500}
                  value={editTarget.reason}
                  onChange={(e) => {
                    setEditTarget((p) => (p ? { ...p, reason: e.target.value } : null));
                    setEditErrors((err) => ({ ...err, reason: undefined }));
                  }}
                  rows={3}
                  className={errorInputClass(Boolean(editErrors.reason), "text-sm resize-none")}
                />
                <FieldError message={editErrors.reason} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={editLoading}>
              Cancel
            </Button>
            <Button
              onClick={handleEdit}
              disabled={editLoading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {editLoading ? "Saving…" : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog
        open={!!rejectTarget}
        onOpenChange={(o) => {
          if (!o) {
            setRejectTarget(null);
            setRejectReason("");
            setRejectError(undefined);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Leave Application</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <Label className="text-xs mb-1 block">Rejection Reason *</Label>
            <Textarea
              maxLength={500}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                setRejectError(undefined);
              }}
              rows={3}
              placeholder="Explain the reason for rejection..."
              className={errorInputClass(Boolean(rejectError), "text-sm resize-none")}
            />
            <FieldError message={rejectError} />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
                setRejectError(undefined);
              }}
              disabled={rejectLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReject}
              disabled={rejectLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {rejectLoading ? "Rejecting…" : "Reject Leave"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!approveTarget}
        onOpenChange={(o) => !o && setApproveTarget(null)}
        title={`Approve leave for ${approveTarget?.applied_by_name || approveTarget?.student_name}?`}
        description={
          STUDENT_LEAVE_TYPE_OPTS.some((o) => o.value === approveTarget?.leave_type)
            ? "Approve this student leave request."
            : `${`Step ${role === "admin_senior_executive" ? "1 of 2" : "2 — Final"}. ${role !== "admin_senior_executive" ? "Leave balance will be deducted automatically." : "Branch Manager will complete final approval."}`}${
                isSandwichLeave(approveTarget)
                  ? ` Sandwich rule applies (${approveTarget?.total_days || 0} total days, including ${approveTarget?.sandwich_days || 0} bridged sandwich day(s)).`
                  : ""
              }`
        }
        confirmLabel="Approve"
        onConfirm={handleApprove}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title="Cancel this leave application?"
        description="This will withdraw your application. This action cannot be undone."
        confirmLabel="Cancel Leave"
        variant="danger"
        onConfirm={handleCancel}
      />
    </div>
  );
}
