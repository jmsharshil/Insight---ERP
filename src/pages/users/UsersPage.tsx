import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useUI } from "@/hooks/useUI";
import { useAuth } from "@/hooks/useAuth";
import { useDropdown } from "@/hooks/useDropdown";
import { userActions, dropdownActions } from "@/redux/actions";
import {
  setUsers,
  setUsersLoading,
  setUsersError,
  setSelectedUser,
  setSelectedUserLoading,
  updateUserInList,
  type UserRecord,
} from "@/redux/slices/usersSlice";
import { RootState, AppDispatch } from "@/store";
import PageHeader from "@/components/layout/PageHeader";
import { useToast } from "@/hooks/useToast";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  type PaginationState,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Search,
  Loader2,
  FileSearch,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Filter,
  X,
  Pencil,
  Save,
  XCircle,
  Upload,
  Camera,
  AlertTriangle,
  Info,
  Clock,
  Clock1,
} from "lucide-react";
import EmptyState from "@/components/common/EmptyState";

import { cn, formatDate } from "@/lib/utils";
import { TableSkeleton, SheetSkeleton } from "@/components/common/Skeletons";
import { ROLES } from "@/constants/roles";
import WeeklyScheduleEditor from "@/components/schedule/WeeklyScheduleEditor";
import type { WeeklySchedule } from "@/types/schedule";
import {
  normalizeWeeklySchedule,
  createDefaultWeeklySchedule,
  weeklyScheduleToFlatFields,
} from "@/utils/schedule";
import {
  type FieldErrors,
  sanitizePhone,
  sanitizePan,
  sanitizeAadhaar,
  sanitizeIfsc,
  sanitizeDigits,
  sanitizeDecimal,
  validateRequired,
  validateEmail,
  validatePhone,
  validatePan,
  validateAadhaar,
  validateIfsc,
  validateNonNegativeNumber,
  validateNumberRange,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { FieldError, errorInputClass } from "@/components/common/FieldError";

/* ─── Role choices ──────────────────────────────────────────── */

const ROLE_CHOICES = [
  { value: "super_admin", label: "Super Admin" },
  { value: "branch_manager", label: "Branch Manager" },
  { value: "admin_senior_executive", label: "Admin Senior Executive" },
  { value: "admin_executive", label: "Admin Executive" },
  { value: "front_desk", label: "Front Desk" },
  { value: "counsellor", label: "Counsellor" },
  { value: "sales_senior_executive", label: "Sales Senior Executive" },
  { value: "sales_executive", label: "Sales Executive" },
  { value: "tele_caller", label: "Tele Caller" },
  { value: "head_coordinator", label: "Head Coordinator" },
  { value: "senior_tele_caller", label: "Senior Tele Caller" },
  { value: "cmo", label: "CMO" },
  { value: "associate_bdm", label: "Associate Business Development Manager" },
  { value: "senior_bdm", label: "Senior Business Development Manager" },
  { value: "deputy_bdm", label: "Deputy Business Development Manager" },
  // { value: "printers", label: "Printers" },
  { value: "exam_supervisor", label: "Exam Supervisor" },
  { value: "paper_checker", label: "Paper Checker" },
  { value: "accountant", label: "Accountant" },
  { value: "student", label: "Student" },
  { value: "parents", label: "Parents" },
  { value: "faculty", label: "Faculty" },
  { value: "house_keeping", label: "House Keeping" },
  { value: "security", label: "Security" },
] as const;

const EMPLOYMENT_TYPE_CHOICES = [
  { value: "full_time", label: "Full Time" },
  { value: "part_time", label: "Part Time" },
  { value: "visiting", label: "Visiting" },
] as const;

const ALL_MODULES = [
  { id: "crm", label: "CRM" },
  { id: "calender", label: "Sales Calender" },
  { id: "students", label: "Students" },
  { id: "courses_batches", label: "Courses & Batches" },
  { id: "timetable", label: "Timetable" },
  { id: "attendance", label: "Attendance" },
  { id: "fees", label: "Fees" },
  { id: "exams", label: "Exams" },
  { id: "results", label: "Results" },
  { id: "faculty", label: "Faculty" },
  { id: "leave", label: "Leave" },
  { id: "chat", label: "Chat" },
  { id: "inventory", label: "Inventory" },
  { id: "notifications", label: "Notifications" },
  { id: "audit_logs", label: "Audit Logs" },
  { id: "payroll", label: "Payroll" },
  { id: "settings", label: "Settings" },
  { id: "users", label: "Users" },
  { id: "support", label: "Support" },
];

/* ─── Column definitions ────────────────────────────────────── */

const columns: ColumnDef<UserRecord>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 font-semibold"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Name <ArrowUpDown className="ml-2 h-3.5 w-3.5" />
      </Button>
    ),
    cell: ({ row }) => {
      const name = row.getValue("name") as string;
      const profilePic = row.original.profile_pic;
      const initials = name?.substring(0, 2).toUpperCase() || "U";
      return (
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9 border border-border/50 shadow-sm">
            <AvatarImage
              src={
                profilePic
                  ? profilePic.startsWith("http")
                    ? profilePic
                    : import.meta.env.VITE_APP_BASE_URL + profilePic
                  : undefined
              }
              alt={name}
              className="object-cover"
            />
            <AvatarFallback className="bg-primary/10 text-primary-dark font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="font-medium text-text-primary">{name}</div>
        </div>
      );
    },
  },
  {
    accessorKey: "email",
    header: "Email",
  },
  {
    accessorKey: "phone",
    header: "Phone",
  },
  {
    accessorKey: "role_display",
    header: "Role",
    cell: ({ row }) => (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary-dark">
        {row.getValue("role_display")}
      </span>
    ),
  },
  {
    accessorKey: "additional_roles",
    header: "Additional Roles",
    cell: ({ row }) => {
      const roles = row.getValue("additional_roles") as string[] | undefined;
      if (!roles || !Array.isArray(roles) || roles.length === 0) return <span className="text-muted-foreground text-xs">-</span>;
      
      const visibleRoles = roles.slice(0, 2);
      const remainingCount = roles.length - 2;

      return (
        <div className="flex flex-wrap gap-1 max-w-[250px]">
          {visibleRoles.map(r => {
            const roleDef = ROLES[r as keyof typeof ROLES];
            return (
              <span key={r} className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-muted/50 text-muted-foreground border border-border/50 whitespace-nowrap">
                {roleDef ? roleDef.label : r}
              </span>
            );
          })}
          {remainingCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-primary/10 text-primary-dark whitespace-nowrap">
              +{remainingCount} more
            </span>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "created_at",
    header: "Created At",
    cell: ({ row }) => (
      <span className="text-sm">{formatDate(row.getValue("created_at") as string)}</span>
    ),
  },
  {
    accessorKey: "is_active",
    header: "Status",
    cell: ({ row }) => {
      const isActive = row.getValue("is_active") as boolean;
      return (
        <span
          className={cn(
            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
            isActive ? "bg-green-500/10 text-green-600" : "bg-destructive/10 text-destructive",
          )}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      );
    },
  },
];

const normalizeModuleKey = (m: string) => (m === "sales_calendar" ? "calender" : m);

const parseAccessibleModules = (user: any): string[] => {
  if (!user) return [];
  let mods: string[] = [];
  if (Array.isArray(user.accessible_modules)) {
    mods = user.accessible_modules;
  } else if (typeof user.accessible_modules === "string") {
    try {
      const parsed = JSON.parse(user.accessible_modules);
      if (Array.isArray(parsed)) mods = parsed;
      else mods = [user.accessible_modules];
    } catch {
      mods = user.accessible_modules.split(",").map((s: string) => s.trim()).filter(Boolean);
    }
  }

  if (mods.length === 0 && user.role && ROLES[user.role as keyof typeof ROLES]) {
    mods = [
      ...ROLES[user.role as keyof typeof ROLES].modules,
      ...(user.additional_roles?.flatMap((r: string) => (ROLES[r as keyof typeof ROLES] ? ROLES[r as keyof typeof ROLES].modules : [])) || []),
    ];
  }
  return Array.from(new Set(mods.map(normalizeModuleKey)));
};

/* ─── Component ─────────────────────────────────────────────── */

export default function UsersPage() {
  const { setPageTitle } = useUI();
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();

  const { users, loading, selectedUser, selectedUserLoading } = useSelector(
    (state: RootState) => state.users,
  );
  
  const { user } = useAuth();
  const filteredUsers = useMemo(() => {
    if (!user || user.role === "super_admin" || !user.branch) return users;
    return users.filter((u: any) => {
      const branchId = typeof u.branch === "object" && u.branch !== null ? u.branch.id : u.branch;
      return branchId === user.branch;
    });
  }, [users, user]);

  const {
    options: branchOptions,
    fetchOptions: fetchBranchOptions,
    loading: branchLoading,
  } = useDropdown("branches", false);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  /* ── Edit mode state ── */
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [editForm, setEditForm] = useState({
    username: "",
    name: "",
    email: "",
    phone: "",
    branch: "",
    branches: [] as string[],
    role: "",
    additional_roles: [] as string[],
    salary_retention_percentage: "0",
    is_active: true,
    employee_id: "",
    qualification: "",
    specialization: "",
    subject_expertise: "",
    // level: "",
    levels: [] as string[],
    employment_type: "",
    joining_date: "",
    hourly_rate: "",
    session_hours: "",
    salary: "",
    bank_account: "",
    ifsc_code: "",
    pan_number: "",
    aadhar_number: "",
    work_start_time: "",
    work_end_time: "",
    working_hours: "",
    weekly_schedule: createDefaultWeeklySchedule() as WeeklySchedule,
    per_paper_rate: "",
    exam_pay_1_5_hours: "",
    exam_pay_2_hours: "",
    exam_pay_2_5_hours: "",
    exam_pay_3_hours: "",
    accessible_modules: [] as string[],
  });
  const [profilePicFile, setProfilePicFile] = useState<File | null>(null);
  const [profilePicPreview, setProfilePicPreview] = useState<string | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [academicLevels, setAcademicLevels] = useState<{ id: string; name: string }[]>([]);

  /* ── Server-side filter state ── */
  const storageKey = getFilterStorageKey("users_list", user?.id);
  const initialFilters = loadPersistedFilters(storageKey, {
    searchInput: "",
    searchQuery: "",
    roleFilter: "",
    statusFilter: "",
    pageIndex: 0,
  });

  const [searchInput, setSearchInput] = useState(initialFilters.searchInput);
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [roleFilter, setRoleFilter] = useState(initialFilters.roleFilter);
  const [statusFilter, setStatusFilter] = useState(initialFilters.statusFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: initialFilters.pageIndex,
    pageSize: 50,
  });

  useEffect(() => {
    savePersistedFilters(storageKey, {
      searchInput,
      searchQuery,
      roleFilter,
      statusFilter,
      pageIndex: pagination.pageIndex,
    });
  }, [storageKey, searchInput, searchQuery, roleFilter, statusFilter, pagination.pageIndex]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ── Fetch users with query params ── */
  const fetchUsers = useCallback(
    (params?: { search?: string; role?: string; is_active?: string }) => {
      const queryParts: string[] = [];
      const search = params?.search ?? searchQuery;
      const role = params?.role ?? roleFilter;
      const isActive = params?.is_active ?? statusFilter;

      if (search) queryParts.push(`search=${encodeURIComponent(search)}`);
      if (role) queryParts.push(`role=${encodeURIComponent(role)}`);
      if (isActive) queryParts.push(`is_active=${encodeURIComponent(isActive)}`);

      const qs = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";

      dispatch({
        type: userActions.GET_USERS,
        method: "GET",
        endPoint: `/api/auth/users/${qs}`,
        auth: true,
        setLoading: (val: boolean) => dispatch(setUsersLoading(val)),
        getResponse: (res: any) => {
          if (res?.success && res?.data) {
            dispatch(setUsers(res.data));
          } else {
            dispatch(setUsersError("Unexpected response format"));
            toast.error("Failed to load users data.");
          }
        },
        getError: (err: any) => {
          const msg = err?.response?.data?.message || err?.message || "Failed to fetch users";
          dispatch(setUsersError(msg));
          toast.error(msg);
        },
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchQuery, roleFilter, statusFilter],
  );

  /* ── Initial load ── */
  useEffect(() => {
    setPageTitle("Users");
    fetchUsers({
      search: initialFilters.searchQuery || initialFilters.searchInput,
      role: initialFilters.roleFilter,
      is_active: initialFilters.statusFilter,
    });
    fetchBranchOptions();

    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "GET",
      endPoint: "/api/v1/batches/dropdowns/",
      auth: true,
      getResponse: (res: any) => {
        if (res?.data?.levels || res?.levels) {
          setAcademicLevels(res?.data?.levels || res?.levels || []);
        }
      },
    } as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Sync editForm when selectedUser details load ── */
  useEffect(() => {
    if (selectedUser) {
      setEditForm({
        username: selectedUser.username || "",
        role: selectedUser.role || "",
        name: selectedUser.name || "",
        email: selectedUser.email || "",
        phone: selectedUser.phone || "",
        branch: selectedUser.branch || "",
        branches: Array.isArray(selectedUser.branches) ? selectedUser.branches.map((b: any) => typeof b === "object" && b !== null ? String(b.id || b.value || "") : String(b)) : (selectedUser.branches ? [String(selectedUser.branches)] : []),
        additional_roles: Array.isArray(selectedUser.additional_roles) ? selectedUser.additional_roles.map((r: any) => typeof r === "object" && r !== null ? String(r.id || r.value || "") : String(r)) : (selectedUser.additional_roles ? [String(selectedUser.additional_roles)] : []),
        salary_retention_percentage:
          selectedUser.salary_retention_percentage !== undefined && selectedUser.salary_retention_percentage !== null
            ? String(Number(selectedUser.salary_retention_percentage))
            : "0",
        is_active: selectedUser.is_active ?? true,
        employee_id: selectedUser.employee_id || "",
        qualification: selectedUser.qualification || "",
        specialization: selectedUser.specialization || "",
        subject_expertise: selectedUser.subject_expertise || "",
        // level: selectedUser.level || "",
        levels: Array.isArray(selectedUser.levels) ? selectedUser.levels.map((l: any) => typeof l === "object" && l !== null ? l.id : l) : [],
        employment_type: selectedUser.employment_type || "",
        joining_date: selectedUser.joining_date || "",
        hourly_rate:
          selectedUser.hourly_rate !== undefined && selectedUser.hourly_rate !== null
            ? String(selectedUser.hourly_rate)
            : "",
        session_hours:
          selectedUser.session_hours !== undefined && selectedUser.session_hours !== null
            ? String(selectedUser.session_hours)
            : "",
        salary:
          selectedUser.salary !== undefined && selectedUser.salary !== null
            ? String(selectedUser.salary)
            : "",
        bank_account: selectedUser.bank_account || "",
        ifsc_code: selectedUser.ifsc_code || "",
        pan_number: selectedUser.pan_number || "",
        aadhar_number: selectedUser.aadhar_number || "",
        work_start_time: selectedUser.work_start_time || "",
        work_end_time: selectedUser.work_end_time || "",
        working_hours: selectedUser.working_hours || "",
        weekly_schedule: normalizeWeeklySchedule(
          selectedUser.weekly_schedule,
          selectedUser.work_start_time,
          selectedUser.work_end_time
        ),
        per_paper_rate:
          selectedUser.per_paper_rate !== undefined && selectedUser.per_paper_rate !== null
            ? String(selectedUser.per_paper_rate)
            : "",
        exam_pay_1_5_hours:
          selectedUser.exam_pay_1_5_hours !== undefined && selectedUser.exam_pay_1_5_hours !== null
            ? String(selectedUser.exam_pay_1_5_hours)
            : "",
        exam_pay_2_hours:
          selectedUser.exam_pay_2_hours !== undefined && selectedUser.exam_pay_2_hours !== null
            ? String(selectedUser.exam_pay_2_hours)
            : "",
        exam_pay_2_5_hours:
          selectedUser.exam_pay_2_5_hours !== undefined && selectedUser.exam_pay_2_5_hours !== null
            ? String(selectedUser.exam_pay_2_5_hours)
            : "",
        exam_pay_3_hours:
          selectedUser.exam_pay_3_hours !== undefined && selectedUser.exam_pay_3_hours !== null
            ? String(selectedUser.exam_pay_3_hours)
            : "",
        accessible_modules: parseAccessibleModules(selectedUser),
      });
    }
  }, [selectedUser]);

  /* ── Debounced search ── */
  const handleSearchChange = (value: string) => {
    setSearchInput(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      setSearchQuery(value);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
      fetchUsers({ search: value });
    }, 1300);
  };

  /* ── Filter handlers ── */
  const handleRoleChange = (value: string) => {
    const newRole = value === "all" ? "" : value;
    setRoleFilter(newRole);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    fetchUsers({ role: newRole });
  };

  const handleStatusChange = (value: string) => {
    const newStatus = value === "all" ? "" : value;
    setStatusFilter(newStatus);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    fetchUsers({ is_active: newStatus });
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setRoleFilter("");
    setStatusFilter("");
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    clearPersistedFilters(storageKey);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    fetchUsers({ search: "", role: "", is_active: "" });
  };

  const hasActiveFilters = searchQuery || roleFilter || statusFilter;

  const handleRowClick = (userId: string) => {
    setIsEditing(false);
    setIsAdding(false);
    setProfilePicFile(null);
    setProfilePicPreview(null);
    setFieldErrors({});
    setIsSheetOpen(true);
    dispatch({
      type: userActions.GET_USER_DETAILS,
      method: "GET",
      endPoint: `/api/auth/users/${userId}/`,
      auth: true,
      setLoading: (val: boolean) => dispatch(setSelectedUserLoading(val)),
      getResponse: (res: any) => {
        const userData = res?.id ? res : res?.data;
        if (userData) {
          dispatch(setSelectedUser({ ...userData, id: userData.id || userId }));
        } else {
          toast.error("Failed to parse user details.");
        }
      },
      getError: (err: any) => {
        const msg = err?.response?.data?.message || err?.message || "Failed to fetch user details";
        toast.error(msg);
      },
    });
  };

  const handleAddUserClick = () => {
    setEditForm({
      username: "",
      name: "",
      email: "",
      phone: "",
      branch: "",
      branches: [],
      role: "",
      additional_roles: [],
      salary_retention_percentage: "0",
      is_active: true,
      employee_id: "",
      qualification: "",
      specialization: "",
      subject_expertise: "",
      // level: "",
      levels: [],
      employment_type: "",
      joining_date: "",
      hourly_rate: "",
      session_hours: "",
      salary: "",
      bank_account: "",
      ifsc_code: "",
      pan_number: "",
      aadhar_number: "",
      work_start_time: "",
      work_end_time: "",
      working_hours: "",
      weekly_schedule: createDefaultWeeklySchedule(),
      per_paper_rate: "",
      exam_pay_1_5_hours: "",
      exam_pay_2_hours: "",
      exam_pay_2_5_hours: "",
      exam_pay_3_hours: "",
      accessible_modules: [],
    });
    setProfilePicFile(null);
    setProfilePicPreview(null);
    setFieldErrors({});
    setIsAdding(true);
    setIsEditing(true);
    dispatch(setSelectedUser(null));
    setIsSheetOpen(true);
  };

  const activeRole = editForm.role;
  const activeAdditionalRoles = Array.isArray(editForm.additional_roles) ? editForm.additional_roles : [];
  const allActiveRoles = [activeRole, ...activeAdditionalRoles].filter(Boolean);

  const hasRole = (role: string) => allActiveRoles.includes(role);

  const isEmployee = allActiveRoles.length > 0 && !allActiveRoles.every((r) => r === "student" || r === "parents");
  const SALES_ROLES = [
    "cmo",
    "associate_bdm",
    "senior_bdm",
    "deputy_bdm",
    "sales_executive",
    "sales_senior_executive",
    "counsellor",
  ];
  const isSalesRole = SALES_ROLES.includes(activeRole);
  const showWorkingHours = isSalesRole;
  const isFaculty = hasRole("faculty");
  const isPartTimeOrVisiting =
    isFaculty &&
    (editForm.employment_type === "part_time" || editForm.employment_type === "visiting");
  const isPaperChecker = hasRole("paper_checker");
  const isExaminer = hasRole("exam_supervisor");
  const isPrimaryExamSupervisorOrPaperChecker =
    activeRole === "exam_supervisor" || activeRole === "paper_checker";
  const isPrimaryExamSupervisor = activeRole === "exam_supervisor";
  const showSalary =
    isEmployee && !(isFaculty && isPartTimeOrVisiting) && !isPaperChecker && !isExaminer;

  const validateUserForm = () => {
    const bankAcc = editForm.bank_account.trim();
    const errors = cleanErrors({
      name: validateRequired(editForm.name, "Name"),
      email: validateEmail(editForm.email, true, "Email"),
      phone: validatePhone(
        editForm.phone,
        isAdding || Boolean(selectedUser?.phone),
        "Phone number"
      ),
      role: isAdding ? validateRequired(editForm.role, "Primary role") : undefined,
      bank_account:
        isEmployee && bankAcc && !/^\d{9,20}$/.test(bankAcc)
          ? "Bank account number must be 9 to 20 digits."
          : undefined,
      ifsc_code: isEmployee ? validateIfsc(editForm.ifsc_code, false) : undefined,
      pan_number: isEmployee ? validatePan(editForm.pan_number, false) : undefined,
      aadhar_number: isEmployee ? validateAadhaar(editForm.aadhar_number, false) : undefined,
      working_hours:
        isEmployee && isSalesRole
          ? validateNumberRange(editForm.working_hours, 0, 24, false, "Working hours")
          : undefined,
      session_hours: isFaculty
        ? validateNumberRange(editForm.session_hours, 0, 24, false, "Session hours")
        : undefined,
      hourly_rate:
        isFaculty && isPartTimeOrVisiting
          ? validateNonNegativeNumber(editForm.hourly_rate, false, "Hourly rate")
          : undefined,
      salary: showSalary
        ? validateNonNegativeNumber(editForm.salary, false, "Salary")
        : undefined,
      per_paper_rate: isPaperChecker
        ? validateNonNegativeNumber(editForm.per_paper_rate, false, "Per paper rate")
        : undefined,
      exam_pay_1_5_hours: isPrimaryExamSupervisor
        ? validateNonNegativeNumber(editForm.exam_pay_1_5_hours, false, "Exam pay (1.5 hrs)")
        : undefined,
      exam_pay_2_hours: isPrimaryExamSupervisor
        ? validateNonNegativeNumber(editForm.exam_pay_2_hours, false, "Exam pay (2.0 hrs)")
        : undefined,
      exam_pay_2_5_hours: isPrimaryExamSupervisor
        ? validateNonNegativeNumber(editForm.exam_pay_2_5_hours, false, "Exam pay (2.5 hrs)")
        : undefined,
      exam_pay_3_hours: isPrimaryExamSupervisor
        ? validateNonNegativeNumber(editForm.exam_pay_3_hours, false, "Exam pay (3.0 hrs)")
        : undefined,
    });
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the highlighted errors.");
      return false;
    }
    setFieldErrors({});
    return true;
  };

  const addUser = () => {
    if (!validateUserForm()) return;
    setUpdateLoading(true);

    const payload = {
      username: editForm.username,
      email: editForm.email,
      phone: editForm.phone,
      name: editForm.name,
      role: editForm.role,
      additional_roles: editForm.additional_roles,
      branches: editForm.branches,
      salary_retention_percentage: editForm.salary_retention_percentage,
      is_active: false,
      employee_id: editForm.employee_id,
      qualification: editForm.qualification,
      specialization: editForm.specialization,
      subject_expertise: editForm.subject_expertise,
      // level: editForm.level,
      levels: editForm.levels,
      employment_type: editForm.employment_type,
      joining_date: editForm.joining_date,
      hourly_rate: editForm.hourly_rate ? Number(editForm.hourly_rate) : null,
      session_hours: editForm.session_hours ? Number(editForm.session_hours) : null,
      salary: editForm.salary ? Number(editForm.salary) : null,
      bank_account: editForm.bank_account,
      ifsc_code: editForm.ifsc_code,
      pan_number: editForm.pan_number,
      aadhar_number: editForm.aadhar_number,
      ...(isSalesRole || isPrimaryExamSupervisorOrPaperChecker
        ? {}
        : {
            work_start_time: editForm.work_start_time || editForm.weekly_schedule?.monday?.start_time,
            work_end_time: editForm.work_end_time || editForm.weekly_schedule?.monday?.end_time,
            weekly_schedule: editForm.weekly_schedule,
          }),
      working_hours: isPrimaryExamSupervisorOrPaperChecker ? null : editForm.working_hours,
      per_paper_rate: editForm.per_paper_rate ? Number(editForm.per_paper_rate) : null,
      ...(isPrimaryExamSupervisor
        ? {
            exam_pay_1_5_hours: editForm.exam_pay_1_5_hours || "0.00",
            exam_pay_2_hours: editForm.exam_pay_2_hours || "0.00",
            exam_pay_2_5_hours: editForm.exam_pay_2_5_hours || "0.00",
            exam_pay_3_hours: editForm.exam_pay_3_hours || "0.00",
          }
        : {}),
      accessible_modules: editForm.accessible_modules,
    };

    dispatch({
      type: userActions.ADD_USER,
      method: "POST",
      endPoint: `/api/auth/users/add/`,
      body: payload,
      auth: true,
      setLoading: (val: boolean) => setUpdateLoading(val),
      getResponse: (res: any) => {
        if (res) {
          toast.success("User added successfully!");
          setIsAdding(false);
          setIsEditing(false);
          setIsSheetOpen(false);
          fetchUsers();
        }
      },
      getError: (err: any) => {
        const backendErrors = err?.response?.data?.errors;
        if (backendErrors && typeof backendErrors === "object") {
          setFieldErrors((prev) => ({ ...prev, ...backendErrors }));
        }
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.response?.data?.email ||
          err?.message ||
          "Failed to add user";
        toast.error(msg);
      },
    });
  };

  /* ── Enter edit mode ── */
  const startEditing = () => {
    if (!selectedUser) return;
    setEditForm({
      username: selectedUser.username || "",
      name: selectedUser.name || "",
      email: selectedUser.email || "",
      phone: selectedUser.phone || "",
      branch: selectedUser.branch || "",
      branches: Array.isArray(selectedUser.branches) ? selectedUser.branches.map((b: any) => typeof b === "object" && b !== null ? String(b.id || b.value || "") : String(b)) : (selectedUser.branches ? [String(selectedUser.branches)] : []),
      role: selectedUser.role || "",
      additional_roles: Array.isArray(selectedUser.additional_roles) ? selectedUser.additional_roles.map((r: any) => typeof r === "object" && r !== null ? String(r.id || r.value || "") : String(r)) : (selectedUser.additional_roles ? [String(selectedUser.additional_roles)] : []),
      salary_retention_percentage:
        selectedUser.salary_retention_percentage !== undefined && selectedUser.salary_retention_percentage !== null
          ? String(Number(selectedUser.salary_retention_percentage))
          : "0",
      is_active: selectedUser.is_active,
      employee_id: selectedUser.employee_id || "",
      qualification: selectedUser.qualification || "",
      specialization: selectedUser.specialization || "",
      subject_expertise: selectedUser.subject_expertise || "",
      // level: selectedUser.level || "",
      levels: Array.isArray(selectedUser.levels) ? selectedUser.levels.map((l: any) => typeof l === "object" && l !== null ? l.id : l) : [],
      employment_type: selectedUser.employment_type || "",
      joining_date: selectedUser.joining_date || "",
      hourly_rate:
        selectedUser.hourly_rate !== undefined && selectedUser.hourly_rate !== null
          ? String(selectedUser.hourly_rate)
          : "",
      session_hours:
        selectedUser.session_hours !== undefined && selectedUser.session_hours !== null
          ? String(selectedUser.session_hours)
          : "",
      salary:
        selectedUser.salary !== undefined && selectedUser.salary !== null
          ? String(selectedUser.salary)
          : "",
      bank_account: selectedUser.bank_account || "",
      ifsc_code: selectedUser.ifsc_code || "",
      pan_number: selectedUser.pan_number || "",
      aadhar_number: selectedUser.aadhar_number || "",
      work_start_time: selectedUser.work_start_time || "",
      work_end_time: selectedUser.work_end_time || "",
      working_hours: selectedUser.working_hours || "",
      weekly_schedule: normalizeWeeklySchedule(
        selectedUser.weekly_schedule,
        selectedUser.work_start_time,
        selectedUser.work_end_time
      ),
      per_paper_rate:
        selectedUser.per_paper_rate !== undefined && selectedUser.per_paper_rate !== null
          ? String(selectedUser.per_paper_rate)
          : "",
      exam_pay_1_5_hours:
        selectedUser.exam_pay_1_5_hours !== undefined && selectedUser.exam_pay_1_5_hours !== null
          ? String(selectedUser.exam_pay_1_5_hours)
          : "",
      exam_pay_2_hours:
        selectedUser.exam_pay_2_hours !== undefined && selectedUser.exam_pay_2_hours !== null
          ? String(selectedUser.exam_pay_2_hours)
          : "",
      exam_pay_2_5_hours:
        selectedUser.exam_pay_2_5_hours !== undefined && selectedUser.exam_pay_2_5_hours !== null
          ? String(selectedUser.exam_pay_2_5_hours)
          : "",
      exam_pay_3_hours:
        selectedUser.exam_pay_3_hours !== undefined && selectedUser.exam_pay_3_hours !== null
          ? String(selectedUser.exam_pay_3_hours)
          : "",
      accessible_modules: parseAccessibleModules(selectedUser),
    });
    setProfilePicFile(null);
    setProfilePicPreview(null);
    setFieldErrors({});
    setIsEditing(true);
  };

  const cancelEditing = () => {
    if (isAdding) {
      setIsSheetOpen(false);
    }
    setIsEditing(false);
    setIsAdding(false);
    setProfilePicFile(null);
    setProfilePicPreview(null);
    setFieldErrors({});
  };

  /* ── Handle profile pic file selection ── */
  const handleProfilePicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfilePicFile(file);
      const reader = new FileReader();
      reader.onload = () => setProfilePicPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  /* ── Submit update ── */
  const handleUpdateUser = () => {
    if (!selectedUser) return;
    if (!validateUserForm()) return;

    const allModules = editForm.accessible_modules || [];

    setUpdateLoading(true);

    const formData = new FormData();
    if (editForm.username) {
      formData.append("username", editForm.username);
    }
    formData.append("name", editForm.name);
    formData.append("email", editForm.email);
    formData.append("phone", editForm.phone);
    formData.append("is_active", String(editForm.is_active));
    formData.append("salary_retention_percentage", editForm.salary_retention_percentage);
    // --- BRANCHES ---
    if (editForm.branches.length > 0) {
      editForm.branches.forEach((b: string) => formData.append("branches", b));
    }

    // --- ADDITIONAL ROLES ---
    if (editForm.additional_roles && editForm.additional_roles.length > 0) {
      editForm.additional_roles.forEach((r: string) => {
        if (r && r !== "") formData.append("additional_roles", r);
      });
    }
    
    if (profilePicFile) {
      formData.append("profile_pic", profilePicFile);
    }

    if (editForm.employee_id !== undefined) formData.append("employee_id", editForm.employee_id);
    if (editForm.qualification !== undefined) formData.append("qualification", editForm.qualification);
    if (editForm.specialization !== undefined) formData.append("specialization", editForm.specialization);
    if (editForm.subject_expertise !== undefined) formData.append("subject_expertise", editForm.subject_expertise);
    if (editForm.levels && editForm.levels.length > 0) {
      editForm.levels.forEach((l: string) => formData.append("levels", l));
    }
    if (editForm.employment_type !== undefined) formData.append("employment_type", editForm.employment_type);
    if (editForm.joining_date !== undefined) formData.append("joining_date", editForm.joining_date);
    if (editForm.hourly_rate !== undefined && editForm.hourly_rate !== "") formData.append("hourly_rate", editForm.hourly_rate);
    if (editForm.session_hours !== undefined && editForm.session_hours !== "") formData.append("session_hours", editForm.session_hours);
    if (editForm.salary !== undefined && editForm.salary !== "") formData.append("salary", editForm.salary);
    if (editForm.bank_account !== undefined) formData.append("bank_account", editForm.bank_account);
    if (editForm.ifsc_code !== undefined) formData.append("ifsc_code", editForm.ifsc_code);
    if (editForm.pan_number !== undefined) formData.append("pan_number", editForm.pan_number);
    if (editForm.aadhar_number !== undefined) formData.append("aadhar_number", editForm.aadhar_number);
    if (!isSalesRole && !isPrimaryExamSupervisorOrPaperChecker) {
      if (editForm.work_start_time !== undefined) formData.append("work_start_time", editForm.work_start_time);
      if (editForm.work_end_time !== undefined) formData.append("work_end_time", editForm.work_end_time);
      if (editForm.weekly_schedule) {
        formData.append("weekly_schedule", JSON.stringify(editForm.weekly_schedule));
        const flatFields = weeklyScheduleToFlatFields(editForm.weekly_schedule);
        Object.entries(flatFields).forEach(([fieldKey, fieldVal]) => {
          formData.append(fieldKey, String(fieldVal));
        });
      }
    }
    if (!isPrimaryExamSupervisorOrPaperChecker && editForm.working_hours !== undefined) {
      formData.append("working_hours", editForm.working_hours);
    }
    if (editForm.per_paper_rate !== undefined && editForm.per_paper_rate !== "") formData.append("per_paper_rate", editForm.per_paper_rate);
    if (isPrimaryExamSupervisor) {
      formData.append("exam_pay_1_5_hours", editForm.exam_pay_1_5_hours || "0.00");
      formData.append("exam_pay_2_hours", editForm.exam_pay_2_hours || "0.00");
      formData.append("exam_pay_2_5_hours", editForm.exam_pay_2_5_hours || "0.00");
      formData.append("exam_pay_3_hours", editForm.exam_pay_3_hours || "0.00");
    }

    // --- ACCESSIBLE MODULES ---
    if (allModules && allModules.length > 0) {
      allModules.forEach((m: string) => {
        if (m && m !== "") formData.append("accessible_modules", m);
      });
    }

    dispatch({
      type: userActions.UPDATE_USER,
      method: "PUT",
      endPoint: `/api/auth/users/${selectedUser.id}/`,
      body: formData,
      auth: true,
      setLoading: (val: boolean) => setUpdateLoading(val),
      getResponse: (res: any) => handleUpdateResponse(res),
      getError: (err: any) => {
        const backendErrors = err?.response?.data?.errors;
        if (backendErrors && typeof backendErrors === "object") {
          setFieldErrors((prev) => ({ ...prev, ...backendErrors }));
        }
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to update user";
        toast.error(msg);
      },
    });
  };

  const handleUpdateResponse = (res: any) => {
    const updatedUser = res?.id ? res : res?.data;
    if (updatedUser) {
      const mergedUser = { ...updatedUser, id: updatedUser.id || selectedUser?.id };
      dispatch(updateUserInList(mergedUser));
      dispatch(setSelectedUser(mergedUser));
      toast.success("User updated successfully!");
      setIsEditing(false);
      setProfilePicFile(null);
      setProfilePicPreview(null);
      // Refresh the list to ensure consistency
      fetchUsers();
    }
  };

  /* ── Table ── */

  const table = useReactTable({
    data: filteredUsers,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div>
      <PageHeader
        title="Users Management"
        subtitle="View and manage all users across the organization."
        actions={
          <Button
            onClick={handleAddUserClick}
            className="bg-primary hover:bg-primary-dark text-primary-foreground"
          >
            <UserPlus className="w-4 h-4 mr-2" /> Add User
          </Button>
        }
      />

      <div className="space-y-4">
        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search name, email, phone..."
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9 bg-card"
            />
          </div>

          {/* Role Filter */}
          <Select value={roleFilter || "all"} onValueChange={handleRoleChange}>
            <SelectTrigger className="w-[180px] bg-card">
              <Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              {ROLE_CHOICES.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={statusFilter || "all"} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[140px] bg-card">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-destructive"
            >
              <X className="w-4 h-4 mr-1" /> Clear
            </Button>
          )}

          {/* Refresh */}
          <div className="ml-auto">
            <Button variant="outline" onClick={() => fetchUsers()} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Refresh
            </Button>
          </div>
        </div>

        {/* ── Table Container ── */}
        {loading ? (
          <TableSkeleton rows={10} columns={6} />
        ) : (
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="bg-muted/40">
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => handleRowClick(row.original.id)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-48">
                      <EmptyState
                        icon={FileSearch}
                        title="No users found"
                        description={
                          hasActiveFilters
                            ? "No users match your filter criteria. Try adjusting your filters."
                            : "There are no users in the system yet."
                        }
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* ── Pagination ── */}
        {table.getPageCount() > 1 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground pt-2">
            <span>
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()} ·{" "}
              {table.getRowModel().rows.length} records
            </span>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── User Details Sheet ── */}
      <Sheet
        open={isSheetOpen}
        onOpenChange={(open) => {
          setIsSheetOpen(open);
          if (!open) cancelEditing();
        }}
      >
        <SheetContent className="sm:max-w-2xl overflow-y-auto scrollbar-hidden">
          <SheetHeader>
            <SheetTitle>
              {isAdding ? "Add New User" : isEditing ? "Edit User" : "User Details"}
            </SheetTitle>
            <SheetDescription>
              {isAdding
                ? "Enter the details below to create a new user."
                : isEditing
                  ? "Update the user's information below."
                  : "View complete information for this user."}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            {selectedUserLoading && !isAdding ? (
              <SheetSkeleton />
            ) : isAdding || selectedUser ? (
              <div className="space-y-6">
                {/* Profile Picture Header Section */}
                {!isAdding && (
                  <div className="flex flex-col items-center text-center pb-4 border-b border-border">
                    <div className="relative group">
                      <Avatar className="h-24 w-24 border-4 border-background shadow-md">
                        <AvatarImage
                          src={
                            profilePicPreview
                              ? profilePicPreview
                              : selectedUser?.profile_pic
                                ? selectedUser?.profile_pic.startsWith("http")
                                  ? selectedUser?.profile_pic
                                  : import.meta.env.VITE_APP_BASE_URL + selectedUser?.profile_pic
                                : undefined
                          }
                          alt={selectedUser?.name}
                          className="object-cover"
                        />
                        <AvatarFallback className="text-3xl bg-primary/10 text-primary-dark font-medium">
                          {editForm.name?.substring(0, 2).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      {isEditing && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Camera className="w-6 h-6 text-white" />
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleProfilePicChange}
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-2 text-xs text-primary-dark hover:underline flex items-center gap-1"
                        >
                          <Upload className="w-3 h-3" />
                          {profilePicFile ? profilePicFile.name : "Change photo"}
                        </button>
                      </>
                    ) : (
                      <>
                        <h3 className="mt-4 text-xl font-semibold text-text-primary">
                          {selectedUser?.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">@{selectedUser?.username}</p>
                      </>
                    )}
                  </div>
                )}

                {/* Form Fields (Unified for both View & Edit) */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                  {/* Username (Only when adding) */}
                  {/* {isAdding && (
                    <div className="space-y-1">
                      <Label
                        htmlFor="edit-username"
                        className="text-xs text-muted-foreground uppercase tracking-wider font-semibold"
                      >
                        Username
                      </Label>
                      <Input
                        id="edit-username"
                        value={editForm.username}
                        onChange={(e) => setEditForm((f) => ({ ...f, username: e.target.value }))}
                        placeholder="Username"
                        className="bg-background"
                      />
                    </div>
                  )} */}

                  {/* Name */}
                  <div className="space-y-1">
                    <Label
                      htmlFor="edit-name"
                      className="text-xs text-muted-foreground uppercase tracking-wider font-semibold"
                    >
                      Name *
                    </Label>
                    {isEditing ? (
                      <>
                        <Input
                          id="edit-name"
                          maxLength={100}
                          value={editForm.name}
                          onChange={(e) => {
                            setEditForm((f) => ({ ...f, name: e.target.value }));
                            setFieldErrors((err) => ({ ...err, name: undefined }));
                          }}
                          placeholder="Full name"
                          className={errorInputClass(Boolean(fieldErrors.name), "bg-background")}
                        />
                        <FieldError message={fieldErrors.name} />
                      </>
                    ) : (
                      <div className="text-sm font-medium text-text-primary pt-0.5">
                        {selectedUser?.name}
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <Label
                      htmlFor="edit-email"
                      className="text-xs text-muted-foreground uppercase tracking-wider font-semibold"
                    >
                      Email *
                    </Label>
                    {isEditing ? (
                      <>
                        <Input
                          id="edit-email"
                          type="email"
                          maxLength={150}
                          value={editForm.email}
                          onChange={(e) => {
                            setEditForm((f) => ({ ...f, email: e.target.value }));
                            setFieldErrors((err) => ({ ...err, email: undefined }));
                          }}
                          placeholder="user@example.com"
                          className={errorInputClass(Boolean(fieldErrors.email), "bg-background")}
                        />
                        <FieldError message={fieldErrors.email} />
                      </>
                    ) : (
                      <div className="text-sm font-medium text-text-primary pt-0.5">
                        {selectedUser?.email}
                      </div>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="space-y-1">
                    <Label
                      htmlFor="edit-phone"
                      className="text-xs text-muted-foreground uppercase tracking-wider font-semibold"
                    >
                      Phone {isAdding && "*"}
                    </Label>
                    {isEditing ? (
                      <>
                        <Input
                          id="edit-phone"
                          maxLength={10}
                          value={editForm.phone}
                          onChange={(e) => {
                            setEditForm((f) => ({ ...f, phone: sanitizePhone(e.target.value) }));
                            setFieldErrors((err) => ({ ...err, phone: undefined }));
                          }}
                          placeholder="10-digit phone number"
                          className={errorInputClass(Boolean(fieldErrors.phone), "bg-background")}
                        />
                        <FieldError message={fieldErrors.phone} />
                      </>
                    ) : (
                      <div className="text-sm font-medium text-text-primary pt-0.5">
                        {selectedUser?.phone || "N/A"}
                      </div>
                    )}
                  </div>

                  {/* Branches */}
                  <div className="sm:col-span-2 space-y-2">
                    <Label
                      className="text-xs text-muted-foreground uppercase tracking-wider font-semibold"
                    >
                      Branches
                    </Label>
                    {isEditing || isAdding ? (
                      <div className="border border-input bg-background rounded-md p-2 max-h-40 overflow-y-auto space-y-2">
                        {branchLoading ? (
                          <div className="text-xs text-muted-foreground p-2">Loading branches...</div>
                        ) : branchOptions.length === 0 ? (
                          <div className="text-xs text-muted-foreground p-2">No branches available</div>
                        ) : (
                          branchOptions.map((b) => {
                            const isChecked = editForm.branches.includes(String(b.value));
                            return (
                              <div key={b.value} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`branch-${b.value}`}
                                  checked={isChecked}
                                  onCheckedChange={(checked) => {
                                    setEditForm(f => {
                                      const newBranches = checked
                                        ? [...f.branches, String(b.value)]
                                        : f.branches.filter(v => v !== String(b.value));
                                      return { ...f, branches: newBranches };
                                    });
                                  }}
                                />
                                <Label htmlFor={`branch-${b.value}`} className="text-sm font-medium">
                                  {b.label}
                                </Label>
                              </div>
                            );
                          })
                        )}
                      </div>
                    ) : (
                      <div className="text-sm font-medium text-text-primary pt-0.5 flex flex-wrap gap-1">
                        {selectedUser?.branches && selectedUser?.branches.length > 0
                          ? Array.from(new Set(selectedUser.branches)).map((bId: any) => {
                              const strId = typeof bId === "object" && bId !== null ? String(bId.id || bId.value || "") : String(bId);
                              const objName = typeof bId === "object" && bId !== null ? bId.name || bId.label : null;
                              const bLabel = objName || branchOptions.find((o) => String(o.value) === strId)?.label || strId;
                              return <span key={strId} className="inline-flex bg-muted/50 px-2 py-0.5 rounded-md text-xs">{bLabel}</span>;
                            })
                          : "N/A"}
                      </div>
                    )}
                  </div>

                  {/* Organization (Always read-only) */}
                  {!isAdding && selectedUser?.organization_name && (
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                        Organization
                      </Label>
                      <div className="text-sm font-medium text-text-primary pt-0.5">
                        {selectedUser?.organization_name}
                      </div>
                    </div>
                  )}

                  {/* Primary Role */}
                  {isAdding ? (
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                        Primary Role *
                      </Label>
                      <Select
                        value={editForm.role}
                        onValueChange={(val) => {
                          const roleDef = ROLES[val as keyof typeof ROLES];
                          const roleMods = roleDef ? roleDef.modules.map(normalizeModuleKey) : [];
                          const remainingAdditional = editForm.additional_roles.filter((r) => r !== val);
                          const additionalMods = remainingAdditional.flatMap(
                            (r) =>
                              ROLES[r as keyof typeof ROLES]
                                ? ROLES[r as keyof typeof ROLES].modules.map(normalizeModuleKey)
                                : []
                          );
                          setEditForm((f) => ({
                            ...f,
                            role: val,
                            additional_roles: remainingAdditional,
                            accessible_modules: Array.from(new Set([...roleMods, ...additionalMods])),
                          }));
                          setFieldErrors((err) => ({ ...err, role: undefined }));
                        }}
                      >
                        <SelectTrigger className={errorInputClass(Boolean(fieldErrors.role), "bg-background")}>
                          <SelectValue placeholder="Select a primary role" />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLE_CHOICES.filter(
                            (r) =>
                              r.value !== "super_admin" &&
                              r.value !== "student" &&
                              r.value !== "parents",
                          ).map((r) => (
                            <SelectItem key={r.value} value={r.value}>
                              {r.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError message={fieldErrors.role} />
                      <div className="mt-2 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-md flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-600/90 dark:text-amber-400 font-medium leading-relaxed">
                          The role with the highest level of access should be given as the primary role and cannot be changed later.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                        Primary Role
                      </Label>
                      <div className="pt-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary-dark">
                          {selectedUser?.role_display || ROLE_CHOICES.find(r => r.value === selectedUser?.role)?.label || selectedUser?.role}
                        </span>
                      </div>
                      <div className="mt-2 p-2 bg-muted/50 border border-border rounded-md flex items-start gap-2">
                        <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        <p className="text-xs text-muted-foreground font-medium">
                          The primary role cannot be changed.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Secondary Roles */}
                  {isAdding || isEditing ? (
                    <div className="sm:col-span-2 space-y-2 pt-2">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                        Secondary Roles (Optional)
                      </Label>
                      <div className="grid grid-cols-2 gap-3 border border-input bg-background rounded-md p-3 max-h-40 overflow-y-auto">
                        {!editForm.role ? (
                          <div className="col-span-2 text-sm text-muted-foreground py-4 text-center">
                            Please select a Primary Role first
                          </div>
                        ) : (
                          ROLE_CHOICES.filter(
                              (r) =>
                                r.value !== "super_admin" &&
                                r.value !== "student" &&
                                r.value !== "parents" &&
                                r.value !== editForm.role
                          ).map((r) => {
                            const isChecked = editForm.additional_roles.includes(r.value);
                            return (
                              <div key={r.value} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`sec-role-${r.value}`}
                                  checked={isChecked}
                                  onCheckedChange={(checked) => {
                                    setEditForm(f => {
                                      const newRoles = checked
                                        ? [...f.additional_roles, r.value]
                                        : f.additional_roles.filter(v => v !== r.value);
                                        
                                      let newModules = [...f.accessible_modules];
                                      if (checked) {
                                        const roleDef = ROLES[r.value as keyof typeof ROLES];
                                        if (roleDef) {
                                          newModules = Array.from(
                                            new Set([...newModules, ...roleDef.modules.map(normalizeModuleKey)])
                                          );
                                        }
                                      } else {
                                        const roleDef = ROLES[r.value as keyof typeof ROLES];
                                        if (roleDef) {
                                          const normalizedRoleMods = roleDef.modules.map(normalizeModuleKey);
                                          const remainingRoleMods = [
                                            ...(f.role && ROLES[f.role as keyof typeof ROLES]
                                              ? ROLES[f.role as keyof typeof ROLES].modules.map(normalizeModuleKey)
                                              : []),
                                            ...newRoles.flatMap(
                                              (nr) => ROLES[nr as keyof typeof ROLES]?.modules.map(normalizeModuleKey) || []
                                            ),
                                          ];
                                          newModules = newModules.filter(
                                            (m) => remainingRoleMods.includes(m) || !normalizedRoleMods.includes(m)
                                          );
                                        }
                                      }

                                      return { ...f, additional_roles: newRoles, accessible_modules: newModules };
                                    });
                                  }}
                                />
                                <Label htmlFor={`sec-role-${r.value}`} className="text-sm font-medium">
                                  {r.label}
                                </Label>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ) : (
                    selectedUser?.additional_roles && selectedUser.additional_roles.length > 0 && (
                      <div className="sm:col-span-2 space-y-1 pt-2">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Secondary Roles
                        </Label>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {Array.from(new Set(selectedUser.additional_roles)).map((rId: any) => {
                            const strId = typeof rId === "object" && rId !== null ? String(rId.id || rId.value || "") : String(rId);
                            const objName = typeof rId === "object" && rId !== null ? rId.name || rId.label : null;
                            const rLabel = objName || ROLE_CHOICES.find((r) => r.value === strId)?.label || strId;
                            return (
                              <span key={strId} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary/10 text-secondary-foreground border border-secondary/20">
                                {rLabel}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )
                  )}

                  {/* Status (Switch if editing, Badge if viewing) */}
                  <div className="sm:col-span-2 space-y-1">
                    {isEditing && !isAdding ? (
                      <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3 bg-muted/30">
                        <div>
                          <Label
                            htmlFor="edit-active"
                            className="text-sm font-medium text-text-primary"
                          >
                            Active Status
                          </Label>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {editForm.is_active
                              ? "User can access the system"
                              : "User is blocked from access"}
                          </p>
                        </div>
                        <Switch
                          id="edit-active"
                          checked={editForm.is_active}
                          onCheckedChange={(checked) =>
                            setEditForm((f) => ({ ...f, is_active: checked }))
                          }
                        />
                      </div>
                    ) : (
                      <>
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Status
                        </Label>
                        <div className="pt-1">
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                              selectedUser?.is_active
                                ? "bg-green-500/10 text-green-600"
                                : "bg-destructive/10 text-destructive",
                            )}
                          >
                            {selectedUser?.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Accessible Modules */}
                  <div className="sm:col-span-2 space-y-2 pt-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                      Accessible Modules
                    </Label>
                    <div className="flex flex-wrap gap-2 p-1">
                      {ALL_MODULES.map((mod) => {
                        const isChecked = editForm.accessible_modules.includes(mod.id);

                        return (
                          <Label
                            key={mod.id}
                            htmlFor={`module-${mod.id}`}
                            className={cn(
                              "flex items-center space-x-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors",
                              (!isEditing && !isAdding)
                                ? ""
                                : "cursor-pointer hover:bg-muted/50",
                              isChecked
                                ? "bg-primary/10 border-primary/30 text-primary-dark"
                                : "bg-background border-input text-muted-foreground"
                            )}
                          >
                            <Checkbox
                              id={`module-${mod.id}`}
                              checked={isChecked}
                              disabled={!isEditing && !isAdding}
                              className="h-3.5 w-3.5 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                              onCheckedChange={(checked) => {
                                if (!isEditing && !isAdding) return;
                                setEditForm((f) => {
                                  const newModules = checked
                                    ? [...f.accessible_modules, mod.id]
                                    : f.accessible_modules.filter((m) => m !== mod.id);
                                  return { ...f, accessible_modules: newModules };
                                });
                              }}
                            />
                            <span>{mod.label}</span>
                          </Label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Salary Retention Percentage */}
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                      Salary Retention Percentage
                    </Label>
                    {isEditing ? (
                      <Select
                        value={editForm.salary_retention_percentage}
                        onValueChange={(val) =>
                          setEditForm((f) => ({ ...f, salary_retention_percentage: val }))
                        }
                      >
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select percentage" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">0%</SelectItem>
                          <SelectItem value="10">10%</SelectItem>
                          <SelectItem value="15">15%</SelectItem>
                          <SelectItem value="20">20%</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="text-sm font-medium text-text-primary pt-0.5">
                        {selectedUser?.salary_retention_percentage !== undefined && selectedUser?.salary_retention_percentage !== null
                          ? `${Number(selectedUser.salary_retention_percentage)}%`
                          : "0%"}
                      </div>
                    )}
                  </div>

                  {/* --- Employee Specific Fields --- */}
                  {isEmployee && (
                    <>
                      {/* <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Employee ID</Label>
                        {isEditing ? (
                          <Input value={editForm.employee_id} onChange={e => setEditForm(f => ({...f, employee_id: e.target.value}))} placeholder="Employee ID" className="bg-background" />
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">{selectedUser?.employee_id || "N/A"}</div>
                        )}
                      </div> */}

                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Joining Date
                        </Label>
                        {isEditing ? (
                          <Input
                            type="date"
                            value={editForm.joining_date}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, joining_date: e.target.value }))
                            }
                            className="bg-background"
                          />
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.joining_date || "N/A"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Bank Account
                        </Label>
                        {isEditing ? (
                          <>
                            <Input
                              maxLength={20}
                              value={editForm.bank_account}
                              onChange={(e) => {
                                setEditForm((f) => ({ ...f, bank_account: sanitizeDigits(e.target.value, 20) }));
                                setFieldErrors((err) => ({ ...err, bank_account: undefined }));
                              }}
                              placeholder="Bank Account Number"
                              className={errorInputClass(Boolean(fieldErrors.bank_account), "bg-background")}
                            />
                            <FieldError message={fieldErrors.bank_account} />
                          </>
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.bank_account || "N/A"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          IFSC Code
                        </Label>
                        {isEditing ? (
                          <>
                            <Input
                              maxLength={11}
                              value={editForm.ifsc_code}
                              onChange={(e) => {
                                setEditForm((f) => ({ ...f, ifsc_code: sanitizeIfsc(e.target.value) }));
                                setFieldErrors((err) => ({ ...err, ifsc_code: undefined }));
                              }}
                              placeholder="IFSC Code"
                              className={errorInputClass(Boolean(fieldErrors.ifsc_code), "bg-background")}
                            />
                            <FieldError message={fieldErrors.ifsc_code} />
                          </>
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.ifsc_code || "N/A"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          PAN Number
                        </Label>
                        {isEditing ? (
                          <>
                            <Input
                              maxLength={10}
                              value={editForm.pan_number}
                              onChange={(e) => {
                                setEditForm((f) => ({ ...f, pan_number: sanitizePan(e.target.value) }));
                                setFieldErrors((err) => ({ ...err, pan_number: undefined }));
                              }}
                              placeholder="PAN Number"
                              className={errorInputClass(Boolean(fieldErrors.pan_number), "bg-background")}
                            />
                            <FieldError message={fieldErrors.pan_number} />
                          </>
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.pan_number || "N/A"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Aadhar Number
                        </Label>
                        {isEditing ? (
                          <>
                            <Input
                              maxLength={12}
                              value={editForm.aadhar_number}
                              onChange={(e) => {
                                setEditForm((f) => ({ ...f, aadhar_number: sanitizeAadhaar(e.target.value) }));
                                setFieldErrors((err) => ({ ...err, aadhar_number: undefined }));
                              }}
                              placeholder="Aadhar Number"
                              className={errorInputClass(Boolean(fieldErrors.aadhar_number), "bg-background")}
                            />
                            <FieldError message={fieldErrors.aadhar_number} />
                          </>
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.aadhar_number || "N/A"}
                          </div>
                        )}
                      </div>

                      {isSalesRole ? (
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                            Working Hours
                          </Label>
                          {isEditing ? (
                            <>
                              <Input
                                type="number"
                                min="0"
                                max="24"
                                step="0.5"
                                value={editForm.working_hours}
                                onChange={(e) => {
                                  setEditForm((f) => ({ ...f, working_hours: sanitizeDecimal(e.target.value, 2) }));
                                  setFieldErrors((err) => ({ ...err, working_hours: undefined }));
                                }}
                                placeholder="e.g. 8"
                                className={errorInputClass(Boolean(fieldErrors.working_hours), "bg-background")}
                              />
                              <FieldError message={fieldErrors.working_hours} />
                            </>
                          ) : (
                            <div className="text-sm font-medium text-text-primary pt-0.5">
                              {selectedUser?.working_hours ? `${selectedUser.working_hours} hrs` : "N/A"}
                            </div>
                          )}
                        </div>
                      ) : !isPrimaryExamSupervisorOrPaperChecker ? (
                        /* Weekly Schedule & Working Hours for Non-Sales Roles */
                        <div className="sm:col-span-2 pt-2">
                          <WeeklyScheduleEditor
                            value={editForm.weekly_schedule}
                            isEditing={isEditing}
                            onChange={(newSchedule, avgHours) => {
                              setEditForm((f) => ({
                                ...f,
                                weekly_schedule: newSchedule,
                                working_hours: String(avgHours),
                                work_start_time: newSchedule.monday?.start_time || f.work_start_time,
                                work_end_time: newSchedule.monday?.end_time || f.work_end_time,
                              }));
                            }}
                          />
                        </div>
                      ) : null}
                    </>
                  )}

                  {isFaculty && (
                    <>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Qualification
                        </Label>
                        {isEditing ? (
                          <Input
                            maxLength={120}
                            value={editForm.qualification}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, qualification: e.target.value }))
                            }
                            placeholder="Qualification"
                            className="bg-background"
                          />
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.qualification || "N/A"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Specialization
                        </Label>
                        {isEditing ? (
                          <Input
                            maxLength={120}
                            value={editForm.specialization}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, specialization: e.target.value }))
                            }
                            placeholder="Specialization"
                            className="bg-background"
                          />
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.specialization || "N/A"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 flex flex-col">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Levels
                        </Label>
                        {isEditing || isAdding ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                className="w-full justify-between font-normal bg-background h-auto min-h-9 py-1.5"
                              >
                                <div className="flex gap-1 flex-wrap items-center mr-2">
                                  {editForm.levels && editForm.levels.length > 0 ? (
                                    editForm.levels.map(l => {
                                      const lvlDetail = academicLevels.find(al => al.id === l);
                                      return (
                                        <span key={l} className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground border border-border/50">
                                          {lvlDetail ? lvlDetail.name : l}
                                        </span>
                                      );
                                    })
                                  ) : (
                                    <span className="text-muted-foreground">Select Levels</span>
                                  )}
                                </div>
                                <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56 max-h-60 overflow-y-auto">
                              {academicLevels.map((lvl) => (
                                <DropdownMenuCheckboxItem
                                  key={lvl.id}
                                  checked={editForm.levels.includes(lvl.id)}
                                  onSelect={(e) => e.preventDefault()}
                                  onCheckedChange={(checked) => {
                                    setEditForm((f) => {
                                      const newLevels = checked
                                        ? [...f.levels, lvl.id]
                                        : f.levels.filter((v) => v !== lvl.id);
                                      return { ...f, levels: newLevels};
                                    });
                                  }}
                                >
                                  {lvl.name}
                                </DropdownMenuCheckboxItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {selectedUser?.levels_details && selectedUser.levels_details.length > 0
                              ? selectedUser.levels_details.map((lvlDetail: any) => (
                                  <span key={lvlDetail.id} className="inline-flex bg-muted/50 px-2 py-0.5 rounded-md text-xs border border-border/50">
                                    {lvlDetail.name}
                                  </span>
                                ))
                              : selectedUser?.levels && selectedUser.levels.length > 0
                                ? selectedUser.levels.map((lvl: any) => {
                                    const lvlStr = typeof lvl === "object" && lvl !== null ? lvl.id : lvl;
                                    const lvlName = typeof lvl === "object" && lvl !== null && lvl.name ? lvl.name : lvlStr;
                                    const lvlDetail = academicLevels.find(al => al.id === lvlStr);
                                    return (
                                      <span key={lvlStr} className="inline-flex bg-muted/50 px-2 py-0.5 rounded-md text-xs border border-border/50">
                                        {lvlDetail ? lvlDetail.name : lvlName}
                                      </span>
                                    );
                                  })
                                : <span className="text-sm font-medium text-text-primary pt-0.5">{selectedUser?.level || "N/A"}</span>}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Employment Type
                        </Label>
                        {isEditing ? (
                          <Select
                            value={editForm.employment_type}
                            onValueChange={(val) =>
                              setEditForm((f) => ({ ...f, employment_type: val }))
                            }
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select Employment Type" />
                            </SelectTrigger>
                            <SelectContent>
                              {EMPLOYMENT_TYPE_CHOICES.map((c) => (
                                <SelectItem key={c.value} value={c.value}>
                                  {c.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {EMPLOYMENT_TYPE_CHOICES.find(
                              (c) => c.value === selectedUser?.employment_type,
                            )?.label ||
                              selectedUser?.employment_type ||
                              "N/A"}
                          </div>
                        )}
                      </div>


                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                          Session Hours
                        </Label>
                        {isEditing ? (
                          <>
                            <Input
                              type="number"
                              min="0"
                              max="24"
                              step="0.5"
                              value={editForm.session_hours}
                              onChange={(e) => {
                                setEditForm((f) => ({ ...f, session_hours: sanitizeDecimal(e.target.value, 2) }));
                                setFieldErrors((err) => ({ ...err, session_hours: undefined }));
                              }}
                              placeholder="Session Hours"
                              className={errorInputClass(Boolean(fieldErrors.session_hours), "bg-background")}
                            />
                            <FieldError message={fieldErrors.session_hours} />
                          </>
                        ) : (
                          <div className="text-sm font-medium text-text-primary pt-0.5">
                            {selectedUser?.session_hours || "N/A"}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {isFaculty && isPartTimeOrVisiting && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                        Hourly Rate
                      </Label>
                      {isEditing ? (
                        <>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editForm.hourly_rate}
                            onChange={(e) => {
                              setEditForm((f) => ({ ...f, hourly_rate: sanitizeDecimal(e.target.value, 2) }));
                              setFieldErrors((err) => ({ ...err, hourly_rate: undefined }));
                            }}
                            placeholder="Hourly Rate"
                            className={errorInputClass(Boolean(fieldErrors.hourly_rate), "bg-background")}
                          />
                          <FieldError message={fieldErrors.hourly_rate} />
                        </>
                      ) : (
                        <div className="text-sm font-medium text-text-primary pt-0.5">
                          {selectedUser?.hourly_rate || "N/A"}
                        </div>
                      )}
                    </div>
                  )}

                  {showSalary && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                        Salary
                      </Label>
                      {isEditing ? (
                        <>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editForm.salary}
                            onChange={(e) => {
                              setEditForm((f) => ({ ...f, salary: sanitizeDecimal(e.target.value, 2) }));
                              setFieldErrors((err) => ({ ...err, salary: undefined }));
                            }}
                            placeholder="Salary"
                            className={errorInputClass(Boolean(fieldErrors.salary), "bg-background")}
                          />
                          <FieldError message={fieldErrors.salary} />
                        </>
                      ) : (
                        <div className="text-sm font-medium text-text-primary pt-0.5">
                          {selectedUser?.salary || "N/A"}
                        </div>
                      )}
                    </div>
                  )}

                  {isPaperChecker && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                        Per Paper Rate
                      </Label>
                      {isEditing ? (
                        <>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editForm.per_paper_rate}
                            onChange={(e) => {
                              setEditForm((f) => ({ ...f, per_paper_rate: sanitizeDecimal(e.target.value, 2) }));
                              setFieldErrors((err) => ({ ...err, per_paper_rate: undefined }));
                            }}
                            placeholder="Per Paper Rate"
                            className={errorInputClass(Boolean(fieldErrors.per_paper_rate), "bg-background")}
                          />
                          <FieldError message={fieldErrors.per_paper_rate} />
                        </>
                      ) : (
                        <div className="text-sm font-medium text-text-primary pt-0.5">
                          {selectedUser?.per_paper_rate || "N/A"}
                        </div>
                      )}
                    </div>
                  )}

                  {isPrimaryExamSupervisor && (
                    <div className="col-span-full space-y-3 pt-2 pb-1 border-t border-border/60">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wider">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>Exam Duty Pay Rates</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                            Exam Pay (1.5 Hours)
                          </Label>
                          {isEditing ? (
                            <>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={editForm.exam_pay_1_5_hours}
                                onChange={(e) => {
                                  setEditForm((f) => ({ ...f, exam_pay_1_5_hours: sanitizeDecimal(e.target.value, 2) }));
                                  setFieldErrors((err) => ({ ...err, exam_pay_1_5_hours: undefined }));
                                }}
                                placeholder="0.00"
                                className={errorInputClass(Boolean(fieldErrors.exam_pay_1_5_hours), "bg-background")}
                              />
                              <FieldError message={fieldErrors.exam_pay_1_5_hours} />
                            </>
                          ) : (
                            <div className="text-sm font-medium font-mono text-text-primary pt-0.5">
                              {selectedUser?.exam_pay_1_5_hours !== undefined && selectedUser?.exam_pay_1_5_hours !== null && selectedUser?.exam_pay_1_5_hours !== ""
                                ? `₹${Number(selectedUser.exam_pay_1_5_hours).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                                : "₹0.00"}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                            Exam Pay (2.0 Hours)
                          </Label>
                          {isEditing ? (
                            <>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={editForm.exam_pay_2_hours}
                                onChange={(e) => {
                                  setEditForm((f) => ({ ...f, exam_pay_2_hours: sanitizeDecimal(e.target.value, 2) }));
                                  setFieldErrors((err) => ({ ...err, exam_pay_2_hours: undefined }));
                                }}
                                placeholder="0.00"
                                className={errorInputClass(Boolean(fieldErrors.exam_pay_2_hours), "bg-background")}
                              />
                              <FieldError message={fieldErrors.exam_pay_2_hours} />
                            </>
                          ) : (
                            <div className="text-sm font-medium font-mono text-text-primary pt-0.5">
                              {selectedUser?.exam_pay_2_hours !== undefined && selectedUser?.exam_pay_2_hours !== null && selectedUser?.exam_pay_2_hours !== ""
                                ? `₹${Number(selectedUser.exam_pay_2_hours).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                                : "₹0.00"}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                            Exam Pay (2.5 Hours)
                          </Label>
                          {isEditing ? (
                            <>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={editForm.exam_pay_2_5_hours}
                                onChange={(e) => {
                                  setEditForm((f) => ({ ...f, exam_pay_2_5_hours: sanitizeDecimal(e.target.value, 2) }));
                                  setFieldErrors((err) => ({ ...err, exam_pay_2_5_hours: undefined }));
                                }}
                                placeholder="0.00"
                                className={errorInputClass(Boolean(fieldErrors.exam_pay_2_5_hours), "bg-background")}
                              />
                              <FieldError message={fieldErrors.exam_pay_2_5_hours} />
                            </>
                          ) : (
                            <div className="text-sm font-medium font-mono text-text-primary pt-0.5">
                              {selectedUser?.exam_pay_2_5_hours !== undefined && selectedUser?.exam_pay_2_5_hours !== null && selectedUser?.exam_pay_2_hours !== ""
                                ? `₹${Number(selectedUser.exam_pay_2_5_hours).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                                : "₹0.00"}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                            Exam Pay (3.0 Hours)
                          </Label>
                          {isEditing ? (
                            <>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={editForm.exam_pay_3_hours}
                                onChange={(e) => {
                                  setEditForm((f) => ({ ...f, exam_pay_3_hours: sanitizeDecimal(e.target.value, 2) }));
                                  setFieldErrors((err) => ({ ...err, exam_pay_3_hours: undefined }));
                                }}
                                placeholder="0.00"
                                className={errorInputClass(Boolean(fieldErrors.exam_pay_3_hours), "bg-background")}
                              />
                              <FieldError message={fieldErrors.exam_pay_3_hours} />
                            </>
                          ) : (
                            <div className="text-sm font-medium font-mono text-text-primary pt-0.5">
                              {selectedUser?.exam_pay_3_hours !== undefined && selectedUser?.exam_pay_3_hours !== null && selectedUser?.exam_pay_3_hours !== ""
                                ? `₹${Number(selectedUser.exam_pay_3_hours).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                                : "₹0.00"}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                {/* Actions Footer */}
                <div className="pt-4 border-t border-border">
                  {!isEditing ? (
                    <Button
                      className="w-full bg-primary hover:bg-primary-dark text-primary-foreground font-semibold"
                      onClick={startEditing}
                    >
                      <Pencil className="w-4 h-4 mr-2" />
                      Update Details
                    </Button>
                  ) : (
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={cancelEditing}
                        disabled={updateLoading}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                      <Button
                        className="flex-1 bg-primary hover:bg-primary-dark text-primary-foreground font-semibold"
                        onClick={isAdding ? addUser : handleUpdateUser}
                        disabled={updateLoading}
                      >
                        {updateLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />{" "}
                            {isAdding ? "Add User" : "Save Changes"}
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-10">
                Failed to load user details.
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}