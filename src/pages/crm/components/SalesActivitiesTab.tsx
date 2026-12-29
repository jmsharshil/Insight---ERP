import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import { salesActions, userActions } from "@/redux/actions";
import { setPlans, setOdometerReadings, setSalesLoading } from "@/redux/slices/salesSlice";
import {
  MapPin,
  Calendar,
  Camera,
  Plus,
  RefreshCw,
  Gauge,
  User,
  Users,
  Image as ImageIcon,
  CheckCircle2,
  Navigation,
  FileText,
  Clock,
  Eye,
  ExternalLink,
  Check,
  X,
  BookOpen,
  Target,
  Phone,
  Mic,
  Package,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import { API } from "@/service/api";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import {
  SalesDailyActivity,
  SalesActivityPhoto,
  SalesPhotoType,
  PHOTO_TYPE_LABELS,
  OdometerReading,
  SalesDailyPlan,
  getActivityCategory,
  getPhotoLabel,
  getPhotoDisplayLabel,
} from "@/types/salesActivity";
import { TableSkeleton } from "@/components/common/Skeletons";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  FieldErrors,
  cleanErrors,
  firstError,
  hasErrors,
  sanitizeDecimal,
  validateDateRange,
  validateNonNegativeNumber,
  validateNumberRange,
  validatePositiveNumber,
  validateRequired,
} from "@/utils/formValidation";

const PHOTO_TYPES: { value: SalesPhotoType; label: string; isMeter?: boolean }[] = [
  { value: "start_selfie", label: "Start of Day Selfie" },
  { value: "start_odometer", label: "Start Odometer", isMeter: true },
  { value: "school_interior", label: "School Interior" },
  { value: "school_exterior", label: "School Exterior" },
  { value: "exhibition", label: "Event" },
  { value: "end_odometer", label: "End Odometer", isMeter: true },
  { value: "end_selfie", label: "End of Day Selfie" },
  { value: "event_start_selfie", label: "Event Start Selfie" },
  { value: "event_end_selfie", label: "Event End Selfie" },
];

export default function SalesActivitiesTab() {
  const toast = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const dispatch = useDispatch<AppDispatch>();
  const { plans, odometerReadings, loading } = useSelector((state: RootState) => state.sales);

  const storageKey = getFilterStorageKey("crm_sales_activities", user?.id);
  const persistedFilters = loadPersistedFilters(storageKey, {
    dateFilter: "today",
    fromDate: "",
    toDate: "",
    userIdFilter: "all",
    statusFilter: "all",
    isPaidFilter: "all",
    search: "",
  });

  const urlUserId = searchParams.get("user_id");
  const urlFromDate = searchParams.get("from_date");
  const urlToDate = searchParams.get("to_date");
  const urlStatus = searchParams.get("status");
  const urlSearch = searchParams.get("search");
  const urlDate = searchParams.get("date");

  const [dateFilter, setDateFilter] = useState(urlDate ?? persistedFilters.dateFilter);
  // Filters
  const [fromDate, setFromDate] = useState(urlFromDate ?? persistedFilters.fromDate);
  const [toDate, setToDate] = useState(urlToDate ?? persistedFilters.toDate);
  const [userIdFilter, setUserIdFilter] = useState(urlUserId ?? persistedFilters.userIdFilter);
  const [statusFilter, setStatusFilter] = useState(urlStatus ?? persistedFilters.statusFilter);
  const [isPaidFilter, setIsPaidFilter] = useState(persistedFilters.isPaidFilter);
  const [search, setSearch] = useState(urlSearch ?? persistedFilters.search);

  useEffect(() => {
    if (urlDate !== null) setDateFilter(urlDate);
    if (urlFromDate !== null) setFromDate(urlFromDate);
    if (urlToDate !== null) setToDate(urlToDate);
    if (urlUserId !== null) setUserIdFilter(urlUserId);
    if (urlStatus !== null) setStatusFilter(urlStatus);
    if (urlSearch !== null) setSearch(urlSearch);
  }, [urlDate, urlFromDate, urlToDate, urlUserId, urlStatus, urlSearch]);

  useEffect(() => {
    savePersistedFilters(storageKey, {
      dateFilter,
      fromDate,
      toDate,
      userIdFilter,
      statusFilter,
      isPaidFilter,
      search,
    });
  }, [storageKey, dateFilter, fromDate, toDate, userIdFilter, statusFilter, isPaidFilter, search]);

  const [teamUsers, setTeamUsers] = useState<any[]>([]);

  const fetchTeamUsers = useCallback(() => {
    dispatch({
      type: userActions.GET_USERS,
      method: "GET",
      endPoint: API.USERS.LIST,
      auth: true,
      getResponse: (data: any) => {
        const allUsers = Array.isArray(data?.results) ? data.results : Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        setTeamUsers(allUsers.filter((u: any) => u.role !== "student" && u.role !== "parents" && u.role !== "parent"));
      },
      getError: (err: any) => {
        console.error("Failed to fetch team users:", err);
      }
    });
  }, [dispatch]);

  useEffect(() => {
    fetchTeamUsers();
  }, [fetchTeamUsers]);

  // Create Activity Dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [planDescription, setPlanDescription] = useState("");
  const [planDate, setPlanDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  // Upload Photo Dialog
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<SalesDailyActivity | null>(null);
  const [photoType, setPhotoType] = useState<SalesPhotoType>("start_selfie");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [odometerKms, setOdometerKms] = useState("");
  const [gettingLocation, setGettingLocation] = useState(false);

  // Preview Image Modal
  const [previewPhoto, setPreviewPhoto] = useState<SalesActivityPhoto | null>(null);

  const selectedPlan = useMemo(() => {
    if (!selectedActivity) return null;
    return plans.find(p => p.id === (selectedActivity as any).plan || p.activities?.some(a => a.id === selectedActivity.id)) || null;
  }, [selectedActivity, plans]);

  const previewPhotoCategory = useMemo(() => {
    if (!previewPhoto) return "default";
    const act = plans.flatMap(p => p.activities || []).find(a => a.id === previewPhoto.activity);
    const plan = plans.find(p => p.id === (act as any)?.plan || p.activities?.some(a => a.id === act?.id) || p.photos?.some(ph => ph.id === previewPhoto.id));
    return getActivityCategory(act, plan, plans);
  }, [previewPhoto, plans]);

  // Odometer Approval/Rejection State
  const [approveOdoReading, setApproveOdoReading] = useState<OdometerReading | null>(null);
  const [expensePerKm, setExpensePerKm] = useState<string>("6.50");
  const [rejectOdoReading, setRejectOdoReading] = useState<OdometerReading | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>("");

  // Bulk Settlement State
  const [bulkSettlementOpen, setBulkSettlementOpen] = useState(false);
  const [bulkMonth, setBulkMonth] = useState<number>(new Date().getMonth() + 1);
  const [bulkYear, setBulkYear] = useState<number>(new Date().getFullYear());
  const [bulkUserId, setBulkUserId] = useState<string>("");
  const [bulkExpensePerKm2W, setBulkExpensePerKm2W] = useState<string>("5.00");
  const [bulkExpensePerKm4W, setBulkExpensePerKm4W] = useState<string>("12.00");
  const [bulkRejectionReason, setBulkRejectionReason] = useState<string>("");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkOdoSummary, setBulkOdoSummary] = useState<{
    pending2W: number; pending4W: number; pendingCount2W: number; pendingCount4W: number;
    approved2W: number; approved4W: number; approvedCount2W: number; approvedCount4W: number;
  } | null>(null);
  const [customSettlementAmount, setCustomSettlementAmount] = useState<string>("");

  // Validation error states
  const [dateFilterError, setDateFilterError] = useState<string | undefined>(undefined);
  const [createErrors, setCreateErrors] = useState<FieldErrors<"planDate">>({});
  const [photoErrors, setPhotoErrors] = useState<
    FieldErrors<"photoFile" | "odometerKms" | "latitude" | "longitude">
  >({});
  const [approveErrors, setApproveErrors] = useState<FieldErrors<"expensePerKm">>({});
  const [rejectErrors, setRejectErrors] = useState<FieldErrors<"rejectionReason">>({});
  const [bulkErrors, setBulkErrors] = useState<
    FieldErrors<
      "bulkUserId" | "bulkExpensePerKm2W" | "bulkExpensePerKm4W" | "customSettlementAmount" | "bulkRejectionReason"
    >
  >({});

  useEffect(() => {
    setCustomSettlementAmount("");
  }, [bulkOdoSummary, bulkExpensePerKm2W, bulkExpensePerKm4W]);

  useEffect(() => {
    if (bulkSettlementOpen && bulkUserId && bulkMonth && bulkYear) {
      const start = new Date(bulkYear, bulkMonth - 1, 1).toISOString().split("T")[0];
      const end = new Date(bulkYear, bulkMonth, 0).toISOString().split("T")[0];
      
      dispatch({
        type: salesActions.GET_ODOMETER_READINGS,
        method: "GET",
        endPoint: `${API.SALES.ODOMETER_READINGS}?user_id=${bulkUserId}&from_date=${start}&to_date=${end}`,
        auth: true,
        getResponse: (data: any) => {
          const list = Array.isArray(data?.results) ? data.results : Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
          let p2W = 0, p4W = 0, pC2W = 0, pC4W = 0;
          let a2W = 0, a4W = 0, aC2W = 0, aC4W = 0;
          list.forEach((r: any) => {
            if (r.status === "pending") {
              if (r.vehicle_type === "2W") {
                p2W += parseFloat(r.total_kms) || 0;
                pC2W++;
              } else if (r.vehicle_type === "4W") {
                p4W += parseFloat(r.total_kms) || 0;
                pC4W++;
              }
            } else if (r.status === "approved" && !r.is_paid) {
              if (r.vehicle_type === "2W") {
                a2W += parseFloat(r.total_kms) || 0;
                aC2W++;
              } else if (r.vehicle_type === "4W") {
                a4W += parseFloat(r.total_kms) || 0;
                aC4W++;
              }
            }
          });
          setBulkOdoSummary({ 
            pending2W: p2W, pending4W: p4W, pendingCount2W: pC2W, pendingCount4W: pC4W,
            approved2W: a2W, approved4W: a4W, approvedCount2W: aC2W, approvedCount4W: aC4W
          });
        },
        getError: (err: any) => {
          console.error(err);
        }
      });
    } else {
      setBulkOdoSummary(null);
    }
  }, [bulkSettlementOpen, bulkUserId, bulkMonth, bulkYear, dispatch]);

  const isSalesStaff =
    user?.role === "sales_executive" ||
    user?.role === "sales_senior_executive" ||
    user?.role === "tele_caller";

  const canApproveOdoAccess = user?.role === "super_admin" || user?.role === "accountant";

  const fetchPlans = useCallback(() => {
    const rangeErr = validateDateRange(fromDate, toDate, "From date", "To date");
    if (rangeErr) {
      setDateFilterError(rangeErr);
      return;
    }
    setDateFilterError(undefined);

    const params = new URLSearchParams();
    if (dateFilter && dateFilter !== 'all' && !fromDate && !toDate) params.append("date", dateFilter);
    if (search) params.append("search", search);
    if (fromDate) params.append("from_date", fromDate);
    if (toDate) {
      params.append("to_date", toDate);
    } else if (fromDate) {
      params.append("to_date", fromDate);
    }
    if (userIdFilter && userIdFilter !== "all") params.append("user_id", userIdFilter);
    if (statusFilter && statusFilter !== "all") params.append("status", statusFilter);
    if (isPaidFilter && isPaidFilter !== "all") params.append("is_paid", isPaidFilter);

    const query = params.toString() ? `?${params.toString()}` : "";

    dispatch({
      type: salesActions.GET_PLANS,
      method: "GET",
      endPoint: `${API.SALES.PLANS}${query}`,
      auth: true,
      setLoading: (val: boolean) => dispatch(setSalesLoading(val)),
      getResponse: (data: any) => {
        const list = Array.isArray(data?.results) ? data.results : Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        dispatch(setPlans(list));
      },
      getError: (err: any) => {
        toast.error(err.message || "Failed to load sales plans");
      }
    });

    dispatch({
      type: salesActions.GET_ODOMETER_READINGS,
      method: "GET",
      endPoint: `${API.SALES.ODOMETER_READINGS}${query}`,
      auth: true,
      getResponse: (data: any) => {
        const list = Array.isArray(data?.results) ? data.results : Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        dispatch(setOdometerReadings(list));
      }
    });
  }, [toast, search, fromDate, toDate, userIdFilter, statusFilter, isPaidFilter, dateFilter, dispatch]);

  const handleApproveOdo = () => {
    if (!approveOdoReading) return;
    const errors = cleanErrors({
      expensePerKm: validatePositiveNumber(expensePerKm, true, "Expense per KM"),
    });
    if (hasErrors(errors)) {
      setApproveErrors(errors);
      toast.error(firstError(errors) || "Please enter a valid expense per KM.");
      return;
    }
    setApproveErrors({});

    dispatch({
      type: salesActions.APPROVE_ODOMETER,
      method: "POST",
      endPoint: API.SALES.ODOMETER_READING_APPROVE(approveOdoReading.id),
      auth: true,
      body: { expense_per_km: parseFloat(expensePerKm) },
      getResponse: () => {
        toast.success("Odometer reading approved successfully");
        setApproveOdoReading(null);
        fetchPlans();
      },
      getError: (err: any) => {
        toast.error(err.message || "An error occurred");
      }
    });
  };

  const handleRejectOdo = () => {
    if (!rejectOdoReading) return;
    const errors = cleanErrors({
      rejectionReason: validateRequired(rejectionReason, "Rejection reason"),
    });
    if (hasErrors(errors)) {
      setRejectErrors(errors);
      toast.error(firstError(errors) || "Please provide a rejection reason.");
      return;
    }
    setRejectErrors({});

    dispatch({
      type: salesActions.REJECT_ODOMETER,
      method: "POST",
      endPoint: API.SALES.ODOMETER_READING_REJECT(rejectOdoReading.id),
      auth: true,
      body: { rejection_reason: rejectionReason.trim() },
      getResponse: () => {
        toast.success("Odometer reading rejected successfully");
        setRejectOdoReading(null);
        setRejectionReason("");
        fetchPlans();
      },
      getError: (err: any) => {
        toast.error(err.message || "An error occurred");
      }
    });
  };

  const handleBulkApprove = () => {
    const errors = cleanErrors({
      bulkUserId: !bulkUserId || !bulkMonth || !bulkYear ? "Please select User, Month, and Year." : undefined,
      bulkExpensePerKm2W: validatePositiveNumber(bulkExpensePerKm2W, true, "2W Expense/KM"),
      bulkExpensePerKm4W: validatePositiveNumber(bulkExpensePerKm4W, true, "4W Expense/KM"),
      customSettlementAmount: validateNonNegativeNumber(
        customSettlementAmount,
        false,
        "Estimated settlement amount"
      ),
    });
    if (hasErrors(errors)) {
      setBulkErrors(errors);
      toast.error(firstError(errors) || "Please fix the highlighted fields.");
      return;
    }
    setBulkErrors({});

    dispatch({
      type: salesActions.BULK_APPROVE_ODOMETER,
      method: "POST",
      endPoint: API.SALES.ODOMETER_MONTHLY_APPROVE,
      auth: true,
      setLoading: (val: boolean) => setBulkLoading(val),
      body: {
        user_id: bulkUserId,
        month: bulkMonth,
        year: bulkYear,
        expense_per_km_2w: parseFloat(bulkExpensePerKm2W),
        expense_per_km_4w: parseFloat(bulkExpensePerKm4W),
        total_expense: customSettlementAmount !== "" 
          ? parseFloat(customSettlementAmount) 
          : (((bulkOdoSummary?.pending2W || 0) + (bulkOdoSummary?.approved2W || 0)) * parseFloat(bulkExpensePerKm2W || "0")) + (((bulkOdoSummary?.pending4W || 0) + (bulkOdoSummary?.approved4W || 0)) * parseFloat(bulkExpensePerKm4W || "0")),
      },
      getResponse: (data: any) => {
        toast.success(data?.message || "Bulk approval successful");
        setBulkSettlementOpen(false);
        fetchPlans();
      },
      getError: (err: any) => {
        toast.error(err.message || "An error occurred");
      }
    });
  };

  const handleBulkReject = () => {
    const errors = cleanErrors({
      bulkUserId: !bulkUserId || !bulkMonth || !bulkYear ? "Please select User, Month, and Year." : undefined,
      bulkRejectionReason: validateRequired(bulkRejectionReason, "Rejection reason"),
    });
    if (hasErrors(errors)) {
      setBulkErrors(errors);
      toast.error(firstError(errors) || "Please fix the highlighted fields.");
      return;
    }
    setBulkErrors({});

    dispatch({
      type: salesActions.BULK_REJECT_ODOMETER,
      method: "POST",
      endPoint: API.SALES.ODOMETER_MONTHLY_REJECT,
      auth: true,
      setLoading: (val: boolean) => setBulkLoading(val),
      body: {
        user_id: bulkUserId,
        month: bulkMonth,
        year: bulkYear,
        rejection_reason: bulkRejectionReason.trim(),
      },
      getResponse: (data: any) => {
        toast.success(data?.message || "Bulk rejection successful");
        setBulkSettlementOpen(false);
        fetchPlans();
      },
      getError: (err: any) => {
        toast.error(err.message || "An error occurred");
      }
    });
  };

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  // Geolocation fetcher
  const fetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setGettingLocation(false);
        toast.success("Current GPS location acquired");
      },
      (err) => {
        setGettingLocation(false);
        toast.error(`Unable to get location: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleCreatePlan = () => {
    const errors = cleanErrors({
      planDate: validateRequired(planDate, "Activity date"),
    });
    if (hasErrors(errors)) {
      setCreateErrors(errors);
      toast.error(firstError(errors) || "Please select an activity date.");
      return;
    }
    setCreateErrors({});

    dispatch({
      type: salesActions.CREATE_PLAN,
      method: "POST",
      endPoint: API.SALES.PLANS,
      auth: true,
      setLoading: (val: boolean) => setCreateLoading(val),
      body: {
        plan_date: planDate,
        description: planDescription.trim(),
      },
      getResponse: () => {
        toast.success("Daily plan initialized successfully.");
        setCreateOpen(false);
        setPlanDescription("");
        fetchPlans();
      },
      getError: (err: any) => {
        toast.error(err.message || "An error occurred");
      }
    });
  };

  const handleOpenGeneralPhoto = (type: SalesPhotoType) => {
    setSelectedActivity(null);
    setPhotoType(type);
    setPhotoErrors({});
    setPhotoOpen(true);
  };

  const handleUploadPhoto = () => {
    if (!selectedActivity && photoType !== "start_selfie" && photoType !== "end_selfie") {
      toast.error("Please select an activity to upload this photo type.");
      return;
    }

    const isMeterType = photoType === "start_odometer" || photoType === "end_odometer";
    let odoErr: string | undefined;
    if (isMeterType) {
      odoErr = validateNonNegativeNumber(odometerKms, true, "Odometer reading");
      if (!odoErr && photoType === "end_odometer" && selectedActivity) {
        const startOdoVal = selectedActivity.photos?.find((p) => p.photo_type === "start_odometer")?.odometer_kms;
        if (startOdoVal !== undefined && startOdoVal !== null && Number(odometerKms) < Number(startOdoVal)) {
          odoErr = `End odometer reading (${odometerKms}) cannot be less than start odometer (${startOdoVal}).`;
        }
      }
    }

    const errors = cleanErrors({
      photoFile: !photoFile ? "Please select an image to upload." : undefined,
      odometerKms: odoErr,
      latitude: validateNumberRange(latitude, -90, 90, true, "Latitude"),
      longitude: validateNumberRange(longitude, -180, 180, true, "Longitude"),
    });

    if (hasErrors(errors) || !photoFile) {
      setPhotoErrors(errors);
      toast.error(firstError(errors) || "Please fix the highlighted fields.");
      return;
    }
    setPhotoErrors({});

    // Check exhibition photo count
    if (photoType === "exhibition" && selectedActivity) {
      const exhibitionCount = selectedActivity.photos.filter((p) => p.photo_type === "exhibition").length;
      if (exhibitionCount >= 6) {
        const cat = getActivityCategory(selectedActivity, selectedPlan, plans);
        const typeName = cat === "seminar" ? "seminar" : "event";
        toast.error(`A maximum of 6 ${typeName} photos is allowed per activity day.`);
        return;
      }
    }

    const formData = new FormData();
    formData.append("photo", photoFile);
    formData.append("photo_type", photoType);
    formData.append("latitude", latitude);
    formData.append("longitude", longitude);
    if (isMeterType) {
      formData.append("odometer_kms", odometerKms);
    }
    formData.append("captured_at", new Date().toISOString());

    const endpoint = selectedActivity 
      ? API.SALES.ACTIVITY_PHOTOS(selectedActivity.id)
      : API.SALES.PHOTOS;

    dispatch({
      type: salesActions.UPLOAD_ACTIVITY_PHOTO,
      method: "POST",
      endPoint: endpoint,
      auth: true,
      isFormData: true,
      body: formData,
      setLoading: (val: boolean) => setPhotoLoading(val),
      getResponse: () => {
        toast.success("Photo verification uploaded successfully.");
        setPhotoOpen(false);
        setPhotoFile(null);
        setOdometerKms("");
        fetchPlans();
      },
      getError: (err: any) => {
        toast.error(err.message || "An error occurred during upload");
      }
    });
  };

  const normalizeToYMD = (dateStr?: string | null): string => {
    if (!dateStr) return "";
    const clean = dateStr.split("T")[0].trim();
    if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(clean)) {
      const [d, m, y] = clean.split(/[-/]/);
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      return clean;
    }
    const parsed = Date.parse(clean);
    if (!isNaN(parsed)) {
      const dt = new Date(parsed);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    }
    return clean;
  };

  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      // Date filter check
      const planFrom = normalizeToYMD(plan.from_date);
      const planTo = normalizeToYMD(plan.to_date);
      const planSingleDate = normalizeToYMD(plan.plan_date) || planFrom || planTo;
      const normFrom = normalizeToYMD(fromDate);
      const normTo = normalizeToYMD(toDate);

      if (normFrom) {
        const targetTo = normTo || normFrom;
        if (planFrom && planTo) {
          if (planFrom > targetTo || planTo < normFrom) return false;
        } else {
          if (planSingleDate && (planSingleDate < normFrom || planSingleDate > targetTo)) return false;
        }
      } else if (normTo) {
        if (planFrom && planTo) {
          if (planFrom > normTo) return false;
        } else {
          if (planSingleDate && planSingleDate > normTo) return false;
        }
      }

      if (statusFilter !== "all" || isPaidFilter !== "all") {
        const actOdoReading = odometerReadings.find((r: any) => (r.activity?.id || r.activity) === plan.id) || (plan as any).odometer_reading || (plan as any).odometer_claim;
        if (!actOdoReading) return false;
        if (statusFilter !== "all" && actOdoReading.status !== statusFilter) return false;
        if (isPaidFilter !== "all" && String(actOdoReading.is_paid) !== isPaidFilter) return false;
      }
      return true;
    });
  }, [plans, fromDate, toDate, statusFilter, isPaidFilter, odometerReadings]);

  const groupedPlans = useMemo(() => {
    return filteredPlans.reduce((acc, plan) => {
      const userName = plan.user_name || "Sales Executive";
      if (!acc[userName]) acc[userName] = [];
      acc[userName].push(plan);
      return acc;
    }, {} as Record<string, typeof filteredPlans>);
  }, [filteredPlans]);

  return (
    <div className="space-y-4">
      {/* Top Header & Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded-xl border border-border/60 shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground font-medium">From:</span>
            <Input
              type="date"
              title="From Date"
              className={errorInputClass(Boolean(dateFilterError), "h-9 w-40 text-sm")}
              value={fromDate}
              onChange={(e) => {
                const nextFrom = e.target.value;
                setFromDate(nextFrom);
                const err = validateDateRange(nextFrom, toDate, "From date", "To date");
                setDateFilterError(err);
                if (err) toast.error(err);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground font-medium">To:</span>
            <Input
              type="date"
              title="To Date"
              min={fromDate || undefined}
              className={errorInputClass(Boolean(dateFilterError), "h-9 w-40 text-sm")}
              value={toDate}
              onChange={(e) => {
                const nextTo = e.target.value;
                setToDate(nextTo);
                const err = validateDateRange(fromDate, nextTo, "From date", "To date");
                setDateFilterError(err);
                if (err) toast.error(err);
              }}
            />
          </div>
          <FieldError message={dateFilterError} className="w-full" />
          <Select value={userIdFilter} onValueChange={setUserIdFilter}>
            <SelectTrigger className="h-9 w-40 text-sm">
              <SelectValue placeholder="Team Member" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Members</SelectItem>
              {teamUsers.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.first_name ? `${u.first_name} ${u.last_name}` : (u.name || u.username || u.email || u.id)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-32 text-sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          {/* <Select value={isPaidFilter} onValueChange={setIsPaidFilter}>
            <SelectTrigger className="h-9 w-32 text-sm">
              <SelectValue placeholder="Payment" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              <SelectItem value="true">Paid</SelectItem>
              <SelectItem value="false">Unpaid</SelectItem>
            </SelectContent>
          </Select> */}
          {(search || fromDate || toDate || (userIdFilter && userIdFilter !== "all") || (statusFilter && statusFilter !== "all") || (isPaidFilter && isPaidFilter !== "all")) && (
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => {
                clearPersistedFilters(storageKey);
                setSearch("");
                setFromDate("");
                setToDate("");
                setUserIdFilter("all");
                setStatusFilter("all");
                setIsPaidFilter("all");
                setDateFilter("today");
              }}
            >
              Clear
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-9 gap-1" onClick={fetchPlans}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
      </div>

      {/* Activities Grid */}
      {loading ? (
        <TableSkeleton rows={4} columns={4} />
      ) : filteredPlans.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-xl bg-muted/20">
          <Navigation className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-50" />
          <h3 className="font-semibold text-foreground text-sm">No Field Activities Found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {isSalesStaff
              ? "You haven't logged any field activities yet. Click the button above to start your day's log."
              : "No field activities match the current filter criteria."}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedPlans).map(([userName, userPlans]) => {
            // Group plans and day verification photos by Day/Date
            const dayGroupsMap = new Map<
              string,
              {
                dateKey: string;
                displayDate: string;
                dayPhotos: any[];
                plans: typeof userPlans;
              }
            >();

            userPlans.forEach((plan) => {
              const planDateRaw = plan.plan_date || plan.from_date || plan.created_at || "";
              const dateKey = normalizeToYMD(planDateRaw) || "unknown";

              if (!dayGroupsMap.has(dateKey)) {
                const displayDate =
                  dateKey !== "unknown" && !isNaN(Date.parse(dateKey))
                    ? new Date(dateKey).toLocaleDateString("en-GB", {
                        weekday: "short",
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : planDateRaw || "Unknown Date";

                dayGroupsMap.set(dateKey, {
                  dateKey,
                  displayDate,
                  dayPhotos: [],
                  plans: [],
                });
              }

              const group = dayGroupsMap.get(dateKey)!;
              group.plans.push(plan);

              if (plan.photos && plan.photos.length > 0) {
                plan.photos.forEach((photo: any) => {
                  const photoDateRaw = photo.captured_at || photo.created_at || planDateRaw;
                  const photoDateKey = normalizeToYMD(photoDateRaw) || dateKey;

                  let targetGroup = dayGroupsMap.get(photoDateKey);
                  if (!targetGroup) {
                    const displayDate =
                      photoDateKey !== "unknown" && !isNaN(Date.parse(photoDateKey))
                        ? new Date(photoDateKey).toLocaleDateString("en-GB", {
                            weekday: "short",
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : photoDateRaw || "Unknown Date";

                    targetGroup = {
                      dateKey: photoDateKey,
                      displayDate,
                      dayPhotos: [],
                      plans: [],
                    };
                    dayGroupsMap.set(photoDateKey, targetGroup);
                  }

                  if (!targetGroup.dayPhotos.some((p: any) => p.id === photo.id)) {
                    targetGroup.dayPhotos.push({ ...photo, dateKey: photoDateKey });
                  }
                });
              }
            });

            const sortedDayGroups = Array.from(dayGroupsMap.values()).sort((a, b) =>
              b.dateKey.localeCompare(a.dateKey)
            );

            return (
              <div key={userName} className="space-y-6">
                <h3 className="text-lg font-bold border-b pb-2 text-primary flex items-center gap-2">
                  <User className="w-5 h-5" /> {userName}
                </h3>

                <div className="space-y-6">
                  {sortedDayGroups.map((dayGroup) => (
                    <div
                      key={dayGroup.dateKey}
                      className="space-y-4 rounded-xl border border-border/60 bg-muted/10 p-5 shadow-sm"
                    >
                      {/* Day Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-primary" />
                          <h4 className="text-sm font-bold text-foreground">
                            {dayGroup.displayDate}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2">
                          {dayGroup.dayPhotos.length > 0 && (
                            <Badge variant="outline" className="text-xs bg-primary/5 text-primary gap-1">
                              <Camera className="w-3 h-3" />
                              {dayGroup.dayPhotos.length} {dayGroup.dayPhotos.length === 1 ? "Verification Photo" : "Verification Photos"}
                            </Badge>
                          )}
                          {dayGroup.plans.length > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {dayGroup.plans.length} {dayGroup.plans.length === 1 ? "Activity / Plan" : "Activities / Plans"}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* 1 Day Verification Photos section for THIS day */}
                      {dayGroup.dayPhotos.length > 0 && (
                        <div className="rounded-lg bg-background border border-border/60 p-4 space-y-3 shadow-xs">
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <Camera className="w-3.5 h-3.5 text-primary" /> Day Verification Photos ({dayGroup.dayPhotos.length})
                            </h5>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {dayGroup.dayPhotos.map((p: any) => {
                              const displayLabel =
                                PHOTO_TYPE_LABELS[p.photo_type as SalesPhotoType] ||
                                p.photo_type_display ||
                                p.photo_type?.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) ||
                                "Verification Photo";

                              return (
                                <div
                                  key={p.id}
                                  className="group relative rounded-lg border border-border/80 bg-background overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                                  onClick={() => setPreviewPhoto(p)}
                                >
                                  <div className="aspect-video w-full bg-muted/40 relative flex items-center justify-center overflow-hidden">
                                    <img
                                      src={p.photo}
                                      alt={displayLabel}
                                      loading="lazy"
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      onError={(e) => {
                                        (e.target as any).src = "https://placehold.co/400x300?text=Photo+Unavailable";
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <Eye className="w-5 h-5" />
                                    </div>
                                  </div>
                                  <div className="p-2 space-y-1">
                                    <div className="text-[11px] font-semibold truncate text-foreground" title={displayLabel}>
                                      {displayLabel}
                                    </div>
                                    {p.captured_at && (
                                      <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                        <Clock className="w-2.5 h-2.5" />
                                        {new Date(p.captured_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </div>
                                    )}
                                    {p.odometer_kms && (
                                      <div className="text-[10px] text-primary font-bold flex items-center gap-1">
                                        <Gauge className="w-3 h-3" /> {p.odometer_kms} km
                                      </div>
                                    )}
                                    {p.latitude && p.longitude ? (
                                      <a
                                        href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 truncate group/loc w-fit max-w-full"
                                        onClick={(e) => e.stopPropagation()}
                                        title="Open location in Google Maps"
                                      >
                                        <MapPin className="w-2.5 h-2.5 text-red-500 shrink-0 group-hover/loc:scale-110 transition-transform" />
                                        <span className="underline underline-offset-2 truncate">
                                          {p.latitude.substring(0, 7)}, {p.longitude.substring(0, 7)}
                                        </span>
                                      </a>
                                    ) : null}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Day's Events / Plans */}
                      <div className="grid grid-cols-1 gap-4">
                        {dayGroup.plans.map((plan) => (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 bg-card rounded-xl border border-border/60 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/40 pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-base text-foreground">
                        {plan.user_name || "Sales Executive"}
                      </span>
                      <Badge variant="outline" className="text-xs font-medium gap-1 bg-primary/5 text-primary">
                        <Calendar className="w-3 h-3" />
                        {plan.from_date && plan.to_date && plan.from_date !== plan.to_date 
                          ? `${plan.from_date} to ${plan.to_date}` 
                          : plan.plan_date}
                      </Badge>
                      {plan.type && (
                        <Badge variant="secondary" className="text-xs font-medium capitalize bg-secondary/50">
                          {plan.type.replace(/_/g, ' ')}
                        </Badge>
                      )}
                      {plan.status && (
                        <Badge variant="outline" className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 ${
                          plan.status === 'cancelled' ? 'text-destructive border-destructive/30 bg-destructive/10' :
                          plan.status === 'scheduled' || plan.status === 'pending' ? 'text-blue-600 dark:text-blue-400 border-blue-600/30 bg-blue-600/10' :
                          plan.status === 'ongoing' ? 'text-amber-600 dark:text-amber-400 border-amber-600/30 bg-amber-600/10' :
                          'text-green-600 dark:text-green-400 border-green-600/30 bg-green-600/10'
                        }`}>
                          {plan.status}
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1 pb-1">
                      {plan.timings && plan.timings.length > 0 ? (
                        <div className="flex flex-col gap-1.5 w-full mt-1 mb-1">
                          {plan.timings.map((t: any, idx: number) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-primary/70" />
                              <span>
                                <span className="font-medium mr-1">
                                  {t.date ? new Date(t.date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : t.date}:
                                </span>
                                {t.start_time ? t.start_time.substring(0, 5) : "--:--"}
                                {t.end_time ? ` to ${t.end_time.substring(0, 5)}` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (plan.start_time || plan.end_time) ? (
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-primary/70" />
                          <span>
                            {plan.start_time ? plan.start_time.substring(0, 5) : "--:--"}
                            {plan.end_time ? ` to ${plan.end_time.substring(0, 5)}` : ""}
                          </span>
                        </div>
                      ) : null}
                      {plan.place && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-primary/70" />
                          <span>{plan.place}</span>
                        </div>
                      )}
                    </div>

                    {plan.description && (
                      <p className="text-xs text-muted-foreground flex items-start gap-1.5 pt-0.5">
                        <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                        <span>{plan.description}</span>
                      </p>
                    )}

                    {plan.allocations && plan.allocations.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border/40">
                        <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                          <Package className="w-4 h-4" /> Allocations
                        </h5>
                        <div className="flex flex-wrap gap-2">
                          {plan.allocations.map((allocation: any) => (
                            <Badge key={allocation.id} variant="secondary" className="bg-muted text-muted-foreground text-xs py-1.5 px-3 flex items-center gap-2 shadow-sm border border-border/50">
                               <span className="font-medium text-foreground text-sm">{allocation.item_name}</span>
                               <span className="font-bold text-foreground bg-background px-2 py-0.5 rounded-md border border-border/60 shadow-sm">{allocation.quantity}</span>
                               {allocation.status && (
                                  <span className={`text-[10px] uppercase font-bold tracking-wider ml-1 ${allocation.status === 'issued' ? 'text-green-600 dark:text-green-500' : 'text-primary'}`}>
                                    {allocation.status}
                                  </span>
                               )}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Iterate over nested activities */}
                {plan.activities && plan.activities.length > 0 ? (
                  <div className="mt-8 pt-6 border-t border-border/40">
                    <div className="flex items-center gap-2 mb-5">
                      <div className="w-1.5 h-5 bg-primary rounded-full"></div>
                      <h4 className="text-base font-bold text-foreground tracking-tight">Activity Tasks ({plan.activities.length})</h4>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-5">
                      {plan.activities.map((act, index) => {
                        const activityCategory = getActivityCategory(act, plan, plans);
                        const startOdo = act.photos.find((p) => p.photo_type === "start_odometer")?.odometer_kms;
                        const endOdo = act.photos.find((p) => p.photo_type === "end_odometer")?.odometer_kms;
                        const distance =
                          startOdo && endOdo
                            ? (Number(endOdo) - Number(startOdo)).toFixed(1)
                            : null;
                            
                        const usedPhotoIds = new Set<string>();
                        const mappedSlotPhotos = new Map<string, any>();
                        
                        if (act.event_photo_slots) {
                          act.event_photo_slots.forEach((group) => {
                            group.slots.forEach((slot: any) => {
                              const slotKey = `${group.date}-${slot.slot}`;
                              if (slot.is_filled && slot.photo_id) {
                                const photo = act.photos?.find((ph) => ph.id === slot.photo_id);
                                if (photo) {
                                  mappedSlotPhotos.set(slotKey, photo);
                                  usedPhotoIds.add(photo.id);
                                } else {
                                  mappedSlotPhotos.set(slotKey, {
                                    id: slot.photo_id as string,
                                    photo: slot.photo_url as string,
                                    photo_type: slot.type,
                                    photo_type_display: getPhotoLabel(slot.type, activityCategory),
                                    latitude: "",
                                    longitude: "",
                                    created_at: new Date().toISOString()
                                  });
                                }
                              } else {
                                const match = act.photos?.find((p) => {
                                  if (usedPhotoIds.has(p.id)) return false;
                                  if (p.photo_type === slot.type) return true;
                                  if (slot.type === "event_start_selfie" && (p.photo_type === "meeting_interior" || p.photo_type === "seminar_start_selfie")) return true;
                                  if (slot.type === "event_end_selfie" && (p.photo_type === "meeting_exterior" || p.photo_type === "seminar_end_selfie")) return true;
                                  return false;
                                });
                                if (match) {
                                  mappedSlotPhotos.set(slotKey, match);
                                  usedPhotoIds.add(match.id);
                                }
                              }
                            });
                          });
                        }

                        return (
                          <div key={act.id} className="bg-card/40 border border-border/60 rounded-xl overflow-hidden hover:bg-card/80 hover:shadow-sm hover:border-border/80 transition-all">
                            <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-wrap items-center justify-between gap-3">
                                {act.name && (
                                  <div className="flex items-center gap-3">
                                     <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary font-bold text-sm shadow-sm border border-primary/10">
                                        {index + 1}
                                     </div>
                                     <div>
                                       <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                                         {act.name}
                                         {act.status && (
                                           <Badge variant="outline" className={`text-[9px] px-1.5 py-0 h-4 font-bold uppercase tracking-wider ${
                                             act.status === 'cancelled' ? 'text-destructive border-destructive/30 bg-destructive/10' :
                                             act.status === 'scheduled' || act.status === 'pending' ? 'text-blue-600 dark:text-blue-400 border-blue-600/30 bg-blue-600/10' :
                                             act.status === 'ongoing' ? 'text-amber-600 dark:text-amber-400 border-amber-600/30 bg-amber-600/10' :
                                             'text-green-600 dark:text-green-400 border-green-600/30 bg-green-600/10'
                                           }`}>
                                             {act.status}
                                           </Badge>
                                         )}
                                       </h4>
                                       <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                                         Sub-Activity Log
                                       </p>
                                     </div>
                                  </div>
                                )}
                                {isSalesStaff && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 text-xs bg-background shadow-sm hover:bg-primary hover:text-primary-foreground transition-colors"
                                    onClick={() => {
                                      setSelectedActivity(act);
                                      let initialType: SalesPhotoType = "start_odometer";
                                      if (act.event_photo_slots) {
                                        const unfilledSlot = act.event_photo_slots.flatMap(g => g.slots).find(s => !s.is_filled);
                                        const hasStartOdo = act.photos?.some(p => p.photo_type === "start_odometer");
                                        if (!hasStartOdo) {
                                          initialType = "start_odometer";
                                        } else if (unfilledSlot) {
                                          initialType = unfilledSlot.type as SalesPhotoType;
                                        } else {
                                          const hasEndOdo = act.photos?.some(p => p.photo_type === "end_odometer");
                                          initialType = hasEndOdo ? "start_odometer" : "end_odometer";
                                        }
                                      } else if (activityCategory === "meeting") {
                                        const hasStartOdo = act.photos?.some(p => p.photo_type === "start_odometer");
                                        const hasInterior = act.photos?.some(p => p.photo_type === "event_start_selfie" || (p.photo_type as string) === "meeting_interior");
                                        if (!hasStartOdo) initialType = "start_odometer";
                                        else if (!hasInterior) initialType = "event_start_selfie";
                                        else initialType = "event_end_selfie";
                                      } else if (activityCategory === "seminar") {
                                        const hasStartOdo = act.photos?.some(p => p.photo_type === "start_odometer");
                                        const hasStartSelfie = act.photos?.some(p => p.photo_type === "event_start_selfie" || (p.photo_type as string) === "seminar_start_selfie");
                                        if (!hasStartOdo) initialType = "start_odometer";
                                        else if (!hasStartSelfie) initialType = "event_start_selfie";
                                        else initialType = "exhibition";
                                      }
                                      setPhotoType(initialType);
                                      setPhotoOpen(true);
                                    }}
                                  >
                                    <Camera className="w-3.5 h-3.5 mr-1.5" /> Upload Evidence
                                  </Button>
                                )}
                            </div>

                            <div className="p-5 space-y-6">
                        {act.notes && (
                          <div className="bg-background rounded-lg p-3 border border-border/40 text-xs text-muted-foreground flex gap-2.5 shadow-sm">
                            <FileText className="w-4 h-4 text-primary/70 shrink-0 mt-0.5" />
                            <p className="leading-relaxed text-foreground/80">{act.notes}</p>
                          </div>
                        )}

                        {(act.students_expected != null || act.students_attended != null) && (
                          <div className="flex flex-wrap gap-3">
                            {act.students_expected != null && (
                              <div className="flex items-center gap-2.5 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 px-3 py-2 rounded-lg border border-blue-100 dark:border-blue-900/50 flex-1 min-w-[140px] shadow-sm">
                                <div className="p-1.5 bg-blue-100 dark:bg-blue-900/50 rounded-md">
                                  <Users className="w-4 h-4" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] uppercase font-bold opacity-80 leading-none mb-0.5">Students Expected</span>
                                  <span className="text-sm font-bold leading-tight">{act.students_expected}</span>
                                </div>
                              </div>
                            )}
                            {act.students_attended != null && (
                              <div className="flex items-center gap-2.5 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 px-3 py-2 rounded-lg border border-green-100 dark:border-green-900/50 flex-1 min-w-[140px] shadow-sm">
                                <div className="p-1.5 bg-green-100 dark:bg-green-900/50 rounded-md">
                                  <CheckCircle2 className="w-4 h-4" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] uppercase font-bold opacity-80 leading-none mb-0.5">Students Attended</span>
                                  <span className="text-sm font-bold leading-tight">{act.students_attended}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {(act.standard || act.board || act.medium || act.seminar_reference_by || act.seminar_given_by || act.target_name || act.target_number) && (
                          <div className="flex flex-wrap gap-2 text-xs pt-1 mt-1">
                            {act.standard && <Badge variant="outline" className="bg-muted/50 text-muted-foreground"><BookOpen className="w-3 h-3 mr-1.5"/> Std: {act.standard}</Badge>}
                            {act.board && <Badge variant="outline" className="bg-muted/50 text-muted-foreground"><BookOpen className="w-3 h-3 mr-1.5"/> Board: {act.board}</Badge>}
                            {act.medium && <Badge variant="outline" className="bg-muted/50 text-muted-foreground"><BookOpen className="w-3 h-3 mr-1.5"/> Medium: {act.medium}</Badge>}
                            {act.seminar_reference_by && (
                              <div className="flex items-center gap-1.5 bg-background border border-border px-2 py-1 rounded-md text-muted-foreground">
                                <User className="w-3.5 h-3.5" /> Ref By: <span className="font-medium text-foreground">{act.seminar_reference_by}</span>
                              </div>
                            )}
                            {act.seminar_given_by && (
                              <div className="flex items-center gap-1.5 bg-background border border-border px-2 py-1 rounded-md text-muted-foreground">
                                <Mic className="w-3.5 h-3.5" /> Given By: <span className="font-medium text-foreground">{act.seminar_given_by}</span>
                              </div>
                            )}
                            {act.target_name && (
                              <div className="flex items-center gap-1.5 bg-background border border-border px-2 py-1 rounded-md text-muted-foreground">
                                <Target className="w-3.5 h-3.5 text-primary" /> Target: <span className="font-medium text-foreground">{act.target_name}</span>
                              </div>
                            )}
                            {act.target_number && (
                              <div className="flex items-center gap-1.5 bg-background border border-border px-2 py-1 rounded-md text-muted-foreground">
                                <Phone className="w-3.5 h-3.5 text-primary" /> Phone: <span className="font-medium text-foreground">{act.target_number}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {act.allocations && act.allocations.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border/40">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                              <Package className="w-4 h-4" /> Allocations
                            </h5>
                            <div className="flex flex-wrap gap-2">
                              {act.allocations.map((allocation: any) => (
                                <Badge key={allocation.id} variant="secondary" className="bg-muted text-muted-foreground text-xs py-1.5 px-3 flex items-center gap-2 shadow-sm border border-border/50">
                                   <span className="font-medium text-foreground text-sm">{allocation.item_name}</span>
                                   <span className="font-bold text-foreground bg-background px-2 py-0.5 rounded-md border border-border/60 shadow-sm">{allocation.quantity}</span>
                                   {allocation.status && (
                                      <span className={`text-[10px] uppercase font-bold tracking-wider ml-1 ${allocation.status === 'issued' ? 'text-green-600 dark:text-green-500' : 'text-primary'}`}>
                                        {allocation.status_display || allocation.status}
                                      </span>
                                   )}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Verification Photos Timeline */}
                        <div className="pt-2">
                          <div className="flex items-center gap-2 mb-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <Camera className="w-4 h-4 text-primary/70" /> Geo-Tagged Evidence
                            </h4>
                            <Badge variant="secondary" className="text-[10px] h-5 px-1.5 font-bold rounded-md bg-muted text-muted-foreground">
                              {act.event_photo_slots
                                ? (() => {
                                    const slotTotal = act.event_photo_slots.reduce((acc, group) => acc + group.slots.length, 0);
                                    const slotFilled = mappedSlotPhotos.size;
                                    const extraCount = act.photos.filter((p) => !usedPhotoIds.has(p.id)).length;
                                    return `${slotFilled + extraCount}/${slotTotal + extraCount}`;
                                  })()
                                : act.photos.length}
                            </Badge>
                          </div>

                  {act.event_photo_slots ? (
                    <div className="space-y-4">
                      {act.event_photo_slots.map((group, groupIdx) => {
                        const timingForDate = act.timings?.find((t: any) => t.date === group.date);
                        return (
                        <div key={groupIdx} className="space-y-2">
                          <h5 className="text-xs font-semibold text-foreground/80 flex items-center gap-1.5 border-b border-border/50 pb-1">
                            <Calendar className="w-3.5 h-3.5" /> 
                            <span>
                              {group.date ? new Date(group.date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : group.date}
                              {timingForDate && (timingForDate.start_time || timingForDate.end_time) && (
                                <span className="font-normal text-muted-foreground ml-1">
                                  : {timingForDate.start_time ? timingForDate.start_time.substring(0, 5) : "--:--"}
                                  {timingForDate.end_time ? ` to ${timingForDate.end_time.substring(0, 5)}` : ""}
                                </span>
                              )}
                            </span>
                          </h5>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {group.slots.map((slot) => {
                              const slotKey = `${group.date}-${slot.slot}`;
                              const p = mappedSlotPhotos.get(slotKey);
                              return p ? (
                                <div
                                  key={slotKey}
                                  className="group relative rounded-lg border border-border/80 bg-background overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                                  onClick={() => p.id && setPreviewPhoto(p as any)}
                                >
                                  <div className="aspect-video w-full bg-muted/40 relative flex items-center justify-center overflow-hidden">
                                    <img
                                      src={p.photo}
                                      alt={getPhotoDisplayLabel(p, activityCategory)}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      onError={(e) => {
                                        (e.target as any).src = "https://placehold.co/400x300?text=Photo+Unavailable";
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <Eye className="w-5 h-5" />
                                    </div>
                                  </div>
                                  <div className="p-2 space-y-1">
                                    <div className="text-[11px] font-semibold truncate text-foreground flex items-center justify-between">
                                      <span className="truncate">{getPhotoDisplayLabel(p, activityCategory)}</span>
                                      <Badge variant="outline" className="text-[9px] h-3.5 px-1 py-0 bg-primary/5 ml-1 leading-none shrink-0 border-primary/20 text-primary">S{slot.slot}</Badge>
                                    </div>
                                    {slot.timing && (
                                      <div className="text-[9px] text-muted-foreground flex items-center gap-1">
                                        <Clock className="w-2.5 h-2.5 shrink-0" /> {slot.timing}
                                      </div>
                                    )}
                                    {(p as any).odometer_kms && (
                                      <div className="text-[10px] text-primary font-bold flex items-center gap-1">
                                        <Gauge className="w-3 h-3" /> {(p as any).odometer_kms} km
                                      </div>
                                    )}
                                    {p.latitude && p.longitude ? (
                                      <a
                                        href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 truncate group/loc w-fit max-w-full"
                                        onClick={(e) => e.stopPropagation()}
                                        title="Open location in Google Maps"
                                      >
                                        <MapPin className="w-2.5 h-2.5 text-red-500 shrink-0 group-hover/loc:scale-110 transition-transform" />
                                        <span className="underline underline-offset-2 truncate">
                                          {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)}
                                        </span>
                                        <ExternalLink className="w-2 h-2 opacity-0 group-hover/loc:opacity-100 transition-opacity shrink-0" />
                                      </a>
                                    ) : (
                                      <div className="text-[10px] text-muted-foreground flex items-center gap-1 truncate">
                                        <MapPin className="w-2.5 h-2.5 text-muted-foreground shrink-0" />
                                        <span>No GPS</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div
                                  key={slotKey}
                                  className="group relative rounded-lg border border-dashed border-border bg-muted/20 flex flex-col items-center justify-center gap-2 p-4"
                                >
                                  <div className="w-8 h-8 rounded-full bg-muted/50 flex items-center justify-center">
                                    <Camera className="w-4 h-4 text-muted-foreground/50" />
                                  </div>
                                  <div className="text-center w-full">
                                    <div className="text-[10px] font-semibold text-muted-foreground truncate">
                                      {getPhotoLabel(slot.type, activityCategory)}
                                    </div>
                                    <div className="text-[9px] text-muted-foreground/70 mb-1">Missing (Slot {slot.slot})</div>
                                    {slot.timing && (
                                      <div className="text-[9px] text-muted-foreground/70 flex items-center justify-center gap-1">
                                        <Clock className="w-2.5 h-2.5 shrink-0" /> <span className="truncate">{slot.timing}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        );
                      })}

                      {/* Render any photos from act.photos that are NOT covered by event_photo_slots */}
                      {(() => {
                        const extraPhotos = act.photos.filter(p => !usedPhotoIds.has(p.id));
                        if (extraPhotos.length === 0) return null;
                        return (
                          <div className="mt-4 pt-3 border-t border-border/40">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                              <ImageIcon className="w-3.5 h-3.5" /> Additional Photos ({extraPhotos.length})
                            </h5>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                              {extraPhotos.map((p) => {
                                const extraDisplayLabel = getPhotoDisplayLabel(p, activityCategory);
                                return (
                                <div
                                  key={p.id}
                                  className="group relative rounded-lg border border-border/80 bg-background overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                                  onClick={() => setPreviewPhoto(p)}
                                >
                                  <div className="aspect-video w-full bg-muted/40 relative flex items-center justify-center overflow-hidden">
                                    <img
                                      src={p.photo}
                                      alt={extraDisplayLabel}
                                      loading="lazy"
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      onError={(e) => {
                                        (e.target as any).src = "https://placehold.co/400x300?text=Photo+Unavailable";
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <Eye className="w-5 h-5" />
                                    </div>
                                  </div>
                                  <div className="p-2 space-y-1">
                                    <div className="text-[11px] font-semibold truncate text-foreground">
                                      {extraDisplayLabel}
                                    </div>
                                    {p.odometer_kms && (
                                      <div className="text-[10px] text-primary font-bold flex items-center gap-1">
                                        <Gauge className="w-3 h-3" /> {p.odometer_kms} km
                                      </div>
                                    )}
                                    {p.latitude && p.longitude ? (
                                      <a
                                        href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 truncate group/loc w-fit max-w-full"
                                        onClick={(e) => e.stopPropagation()}
                                        title="Open location in Google Maps"
                                      >
                                        <MapPin className="w-2.5 h-2.5 text-red-500 shrink-0 group-hover/loc:scale-110 transition-transform" />
                                        <span className="underline underline-offset-2 truncate">
                                          {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)}
                                        </span>
                                        <ExternalLink className="w-2 h-2 opacity-0 group-hover/loc:opacity-100 transition-opacity shrink-0" />
                                      </a>
                                    ) : (
                                      <div className="text-[10px] text-muted-foreground flex items-center gap-1 truncate">
                                        <MapPin className="w-2.5 h-2.5 text-muted-foreground shrink-0" />
                                        <span>No GPS</span>
                                      </div>
                                    )}
                                    <div className="text-[9px] text-muted-foreground">
                                      {new Date(p.captured_at || p.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : act.photos.length === 0 ? (
                    <div className="text-xs text-muted-foreground italic bg-muted/30 border border-dashed border-border/60 rounded-lg p-4 text-center">
                      No verification photos uploaded yet for this activity.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {act.photos.map((p) => {
                        const fallbackDisplayLabel = getPhotoDisplayLabel(p, activityCategory);
                        return (
                        <div
                          key={p.id}
                          className="group relative rounded-lg border border-border/80 bg-background overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                          onClick={() => setPreviewPhoto(p)}
                        >
                          <div className="aspect-video w-full bg-muted/40 relative flex items-center justify-center overflow-hidden">
                            <img
                              src={p.photo}
                              alt={fallbackDisplayLabel}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              onError={(e) => {
                                (e.target as any).src = "https://placehold.co/400x300?text=Photo+Unavailable";
                              }}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <Eye className="w-5 h-5" />
                            </div>
                          </div>
                          <div className="p-2 space-y-1">
                            <div className="text-[11px] font-semibold truncate text-foreground">
                              {fallbackDisplayLabel}
                            </div>
                            {p.odometer_kms && (
                              <div className="text-[10px] text-primary font-bold flex items-center gap-1">
                                <Gauge className="w-3 h-3" /> {p.odometer_kms} km
                              </div>
                            )}
                            {p.latitude && p.longitude ? (
                              <a
                                href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 truncate group/loc w-fit max-w-full"
                                onClick={(e) => e.stopPropagation()}
                                title="Open location in Google Maps"
                              >
                                <MapPin className="w-2.5 h-2.5 text-red-500 shrink-0 group-hover/loc:scale-110 transition-transform" />
                                <span className="underline underline-offset-2 truncate">
                                  {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)}
                                </span>
                                <ExternalLink className="w-2 h-2 opacity-0 group-hover/loc:opacity-100 transition-opacity shrink-0" />
                              </a>
                            ) : (
                              <div className="text-[10px] text-muted-foreground flex items-center gap-1 truncate">
                                <MapPin className="w-2.5 h-2.5 text-muted-foreground shrink-0" />
                                <span>No GPS</span>
                              </div>
                            )}
                            <div className="text-[9px] text-muted-foreground">
                              {new Date(p.captured_at || p.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    </div>
                  )}
                </div>

                {/* Odometer Reading Status & Actions */}
                {(() => {
                  const actOdoReading = odometerReadings.find((r: any) => (r.activity?.id || r.activity) === act.id) || (act as any).odometer_reading || (act as any).odometer_claim;
                  
                  const startOdo = act.photos.find((p) => p.photo_type === "start_odometer");
                  const endOdo = act.photos.find((p) => p.photo_type === "end_odometer");
                  
                  if (!actOdoReading && !startOdo && !endOdo) return null;

                  const readingId = actOdoReading?.id || act.id;
                  const totalKms = actOdoReading?.total_kms || (startOdo && endOdo ? (Number(endOdo.odometer_kms) - Number(startOdo.odometer_kms)).toFixed(1) : "0.00");
                  const status = actOdoReading?.status || "pending";
                  const canApprove = canApproveOdoAccess && status === "pending";

                  return (
                    <div className="bg-muted/30 p-3 rounded-lg border border-border mt-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <h4 className="text-sm font-semibold flex items-center gap-1.5">
                            <Gauge className="w-4 h-4 text-primary" /> Odometer Claim
                          </h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            {totalKms} km reported ({actOdoReading?.start_kms || startOdo?.odometer_kms || "0"} - {actOdoReading?.end_kms || endOdo?.odometer_kms || "0"})
                          </p>
                          <div className="flex items-center gap-4 mt-3">
                            {(actOdoReading?.start_odometer_photo || startOdo?.photo) && (
                              <div 
                                className="relative group cursor-pointer shrink-0" 
                                onClick={() => setPreviewPhoto((startOdo || { id: "start", photo: actOdoReading?.start_odometer_photo, photo_type_display: "Start Odometer", photo_type: "start_odometer", created_at: actOdoReading?.created_at }) as any)}
                              >
                                <img src={actOdoReading?.start_odometer_photo || startOdo?.photo} alt="Start Odometer" className="w-14 h-14 rounded-lg object-cover border border-border/60 shadow-sm group-hover:scale-105 transition-transform" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-lg transition-opacity"><Eye className="w-4 h-4 text-white"/></div>
                                <Badge className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-bold px-1.5 py-0 h-4 min-h-0 bg-muted text-muted-foreground border-border shadow-sm">START</Badge>
                              </div>
                            )}
                            {(actOdoReading?.end_odometer_photo || endOdo?.photo) && (
                              <div 
                                className="relative group cursor-pointer shrink-0" 
                                onClick={() => setPreviewPhoto((endOdo || { id: "end", photo: actOdoReading?.end_odometer_photo, photo_type_display: "End Odometer", photo_type: "end_odometer", created_at: actOdoReading?.created_at }) as any)}
                              >
                                <img src={actOdoReading?.end_odometer_photo || endOdo?.photo} alt="End Odometer" className="w-14 h-14 rounded-lg object-cover border border-border/60 shadow-sm group-hover:scale-105 transition-transform" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-lg transition-opacity"><Eye className="w-4 h-4 text-white"/></div>
                                <Badge className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-bold px-1.5 py-0 h-4 min-h-0 bg-muted text-muted-foreground border-border shadow-sm">END</Badge>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge
                            variant="outline"
                            className={
                              status === "approved"
                                ? "bg-green-50 text-green-700 border-green-200"
                                : status === "rejected"
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : "bg-yellow-50 text-yellow-700 border-yellow-200"
                            }
                          >
                            {status.toUpperCase()}
                          </Badge>
                          
                          {canApprove && (
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" className="h-8 text-green-600 hover:text-green-700 hover:bg-green-50" onClick={() => {
                                setApproveOdoReading({ id: readingId, total_kms: totalKms } as any);
                                if (actOdoReading?.vehicle_type === '4W') {
                                  setExpensePerKm("12.00");
                                } else if (actOdoReading?.vehicle_type === '2W') {
                                  setExpensePerKm("5.00");
                                } else {
                                  setExpensePerKm("6.50");
                                }
                              }}>
                                <Check className="w-3.5 h-3.5 mr-1" /> Approve
                              </Button>
                              <Button size="sm" variant="outline" className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setRejectOdoReading({ id: readingId } as any)}>
                                <X className="w-3.5 h-3.5 mr-1" /> Reject
                              </Button>
                            </div>
                          )}
                          
                          {status === "approved" && actOdoReading && (
                            <div className="flex flex-col items-end gap-1.5 text-right mt-2 sm:mt-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-muted-foreground font-medium bg-background px-2 py-0.5 rounded-full border border-border">
                                  ({actOdoReading.vehicle_type || '2W'}) ₹{actOdoReading.expense_per_km}/km
                                </span>
                                <span className="font-bold text-primary text-sm">
                                  ₹{actOdoReading.total_expense}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                {actOdoReading.is_paid ? (
                                  <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-100 border-none text-[9px] h-4 px-1.5">
                                    <CheckCircle2 className="w-2.5 h-2.5 mr-0.5" /> PAID
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none text-[9px] h-4 px-1.5">
                                    <Clock className="w-2.5 h-2.5 mr-0.5" /> UNPAID
                                  </Badge>
                                )}
                                <span className="text-[10px] text-muted-foreground">
                                  Approved by {actOdoReading.approved_by_name || 'Admin'}
                                </span>
                              </div>
                            </div>
                          )}
                          {status === "rejected" && actOdoReading && (
                            <div className="text-xs text-right max-w-[200px]">
                              <div className="font-medium text-destructive truncate" title={actOdoReading.rejection_reason || "No reason"}>{actOdoReading.rejection_reason}</div>
                              <div className="text-muted-foreground text-[10px]">by {actOdoReading.rejected_by_name}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground italic bg-muted/20 rounded-lg p-4 text-center mt-6 border border-dashed border-border/60">
                    No field activities recorded for this plan yet.
                  </div>
                )}
              </motion.div>
            ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Initialize Daily Activity Dialog ─── */}
      <Dialog
        open={createOpen}
        onOpenChange={(o) => {
          setCreateOpen(o);
          if (!o) setCreateErrors({});
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Start Daily Field Activity</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs mb-1 block">Activity Date *</Label>
              <Input
                type="date"
                value={planDate}
                onChange={(e) => {
                  setPlanDate(e.target.value);
                  if (createErrors.planDate) setCreateErrors({});
                }}
                className={errorInputClass(Boolean(createErrors.planDate), "h-9 text-sm")}
              />
              <FieldError message={createErrors.planDate} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Day's Target / Remarks</Label>
              <Textarea
                value={planDescription}
                maxLength={500}
                onChange={(e) => setPlanDescription(e.target.value)}
                rows={3}
                placeholder="e.g. Visiting St. Xavier's and Ryan International for CS course seminar."
                className="text-sm resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={createLoading}>
              Cancel
            </Button>
            <Button onClick={handleCreatePlan} disabled={createLoading} className="bg-primary text-primary-foreground">
              {createLoading ? "Saving…" : "Initialize Activity"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Upload Photo Evidence Dialog ─── */}
      <Dialog
        open={photoOpen}
        onOpenChange={(o) => {
          setPhotoOpen(o);
          if (!o) setPhotoErrors({});
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Field Photo Evidence</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs mb-1 block">Photo Type *</Label>
              <Select
                value={photoType}
                onValueChange={(v: SalesPhotoType) => {
                  setPhotoType(v);
                  setPhotoErrors((prev) => ({ ...prev, odometerKms: undefined }));
                }}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(() => {
                    const selectedCategory = getActivityCategory(selectedActivity, selectedPlan, plans);
                    let typesToShow = PHOTO_TYPES;
                    if (selectedActivity && selectedActivity.event_photo_slots) {
                      const availableTypes = new Set<string>();
                      selectedActivity.event_photo_slots.forEach(group => {
                        group.slots.forEach(slot => {
                          if (!slot.is_filled) availableTypes.add(slot.type);
                        });
                      });
                      
                      if (!selectedActivity.photos.some(p => p.photo_type === "start_odometer")) availableTypes.add("start_odometer");
                      if (!selectedActivity.photos.some(p => p.photo_type === "end_odometer")) availableTypes.add("end_odometer");

                      const filteredTypes = PHOTO_TYPES.filter(pt => availableTypes.has(pt.value));
                      if (filteredTypes.length > 0) {
                        typesToShow = filteredTypes;
                      }
                    } else if (selectedCategory === "meeting") {
                      typesToShow = PHOTO_TYPES.filter(pt => 
                        ["start_odometer", "event_start_selfie", "event_end_selfie", "end_odometer"].includes(pt.value)
                      );
                    } else if (selectedCategory === "seminar") {
                      typesToShow = PHOTO_TYPES.filter(pt => 
                        ["start_odometer", "event_start_selfie", "exhibition", "event_end_selfie", "end_odometer"].includes(pt.value)
                      );
                    }
                    
                    return typesToShow.map((pt) => (
                      <SelectItem key={pt.value} value={pt.value}>
                        {getPhotoLabel(pt.value, selectedCategory)}
                      </SelectItem>
                    ));
                  })()}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs mb-1 block">Select Image (JPEG/PNG) *</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  if (f) {
                    if (!f.type.startsWith("image/") && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) {
                      const msg = "Please select a valid image file (JPG, PNG, WEBP).";
                      setPhotoErrors((prev) => ({ ...prev, photoFile: msg }));
                      toast.error(msg);
                      e.target.value = "";
                      setPhotoFile(null);
                      return;
                    }
                    if (f.size > 10 * 1024 * 1024) {
                      const msg = "Image size must not exceed 10MB.";
                      setPhotoErrors((prev) => ({ ...prev, photoFile: msg }));
                      toast.error(msg);
                      e.target.value = "";
                      setPhotoFile(null);
                      return;
                    }
                  }
                  setPhotoFile(f);
                  if (photoErrors.photoFile) setPhotoErrors((prev) => ({ ...prev, photoFile: undefined }));
                }}
                className={errorInputClass(
                  Boolean(photoErrors.photoFile),
                  "text-sm file:mr-3 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-primary/10 file:text-primary"
                )}
              />
              <FieldError message={photoErrors.photoFile} />
            </div>

            {/* Conditional Odometer Field */}
            {(photoType === "start_odometer" || photoType === "end_odometer") && (
              <div>
                <Label className="text-xs mb-1 block font-semibold text-primary">
                  Odometer Reading (KMs) *
                </Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  maxLength={10}
                  placeholder="e.g. 14250.50"
                  value={odometerKms}
                  onChange={(e) => {
                    setOdometerKms(sanitizeDecimal(e.target.value, 2));
                    if (photoErrors.odometerKms) setPhotoErrors((prev) => ({ ...prev, odometerKms: undefined }));
                  }}
                  className={errorInputClass(Boolean(photoErrors.odometerKms), "h-9 text-sm")}
                />
                <FieldError message={photoErrors.odometerKms} />
              </div>
            )}

            {/* GPS Coordinates */}
            <div className="bg-muted/30 p-3 rounded-lg space-y-2 border border-border">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-red-500" /> GPS Geolocation
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={fetchCurrentLocation}
                  disabled={gettingLocation}
                >
                  <Navigation className="w-3 h-3" />
                  {gettingLocation ? "Locating…" : "Detect Location"}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px] text-muted-foreground block">Latitude</Label>
                  <Input
                    value={latitude}
                    maxLength={15}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9.-]/g, "");
                      setLatitude(val);
                      if (photoErrors.latitude) setPhotoErrors((prev) => ({ ...prev, latitude: undefined }));
                    }}
                    placeholder="19.113650"
                    className={errorInputClass(Boolean(photoErrors.latitude), "h-8 text-xs font-mono")}
                  />
                  <FieldError message={photoErrors.latitude} />
                </div>
                <div>
                  <Label className="text-[11px] text-muted-foreground block">Longitude</Label>
                  <Input
                    value={longitude}
                    maxLength={15}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9.-]/g, "");
                      setLongitude(val);
                      if (photoErrors.longitude) setPhotoErrors((prev) => ({ ...prev, longitude: undefined }));
                    }}
                    placeholder="72.869740"
                    className={errorInputClass(Boolean(photoErrors.longitude), "h-8 text-xs font-mono")}
                  />
                  <FieldError message={photoErrors.longitude} />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPhotoOpen(false)} disabled={photoLoading}>
              Cancel
            </Button>
            <Button onClick={handleUploadPhoto} disabled={photoLoading} className="bg-primary text-primary-foreground">
              {photoLoading ? "Uploading…" : "Upload Evidence"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Preview Photo Modal ─── */}
      <Dialog open={!!previewPhoto} onOpenChange={(o) => !o && setPreviewPhoto(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {previewPhoto ? getPhotoDisplayLabel(previewPhoto, previewPhotoCategory) : ""}
            </DialogTitle>
          </DialogHeader>
          {previewPhoto && (
            <div className="space-y-3">
              <div className="max-h-[50vh] overflow-hidden rounded-lg bg-black/90 flex items-center justify-center">
                <img
                  src={previewPhoto.photo}
                  alt={previewPhoto.photo_type}
                  className="max-h-[50vh] max-w-full object-contain"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-muted/40 p-3 rounded-lg text-xs">
                <div>
                  <span className="text-muted-foreground block">Odometer</span>
                  <span className="font-semibold">{previewPhoto.odometer_kms ? `${previewPhoto.odometer_kms} km` : "N/A"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Latitude</span>
                  <span className="font-mono">{previewPhoto.latitude || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Longitude</span>
                  <span className="font-mono">{previewPhoto.longitude || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Google Maps</span>
                  {previewPhoto.latitude && previewPhoto.longitude ? (
                    <a
                      href={`https://www.google.com/maps?q=${previewPhoto.latitude},${previewPhoto.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                      title="Open in Google Maps"
                    >
                      <MapPin className="w-3 h-3 text-red-500" />
                      View Map
                      <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </div>
                <div>
                  <span className="text-muted-foreground block">Captured At</span>
                  <span>{new Date(previewPhoto.captured_at || previewPhoto.created_at).toLocaleString()}</span>
                </div>
              </div>

              {/* Odometer Approval Actions inside Modal */}
              {(() => {
                if (previewPhoto.photo_type !== "start_odometer" && previewPhoto.photo_type !== "end_odometer") return null;

                const allActivities = plans.flatMap(p => p.activities || []);
                const actOdoReading = odometerReadings.find((r: any) => (r.activity?.id || r.activity) === previewPhoto.activity) ||
                  (allActivities.find(a => a.id === previewPhoto.activity) as any)?.odometer_reading ||
                  (allActivities.find(a => a.id === previewPhoto.activity) as any)?.odometer_claim;

                const act = allActivities.find(a => a.id === previewPhoto.activity);
                const startOdo = act?.photos.find((p) => p.photo_type === "start_odometer");
                const endOdo = act?.photos.find((p) => p.photo_type === "end_odometer");

                const readingId = actOdoReading?.id || previewPhoto.activity;
                const totalKms = actOdoReading?.total_kms || (startOdo && endOdo ? (Number(endOdo.odometer_kms) - Number(startOdo.odometer_kms)).toFixed(1) : "0.00");
                const status = actOdoReading?.status || "pending";
                const canApprove = canApproveOdoAccess && status === "pending";

                return (
                  <div className="bg-card border border-border p-3 rounded-lg mt-2 flex items-center justify-between shadow-sm">
                    <div>
                      <h4 className="text-xs font-semibold flex items-center gap-1">
                        <Gauge className="w-3.5 h-3.5 text-primary" /> Odometer Claim
                      </h4>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {totalKms} km ({status.toUpperCase()})
                      </p>
                    </div>
                    
                    {canApprove && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="h-7 text-xs text-green-600 hover:text-green-700 hover:bg-green-50" onClick={() => {
                          setApproveOdoReading({ id: readingId, total_kms: totalKms } as any);
                          if (actOdoReading?.vehicle_type === '4W') {
                            setExpensePerKm("12.00");
                          } else if (actOdoReading?.vehicle_type === '2W') {
                            setExpensePerKm("5.00");
                          } else {
                            setExpensePerKm("6.50");
                          }
                        }}>
                          <Check className="w-3 h-3 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setRejectOdoReading({ id: readingId } as any)}>
                          <X className="w-3 h-3 mr-1" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Approve Odometer Reading Dialog ─── */}
      <Dialog
        open={!!approveOdoReading}
        onOpenChange={(o) => {
          if (!o) {
            setApproveOdoReading(null);
            setApproveErrors({});
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Odometer Reading</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              You are approving the odometer claim for <strong>{approveOdoReading?.total_kms} km</strong>.
            </p>
            <div>
              <Label className="text-xs mb-1 block">Expense per KM (₹) *</Label>
              <Input
                type="text"
                inputMode="decimal"
                maxLength={8}
                value={expensePerKm}
                onChange={(e) => {
                  setExpensePerKm(sanitizeDecimal(e.target.value, 2));
                  if (approveErrors.expensePerKm) setApproveErrors({});
                }}
                className={errorInputClass(Boolean(approveErrors.expensePerKm), "h-9 text-sm")}
              />
              <FieldError message={approveErrors.expensePerKm} />
            </div>
            {approveOdoReading && expensePerKm && (
              <div className="bg-primary/10 p-3 rounded-lg border border-primary/20 text-sm font-medium text-primary flex justify-between">
                <span>Total Calculated Expense:</span>
                <span>₹{(parseFloat(approveOdoReading.total_kms) * parseFloat(expensePerKm || "0")).toFixed(2)}</span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOdoReading(null)}>
              Cancel
            </Button>
            <Button onClick={handleApproveOdo} className="bg-green-600 hover:bg-green-700 text-white">
              Confirm & Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Reject Odometer Reading Dialog ─── */}
      <Dialog
        open={!!rejectOdoReading}
        onOpenChange={(o) => {
          if (!o) {
            setRejectOdoReading(null);
            setRejectErrors({});
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Odometer Reading</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs mb-1 block">Rejection Reason *</Label>
              <Textarea
                value={rejectionReason}
                maxLength={500}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  if (rejectErrors.rejectionReason) setRejectErrors({});
                }}
                rows={3}
                placeholder="Please provide a reason for rejecting this claim..."
                className={errorInputClass(Boolean(rejectErrors.rejectionReason), "text-sm resize-none")}
              />
              <FieldError message={rejectErrors.rejectionReason} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOdoReading(null)}>
              Cancel
            </Button>
            <Button onClick={handleRejectOdo} variant="destructive">
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Bulk Monthly Settlement Dialog ─── */}
      <Dialog
        open={bulkSettlementOpen}
        onOpenChange={(o) => {
          setBulkSettlementOpen(o);
          if (!o) setBulkErrors({});
        }}
      >
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bulk Monthly Settlement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs mb-1 block">Month *</Label>
                <Select value={String(bulkMonth)} onValueChange={(v) => setBulkMonth(Number(v))}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }).map((_, i) => (
                      <SelectItem key={i + 1} value={String(i + 1)}>
                        {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs mb-1 block">Year *</Label>
                <Select value={String(bulkYear)} onValueChange={(v) => setBulkYear(Number(v))}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[0, 1, 2].map((offset) => {
                      const yr = new Date().getFullYear() - offset;
                      return (
                        <SelectItem key={yr} value={String(yr)}>
                          {yr}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label className="text-xs mb-1 block">User *</Label>
              <Select
                value={bulkUserId}
                onValueChange={(v) => {
                  setBulkUserId(v);
                  if (bulkErrors.bulkUserId) setBulkErrors((prev) => ({ ...prev, bulkUserId: undefined }));
                }}
              >
                <SelectTrigger className={errorInputClass(Boolean(bulkErrors.bulkUserId), "h-9 text-sm")}>
                  <SelectValue placeholder="Select Team Member" />
                </SelectTrigger>
                <SelectContent>
                  {teamUsers.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.first_name ? `${u.first_name} ${u.last_name}` : (u.name || u.username || u.email || u.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={bulkErrors.bulkUserId} />
            </div>

            {bulkOdoSummary && (
              <div className="bg-primary/5 p-3 rounded-lg border border-primary/20 space-y-3 mt-4">
                <h4 className="text-xs font-semibold text-primary">Pending & Unpaid Travel Summary</h4>
                
                {/* Pending */}
                {(bulkOdoSummary.pendingCount2W > 0 || bulkOdoSummary.pendingCount4W > 0) && (
                  <div className="space-y-1">
                    <h5 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-1">Pending Approval</h5>
                    {bulkOdoSummary.pendingCount2W > 0 && (
                      <div className="flex justify-between text-sm items-center">
                        <span>2W Travel ({bulkOdoSummary.pendingCount2W} records):</span>
                        <div className="text-right whitespace-nowrap">
                          <span className="font-medium">{bulkOdoSummary.pending2W.toFixed(2)} km</span>
                          <span className="text-xs text-muted-foreground ml-1">(~ ₹{(bulkOdoSummary.pending2W * parseFloat(bulkExpensePerKm2W || "0")).toFixed(2)})</span>
                        </div>
                      </div>
                    )}
                    {bulkOdoSummary.pendingCount4W > 0 && (
                      <div className="flex justify-between text-sm items-center">
                        <span>4W Travel ({bulkOdoSummary.pendingCount4W} records):</span>
                        <div className="text-right whitespace-nowrap">
                          <span className="font-medium">{bulkOdoSummary.pending4W.toFixed(2)} km</span>
                          <span className="text-xs text-muted-foreground ml-1">(~ ₹{(bulkOdoSummary.pending4W * parseFloat(bulkExpensePerKm4W || "0")).toFixed(2)})</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Approved */}
                {(bulkOdoSummary.approvedCount2W > 0 || bulkOdoSummary.approvedCount4W > 0) && (
                  <div className="space-y-1">
                    <h5 className="text-[10px] uppercase font-bold text-green-600/80 tracking-wider mb-1">Approved (Unpaid)</h5>
                    {bulkOdoSummary.approvedCount2W > 0 && (
                      <div className="flex justify-between text-sm items-center">
                        <span>2W Travel ({bulkOdoSummary.approvedCount2W} records):</span>
                        <div className="text-right whitespace-nowrap">
                          <span className="font-medium">{bulkOdoSummary.approved2W.toFixed(2)} km</span>
                          <span className="text-xs text-muted-foreground ml-1">(~ ₹{(bulkOdoSummary.approved2W * parseFloat(bulkExpensePerKm2W || "0")).toFixed(2)})</span>
                        </div>
                      </div>
                    )}
                    {bulkOdoSummary.approvedCount4W > 0 && (
                      <div className="flex justify-between text-sm items-center">
                        <span>4W Travel ({bulkOdoSummary.approvedCount4W} records):</span>
                        <div className="text-right whitespace-nowrap">
                          <span className="font-medium">{bulkOdoSummary.approved4W.toFixed(2)} km</span>
                          <span className="text-xs text-muted-foreground ml-1">(~ ₹{(bulkOdoSummary.approved4W * parseFloat(bulkExpensePerKm4W || "0")).toFixed(2)})</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-between text-sm pt-2 mt-2 border-t border-primary/10 items-center">
                  <span className="font-semibold text-primary">Estimated Settlement:</span>
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-primary">₹</span>
                      <Input 
                        type="text"
                        inputMode="decimal"
                        maxLength={12}
                        className={errorInputClass(
                          Boolean(bulkErrors.customSettlementAmount),
                          "h-7 w-28 text-right font-bold text-primary bg-primary/10 border-primary/20 px-2"
                        )}
                        value={customSettlementAmount !== "" ? customSettlementAmount : (((bulkOdoSummary.pending2W + bulkOdoSummary.approved2W) * parseFloat(bulkExpensePerKm2W || "0")) + ((bulkOdoSummary.pending4W + bulkOdoSummary.approved4W) * parseFloat(bulkExpensePerKm4W || "0"))).toFixed(2)}
                        onChange={(e) => {
                          setCustomSettlementAmount(sanitizeDecimal(e.target.value, 2));
                          if (bulkErrors.customSettlementAmount) {
                            setBulkErrors((prev) => ({ ...prev, customSettlementAmount: undefined }));
                          }
                        }}
                      />
                    </div>
                    <FieldError message={bulkErrors.customSettlementAmount} />
                  </div>
                </div>
              </div>
            )}

            <div className="p-3 bg-muted/40 rounded-lg border border-border space-y-3 mt-4">
              <h4 className="text-sm font-semibold text-foreground mb-2">Approve All Pending</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs mb-1 block">2W Expense/KM (₹) *</Label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    maxLength={8}
                    value={bulkExpensePerKm2W}
                    onChange={(e) => {
                      setBulkExpensePerKm2W(sanitizeDecimal(e.target.value, 2));
                      if (bulkErrors.bulkExpensePerKm2W) {
                        setBulkErrors((prev) => ({ ...prev, bulkExpensePerKm2W: undefined }));
                      }
                    }}
                    className={errorInputClass(Boolean(bulkErrors.bulkExpensePerKm2W), "h-9 text-sm bg-background")}
                  />
                  <FieldError message={bulkErrors.bulkExpensePerKm2W} />
                </div>
                <div>
                  <Label className="text-xs mb-1 block">4W Expense/KM (₹) *</Label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    maxLength={8}
                    value={bulkExpensePerKm4W}
                    onChange={(e) => {
                      setBulkExpensePerKm4W(sanitizeDecimal(e.target.value, 2));
                      if (bulkErrors.bulkExpensePerKm4W) {
                        setBulkErrors((prev) => ({ ...prev, bulkExpensePerKm4W: undefined }));
                      }
                    }}
                    className={errorInputClass(Boolean(bulkErrors.bulkExpensePerKm4W), "h-9 text-sm bg-background")}
                  />
                  <FieldError message={bulkErrors.bulkExpensePerKm4W} />
                </div>
              </div>
              <Button onClick={handleBulkApprove} disabled={bulkLoading} className="w-full bg-green-600 hover:bg-green-700 text-white h-9 mt-1">
                {bulkLoading ? "Processing..." : "Approve Pending Records"}
              </Button>
            </div>

            <div className="p-3 bg-red-50/50 dark:bg-red-950/10 rounded-lg border border-red-200/50 space-y-3 mt-4">
              <h4 className="text-sm font-semibold text-red-700 dark:text-red-400 mb-2">Reject All Pending</h4>
              <div>
                <Label className="text-xs mb-1 block text-red-900/70 dark:text-red-200">Rejection Reason *</Label>
                <Textarea
                  value={bulkRejectionReason}
                  maxLength={500}
                  onChange={(e) => {
                    setBulkRejectionReason(e.target.value);
                    if (bulkErrors.bulkRejectionReason) {
                      setBulkErrors((prev) => ({ ...prev, bulkRejectionReason: undefined }));
                    }
                  }}
                  rows={2}
                  placeholder="Reason for rejecting all..."
                  className={errorInputClass(Boolean(bulkErrors.bulkRejectionReason), "text-sm resize-none bg-background border-red-200")}
                />
                <FieldError message={bulkErrors.bulkRejectionReason} />
              </div>
              <Button onClick={handleBulkReject} disabled={bulkLoading} variant="destructive" className="w-full h-9">
                {bulkLoading ? "Processing..." : "Reject Pending Records"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
