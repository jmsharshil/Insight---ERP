import { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  Wallet,
  Clock,
  AlertCircle,
  RotateCcw,
  Upload,
  CheckCircle2,
  XCircle,
  Send,
  Bell,
  Plus,
  Pencil,
  Trash2,
  MoreVertical,
  Eye,
  FileText,
  ShieldCheck,
  CreditCard,
  Building2,
  Banknote,
  Link2,
  ExternalLink,
  Copy,
  Check,
  Loader2,
} from "lucide-react";

import ReportsTab from "./tabs/ReportsTab";
import StructuresTab from "./tabs/StructuresTab";
import StudentFeesTab from "./tabs/StudentFeesTab";
import InstallmentsTab from "./tabs/InstallmentsTab";
import PaymentsTab from "./tabs/PaymentsTab";
import BankAccountsTab from "./tabs/BankAccountsTab";
import RefundsTab from "./tabs/RefundsTab";
import {
  RecordPaymentDialog,
  VerifyPaymentDialog,
  RejectDialog,
  RefundDialog,
  CashEntryDialog,
  FeeStructureDialog,
  ViewFeeStructureDialog,
  AssignStudentFeeDialog,
  ViewStudentFeeOverviewDialog,
  ViewInstallmentPlanDialog,
  RejectInstallmentDialog,
  BankAccountDialog,
  CreateRefundDialog,
  CreateInstallmentDialog,
  StudentPayRemainingFeeDialog,
} from "./dialogs";

import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/common/StatCard";
import DataTable, { type DataTableColumn } from "@/components/common/DataTable";
import { StudentDetailSkeleton, FeeTableSkeleton } from "@/components/common/Skeletons";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  type FieldErrors,
  sanitizeDecimal,
  sanitizePhone,
  sanitizeIfsc,
  validateRequired,
  validateEmail,
  validatePhone,
  validatePositiveNumber,
  validateIfsc,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useUI } from "@/hooks/useUI";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  DUMMY_FEE_TXNS,
  FEE_STATUS_META,
  FEE_STRUCTURES,
  type FeeTransaction,
  type FeeStatus,
  type PaymentMode,
} from "@/constants/dummy/fees";
import { DUMMY_STUDENTS } from "@/constants/dummy/students";
import { useDispatch, useSelector } from "react-redux";
import { feesActions, courseAction, studentActions, dropdownActions } from "@/redux/actions";
import {
  setFeeStructure,
  addFeeStructure,
  updateFeeStructure,
  deleteFeeStructure,
  setStudentFees,
  addStudentFee,
  type FeesStructure,
  type StudentFee,
} from "@/redux/slices/feesSlice";
import { setStudents, setStudentsLoading, setStudentsError } from "@/redux/slices/studentSlice";
import { setCourses } from "@/redux/slices/coursesSlice";
import { RootState, AppDispatch } from "@/store";
import { API } from "@/service/api";
import { axiosRequest } from "@/service/axiosRequest";

const toNumber = (value: any) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export default function FeesPage() {
  const { setPageTitle } = useUI();
  const { user } = useAuth();
  const toast = useToast();
  const dispatch = useDispatch<AppDispatch>();

  const role = user?.role;

  const sfFiltersKey = getFilterStorageKey("fees_student_fees", user?.id);
  const payFiltersKey = getFilterStorageKey("fees_payments", user?.id);
  const payPageKey = `${payFiltersKey}:page`;
  const instFiltersKey = getFilterStorageKey("fees_installments", user?.id);
  const refFiltersKey = getFilterStorageKey("fees_refunds", user?.id);
  const bankFiltersKey = getFilterStorageKey("fees_bank_accounts", user?.id);
  const feesTabKey = getFilterStorageKey("fees_active_tab", user?.id);
  const reportFiltersKey = getFilterStorageKey("fees_reports", user?.id);

  const initialSfFilters = loadPersistedFilters(sfFiltersKey, {
    sfStudentName: "",
    sfStatus: "all",
    sfBatch: "all",
    sfDateFrom: "",
    sfDateTo: "",
  });
  const initialPayFilters = loadPersistedFilters(payFiltersKey, {
    payStudentName: "",
    payStatus: "all",
    payMode: "all",
    payDateFrom: "",
    payDateTo: "",
    payOrdering: "-latest_payment_date",
  });
  const savedPayPage = Number(loadPersistedFilters(payPageKey, { page: 1 }).page);
  const initialInstFilters = loadPersistedFilters(instFiltersKey, {
    instStudentName: "",
    instStatus: "all",
  });
  const initialRefFilters = loadPersistedFilters(refFiltersKey, {
    refStudentName: "",
    refStatus: "all",
  });
  const initialBankFilters = loadPersistedFilters(bankFiltersKey, {
    bankSearch: "",
    bankAvailableFilter: "all",
    bankLimitFilter: "all",
    bankActiveFilter: "all",
    bankOrdering: "default",
  });
  const defaultActiveTab = ["accountant", "super_admin", "branch_manager"].includes(role as string)
    ? "reports"
    : "payments";
  const initialActiveTab = loadPersistedFilters(feesTabKey, { tab: defaultActiveTab }).tab;
  const initialReportFilters = loadPersistedFilters(reportFiltersKey, {
    reportMonth: new Date().getMonth() + 1,
    reportYear: new Date().getFullYear(),
  });

  // API Query Filters
  const [sfStudentName, setSfStudentName] = useState(initialSfFilters.sfStudentName);
  const [debouncedSfStudentName, setDebouncedSfStudentName] = useState(initialSfFilters.sfStudentName);
  const [sfStatus, setSfStatus] = useState(initialSfFilters.sfStatus);
  const [sfBatch, setSfBatch] = useState(initialSfFilters.sfBatch);
  const [sfDateFrom, setSfDateFrom] = useState(initialSfFilters.sfDateFrom);
  const [sfDateTo, setSfDateTo] = useState(initialSfFilters.sfDateTo);
  const [batchesList, setBatchesList] = useState<any[]>([]);

  const [payStudentName, setPayStudentName] = useState(initialPayFilters.payStudentName);
  const [debouncedPayStudentName, setDebouncedPayStudentName] = useState(initialPayFilters.payStudentName);
  const [payStatus, setPayStatus] = useState(initialPayFilters.payStatus);
  const [payMode, setPayMode] = useState(initialPayFilters.payMode);
  const [payDateFrom, setPayDateFrom] = useState(initialPayFilters.payDateFrom);
  const [payDateTo, setPayDateTo] = useState(initialPayFilters.payDateTo);
  const [payOrdering, setPayOrdering] = useState(initialPayFilters.payOrdering);
  const [payPage, setPayPage] = useState(
    Number.isFinite(savedPayPage) && savedPayPage >= 1 ? savedPayPage : 1
  );
  const [paymentsMeta, setPaymentsMeta] = useState<{
    count: number;
    next: string | null;
    previous: string | null;
    page_size: number;
  }>({ count: 0, next: null, previous: null, page_size: 50 });
  const [paymentsRefreshKey, setPaymentsRefreshKey] = useState(0);

  const [instStudentName, setInstStudentName] = useState(initialInstFilters.instStudentName);
  const [debouncedInstStudentName, setDebouncedInstStudentName] = useState(initialInstFilters.instStudentName);
  const [instStatus, setInstStatus] = useState(initialInstFilters.instStatus);

  // Fetch Batches
  useEffect(() => {
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "GET",
      endPoint: `/api/v1/batches/dropdowns/`,
      auth: true,
      getResponse: (res: any) => {
        let rawData: any[] = [];
        if (res?.data?.batches && Array.isArray(res.data.batches)) {
          rawData = res.data.batches;
        } else if (res?.batches && Array.isArray(res.batches)) {
          rawData = res.batches;
        } else if (Array.isArray(res?.data)) {
          rawData = res.data;
        } else if (res?.data && typeof res.data === 'object' && Array.isArray(res.data.data)) {
          rawData = res.data.data;
        } else if (Array.isArray(res?.results)) {
          rawData = res.results;
        } else if (Array.isArray(res)) {
          rawData = res;
        }
        setBatchesList(rawData);
      },
      getError: (err: any) => {
        console.error("Failed to fetch batches dropdown", err);
      },
    });
  }, [dispatch]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSfStudentName(sfStudentName);
    }, 400);
    return () => clearTimeout(handler);
  }, [sfStudentName]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedPayStudentName(payStudentName);
    }, 400);
    return () => clearTimeout(handler);
  }, [payStudentName]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedInstStudentName(instStudentName);
    }, 400);
    return () => clearTimeout(handler);
  }, [instStudentName]);

  const isStudentLike = role === "student" || role === "parent" || role === "parents";
  const isSuperAdmin = role === "super_admin";
  const isAccountant = role === "accountant";
  const isBM = role === "branch_manager";
  const isAdmin = ["super_admin", "branch_manager"].includes(role as string);
  const isAdminSr = role === "admin_senior_executive";

  const feeStructure = useSelector((state: RootState) => state.fees.feeStructure);
  const studentFees = useSelector((state: RootState) => state.fees.studentFees);
  const { students } = useSelector((state: RootState) => state.students);
  const courses = useSelector((state: RootState) => state.courses.courses);


  useEffect(() => {
    setPageTitle("Fees");
  }, [setPageTitle]);

  useEffect(() => {
    if (courses.length === 0) {
      dispatch({
        type: courseAction.GET_COURSES,
        method: "GET",
        endPoint: API.COURSES.LIST,
        auth: true,
        getResponse: (res: any) => {
          if (res?.data) {
            dispatch(setCourses(res.data));
          } else if (Array.isArray(res)) {
            dispatch(setCourses(res));
          }
        },
      });
    }
  }, [dispatch, courses.length]);



  const fetchStudentFees = useCallback(
    (studentName?: string, status?: string, batch?: string, dateFrom?: string, dateTo?: string) => {
      let url: string = API.FEES.STUDENT_FEES_LIST;
      const params = new URLSearchParams();
      if (studentName?.trim()) params.append("search", studentName.trim());
      if (status && status !== "all") params.append("status", status);
      if (batch && batch !== "all") params.append("batch_id", batch);
      if (dateFrom) params.append("from_date", dateFrom);
      if (dateTo) params.append("to_date", dateTo);

      const queryString = params.toString();
      if (queryString) {
        url = `${url}?${queryString}`;
      }

      dispatch({
        type: feesActions.GET_STUDENT_FEES,
        method: "GET",
        endPoint: url,
        auth: true,
        setLoading: setStudentFeesLoading,
        getResponse: (res: any) => {
          const data = res?.data ?? res;
          if (Array.isArray(data)) {
            dispatch(setStudentFees(data));
          }
        },
        getError: (err: any) => {
          const msg = err?.response?.data?.message || err?.message || "Failed to load student fees";
          toast.error(msg);
        },
      });
    },
    [dispatch],
  );
  useEffect(() => {
    if (students.length === 0) {
      dispatch({
        type: studentActions.GET_STUDENTS,
        method: "GET",
        endPoint: API.STUDENTS.LIST,
        auth: true,
        setLoading: (loading: boolean) => dispatch(setStudentsLoading(loading)),
        getResponse: (res: any) => {
          const payload = Array.isArray(res?.data)
            ? { data: res.data, count: res.count || res.data.length }
            : Array.isArray(res)
              ? { data: res, count: res.length }
              : { data: res?.results || [], count: res?.count || 0 };
          dispatch(setStudents(payload));
        },
        getError: (err: any) => {
          const msg = err?.response?.data?.message || err?.message || "Failed to load students";
          dispatch(setStudentsError(msg));
        },
      });
    }
  }, [dispatch, students.length]);

  const [txns, setTxns] = useState<FeeTransaction[]>(DUMMY_FEE_TXNS);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [reject, setReject] = useState<FeeTransaction | null>(null);
  const [approve, setApprove] = useState<FeeTransaction | null>(null);
  const [refundOpen, setRefundOpen] = useState<FeeTransaction | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);

  const [payments, setPayments] = useState<any[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState<any | null>(null);
  const [verifyingInitialAction, setVerifyingInitialAction] = useState<string | undefined>(undefined);
  const [verifyPaymentLoading, setVerifyPaymentLoading] = useState(false);
  const [recordPaymentLoading, setRecordPaymentLoading] = useState(false);
  const [adminRecordPaymentOpen, setAdminRecordPaymentOpen] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [availableCreditBankAccounts, setAvailableCreditBankAccounts] = useState<any[]>([]);
  const [bankAccountsLoading, setBankAccountsLoading] = useState(false);
  const [bankAccountDialogOpen, setBankAccountDialogOpen] = useState(false);
  const [editingBankAccount, setEditingBankAccount] = useState<any | null>(null);
  const [bankAccountDetailLoading, setBankAccountDetailLoading] = useState(false);
  const [bankAccountFieldErrors, setBankAccountFieldErrors] = useState<Record<string, string[] | string>>({});
  const [deleteBankAccountOpen, setDeleteBankAccountOpen] = useState<any | null>(null);
  const [deleteBankAccountLoading, setDeleteBankAccountLoading] = useState(false);
  const [bankAccountFormLoading, setBankAccountFormLoading] = useState(false);
  const [bankSearch, setBankSearch] = useState(initialBankFilters.bankSearch);
  const [debouncedBankSearch, setDebouncedBankSearch] = useState(initialBankFilters.bankSearch);
  const [bankAvailableFilter, setBankAvailableFilter] = useState(initialBankFilters.bankAvailableFilter);
  const [bankLimitFilter, setBankLimitFilter] = useState(initialBankFilters.bankLimitFilter);
  const [bankActiveFilter, setBankActiveFilter] = useState(initialBankFilters.bankActiveFilter);
  const [bankOrdering, setBankOrdering] = useState(initialBankFilters.bankOrdering);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingStructure, setEditingStructure] = useState<FeesStructure | null>(null);
  const [deleteOpen, setDeleteOpen] = useState<FeesStructure | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [fsLoading, setFsLoading] = useState(false);
  const [fsFieldErrors, setFsFieldErrors] = useState<Record<string, string[]>>({});
  const [feeStructuresLoading, setFeeStructuresLoading] = useState(false);
  const [feeStructuresFetched, setFeeStructuresFetched] = useState(false);
  const [studentFeesLoading, setStudentFeesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(initialActiveTab);
  const [reportData, setReportData] = useState<any>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportMonth, setReportMonth] = useState<number>(initialReportFilters.reportMonth); // 1-12
  const [reportYear, setReportYear] = useState<number>(initialReportFilters.reportYear);
  const [viewingStructure, setViewingStructure] = useState<FeesStructure | null>(null);
  const [viewLoadingId, setViewLoadingId] = useState<string | null>(null);

  const [installments, setInstallments] = useState<any[]>([]);
  const [installmentsLoading, setInstallmentsLoading] = useState(false);
  const [createInstallmentOpen, setCreateInstallmentOpen] = useState(false);
  const [createInstallmentPrefill, setCreateInstallmentPrefill] = useState<{
    studentId?: string;
    studentFeeId?: string;
  } | null>(null);
  const [createInstallmentLoading, setCreateInstallmentLoading] = useState(false);
  const [approveLoadingId, setApproveLoadingId] = useState<string | null>(null);
  const [viewingInstallment, setViewingInstallment] = useState<any | null>(null);
  const [installmentCreatedMessage, setInstallmentCreatedMessage] = useState<string | null>(null);
  const [rejectInstallment, setRejectInstallment] = useState<any | null>(null);
  const [recordPrefill, setRecordPrefill] = useState<{
    studentId?: string;
    studentFeeId?: string;
    installmentItemId?: string;
  } | null>(null);

  const [instStudentId, setInstStudentId] = useState("");
  const [instStudentFeeId, setInstStudentFeeId] = useState("");
  const [instTotalAmount, setInstTotalAmount] = useState<number>(0);
  const [instItems, setInstItems] = useState<{ amount: string; due_date: string }[]>([]);

  // Razorpay Link
  const [razorpayLinkOpen, setRazorpayLinkOpen] = useState(false);

  // Refund states
  const [refunds, setRefunds] = useState<any[]>([]);
  const [refundsLoading, setRefundsLoading] = useState(false);
  const [refStudentName, setRefStudentName] = useState(initialRefFilters.refStudentName);
  const [debouncedRefStudentName, setDebouncedRefStudentName] = useState(initialRefFilters.refStudentName);
  const [refStatus, setRefStatus] = useState(initialRefFilters.refStatus);
  const [createRefundOpen, setCreateRefundOpen] = useState(false);
  const [createRefundLoading, setCreateRefundLoading] = useState(false);

  useEffect(() => {
    savePersistedFilters(feesTabKey, { tab: activeTab });
  }, [feesTabKey, activeTab]);

  useEffect(() => {
    savePersistedFilters(sfFiltersKey, {
      sfStudentName,
      sfStatus,
      sfBatch,
      sfDateFrom,
      sfDateTo,
    });
  }, [sfFiltersKey, sfStudentName, sfStatus, sfBatch, sfDateFrom, sfDateTo]);

  useEffect(() => {
    savePersistedFilters(payFiltersKey, {
      payStudentName,
      payStatus,
      payMode,
      payDateFrom,
      payDateTo,
      payOrdering,
    });
  }, [payFiltersKey, payStudentName, payStatus, payMode, payDateFrom, payDateTo, payOrdering]);

  useEffect(() => {
    savePersistedFilters(payPageKey, { page: payPage });
  }, [payPageKey, payPage]);

  useEffect(() => {
    savePersistedFilters(instFiltersKey, { instStudentName, instStatus });
  }, [instFiltersKey, instStudentName, instStatus]);

  useEffect(() => {
    savePersistedFilters(refFiltersKey, { refStudentName, refStatus });
  }, [refFiltersKey, refStudentName, refStatus]);

  useEffect(() => {
    savePersistedFilters(bankFiltersKey, {
      bankSearch,
      bankAvailableFilter,
      bankLimitFilter,
      bankActiveFilter,
      bankOrdering,
    });
  }, [
    bankFiltersKey,
    bankSearch,
    bankAvailableFilter,
    bankLimitFilter,
    bankActiveFilter,
    bankOrdering,
  ]);

  useEffect(() => {
    savePersistedFilters(reportFiltersKey, { reportMonth, reportYear });
  }, [reportFiltersKey, reportMonth, reportYear]);

  // My-fees (student self-service) states
  const [myFeesData, setMyFeesData] = useState<any>(null);
  const [myFeesLoading, setMyFeesLoading] = useState(false);
  const [myFeesFetched, setMyFeesFetched] = useState(false);
  const [myApiInstallments, setMyApiInstallments] = useState<any[]>([]);

  const fetchInstallments = useCallback(
    (studentName?: string, status?: string, studentFeeId?: string) => {
      let url: string = API.INSTALLMENTS.LIST;
      const params = new URLSearchParams();
      if (studentName?.trim()) params.append("search", studentName.trim());
      if (status && status !== "all") params.append("status", status);
      if (studentFeeId) params.append("student_fee_id", studentFeeId);

      const queryString = params.toString();
      if (queryString) {
        url = `${url}?${queryString}`;
      }

      dispatch({
        type: feesActions.GET_INSTALLMENTS,
        method: "GET",
        endPoint: url,
        auth: true,
        setLoading: setInstallmentsLoading,
        getResponse: (res: any) => {
          setInstallments(res?.data || res || []);
        },
        getError: (err: any) => {
          console.error("Failed to load installments", err);
        },
      });
    },
    [dispatch],
  );

  const fetchPayments = useCallback(
    (
      studentName?: string,
      status?: string,
      mode?: string,
      dateFrom?: string,
      dateTo?: string,
      ordering?: string,
      pageNum?: number,
    ) => {
      let url: string = API.PAYMENTS.LIST;
      const params = new URLSearchParams();
      if (studentName?.trim()) params.append("search", studentName.trim());
      if (status && status !== "all") params.append("status", status);
      if (mode && mode !== "all") params.append("payment_mode", mode);
      if (dateFrom) params.append("date_from", dateFrom);
      if (dateTo) params.append("date_to", dateTo);
      if (ordering) params.append("ordering", ordering);
      if (pageNum && pageNum > 1) params.append("page", String(pageNum));

      const queryString = params.toString();
      if (queryString) {
        url = `${url}?${queryString}`;
      }

      dispatch({
        type: feesActions.GET_PAYMENTS,
        method: "GET",
        endPoint: url,
        auth: true,
        setLoading: setPaymentsLoading,
        getResponse: (res: any) => {
          const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
          setPayments(list);
          setPaymentsMeta({
            count: res?.count ?? list.length,
            next: res?.next ?? null,
            previous: res?.previous ?? null,
            page_size: res?.page_size ?? 50,
          });
        },
        getError: (err: any) => {
          console.error("Failed to load payments", err);
        },
      });
    },
    [dispatch],
  );

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedRefStudentName(refStudentName);
    }, 400);
    return () => clearTimeout(handler);
  }, [refStudentName]);

  useEffect(() => {
    if ((activeTab === "installments" || adminRecordPaymentOpen) && !isStudentLike) {
      fetchInstallments(debouncedInstStudentName, instStatus);
    }
  }, [activeTab, adminRecordPaymentOpen, isStudentLike, fetchInstallments, debouncedInstStudentName, instStatus]);

  useEffect(() => {
    if (activeTab === "payments" && !isStudentLike) {
      fetchPayments(debouncedPayStudentName, payStatus, payMode, payDateFrom, payDateTo, payOrdering, payPage);
    }
  }, [activeTab, isStudentLike, fetchPayments, debouncedPayStudentName, payStatus, payMode, payDateFrom, payDateTo, payOrdering, payPage]);

  useEffect(() => {
    if (createRefundOpen) {
      fetchPayments(undefined, "verified");
    }
  }, [createRefundOpen, fetchPayments]);

  useEffect(() => {
    if (
      (activeTab === "structures" ||
       activeTab === "student-fees" ||
       activeTab === "installments" ||
       createInstallmentOpen) &&
      !isStudentLike &&
      !feeStructuresFetched
    ) {
      setFeeStructuresFetched(true);
      dispatch({
        type: feesActions.GET_FEE_STRUCTURES,
        method: "GET",
        endPoint: API.FEES.STRUCTURES,
        auth: true,
        setLoading: setFeeStructuresLoading,
        getResponse: (response: any) => {
          if (response?.data) {
            dispatch(setFeeStructure(response.data));
          } else if (Array.isArray(response)) {
            dispatch(setFeeStructure(response));
          }
        },
        getError: (error: any) => {
          const msg =
            error?.response?.data?.message || error?.message || "Failed to load fee structures";
          toast.error(msg);
        },
      });
    }
  }, [dispatch, activeTab, createInstallmentOpen, isStudentLike, feeStructuresFetched]);

  useEffect(() => {
    if (
      (activeTab === "student-fees" ||
        ((activeTab === "installments" || createInstallmentOpen || adminRecordPaymentOpen) &&
          studentFees.length === 0)) &&
      !isStudentLike
    ) {
      fetchStudentFees(debouncedSfStudentName, sfStatus, sfBatch, sfDateFrom, sfDateTo);
    }
  }, [fetchStudentFees, debouncedSfStudentName, sfStatus, sfBatch, sfDateFrom, sfDateTo, activeTab, createInstallmentOpen, adminRecordPaymentOpen, studentFees.length, isStudentLike]);

  const fetchRefunds = useCallback(
    (studentName?: string, status?: string) => {
      let url: string = API.REFUNDS.LIST;
      const params = new URLSearchParams();
      if (studentName?.trim()) params.append("search", studentName.trim());
      if (status && status !== "all") params.append("status", status);

      const queryString = params.toString();
      if (queryString) {
        url = `${url}?${queryString}`;
      }

      dispatch({
        type: feesActions.GET_REFUNDS,
        method: "GET",
        endPoint: url,
        auth: true,
        setLoading: setRefundsLoading,
        getResponse: (res: any) => {
          setRefunds(res?.data || res || []);
        },
        getError: (err: any) => {
          console.error("Failed to load refunds", err);
        },
      });
    },
    [dispatch],
  );

  useEffect(() => {
    if (activeTab === "refunds" && !isStudentLike) {
      fetchRefunds(debouncedRefStudentName, refStatus);
    }
  }, [activeTab, isStudentLike, fetchRefunds, debouncedRefStudentName, refStatus]);

  function handleUpdateRefundStatus(id: string, status: "completed" | "rejected", payload?: any) {
    dispatch({
      type: feesActions.UPDATE_REFUND,
      method: "PATCH",
      endPoint: API.REFUNDS.UPDATE(id),
      body: { status, ...payload },
      auth: true,
      getResponse: (res: any) => {
        toast.success(`Refund status updated to ${status}.`);
        fetchRefunds(debouncedRefStudentName, refStatus);
      },
      getError: (err: any) => {
        const msg =
          err?.response?.data?.message || err?.message || "Failed to update refund status";
        toast.error(msg);
      },
    });
  }

  function handleCreateRefund(payload: any) {
    dispatch({
      type: feesActions.CREATE_REFUND,
      method: "POST",
      endPoint: API.REFUNDS.CREATE,
      body: payload,
      auth: true,
      setLoading: setCreateRefundLoading,
      getResponse: (res: any) => {
        toast.success(res?.message || "Refund request created successfully.");
        setCreateRefundOpen(false);
        fetchRefunds(debouncedRefStudentName, refStatus);
      },
      getError: (err: any) => {
        let msg = err?.response?.data?.message || err?.message || "Failed to create refund request";
        const errObj = err?.response?.data?.errors;
        if (errObj && typeof errObj === "object") {
          const firstKey = Object.keys(errObj)[0];
          if (firstKey) {
            const firstErr = errObj[firstKey as keyof typeof errObj];
            if (Array.isArray(firstErr) && firstErr.length > 0) {
              msg = firstErr[0];
            } else if (typeof firstErr === "string") {
              msg = firstErr;
            }
          }
        }
        toast.error(msg);
      },
    });
  }

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedBankSearch(bankSearch), 350);
    return () => clearTimeout(timer);
  }, [bankSearch]);

  const fetchBankAccounts = useCallback(() => {
    const params = new URLSearchParams();
    if (debouncedBankSearch.trim()) params.append("search", debouncedBankSearch.trim());
    if (bankAvailableFilter !== "all") params.append("available_for_credit", bankAvailableFilter);
    if (bankLimitFilter !== "all") params.append("has_limit", bankLimitFilter);
    if (bankActiveFilter !== "all") params.append("is_active", bankActiveFilter);
    if (bankOrdering !== "default") params.append("ordering", bankOrdering);
    const qs = params.toString();

    dispatch({
      type: feesActions.GET_BANK_ACCOUNTS,
      method: "GET",
      endPoint: qs ? `${API.BANK_ACCOUNTS.LIST}?${qs}` : API.BANK_ACCOUNTS.LIST,
      auth: true,
      setLoading: setBankAccountsLoading,
      getResponse: (res: any) => {
        const rows = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.results)
            ? res.data.results
            : Array.isArray(res)
              ? res
              : [];
        setBankAccounts(rows);
      },
      getError: (err: any) => {
        console.error("Failed to load bank accounts", err);
      },
    });
  }, [dispatch, debouncedBankSearch, bankAvailableFilter, bankLimitFilter, bankActiveFilter, bankOrdering]);

  const fetchAvailableBankAccounts = useCallback(() => {
    dispatch({
      type: feesActions.GET_BANK_ACCOUNTS,
      method: "GET",
      endPoint: `${API.BANK_ACCOUNTS.LIST}?available_for_credit=true`,
      auth: true,
      getResponse: (res: any) => {
        const rows = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.results)
            ? res.data.results
            : Array.isArray(res)
              ? res
              : [];
        setAvailableCreditBankAccounts(rows);
      },
      getError: (err: any) => {
        console.error("Failed to load available bank accounts", err);
      },
    });
  }, [dispatch]);

  useEffect(() => {
    if (activeTab === "bank-accounts") {
      fetchBankAccounts();
    }
  }, [activeTab, fetchBankAccounts]);

  useEffect(() => {
    if (
      activeTab === "payments" ||
      !!verifyingPayment ||
      adminRecordPaymentOpen ||
      uploadOpen
    ) {
      fetchAvailableBankAccounts();
    }
  }, [activeTab, verifyingPayment, adminRecordPaymentOpen, uploadOpen, fetchAvailableBankAccounts]);

  const fetchReportData = useCallback(() => {
    dispatch({
      type: feesActions.GET_FEE_REPORT,
      method: "GET",
      endPoint: API.FEES.REPORT(reportMonth, reportYear),
      auth: true,
      setLoading: setReportLoading,
      getResponse: (res: any) => {
        setReportData(res?.data || res || null);
      },
      getError: (err: any) => {
        console.error("Failed to load fee report", err);
      },
    });
  }, [dispatch, reportMonth, reportYear]);

  useEffect(() => {
    if (activeTab === "reports" && (isAccountant || isAdmin)) {
      fetchReportData();
    }
  }, [activeTab, fetchReportData, isAccountant, isAdmin]);

  const [assignFeeOpen, setAssignFeeOpen] = useState(false);
  const [assignFeeLoading, setAssignFeeLoading] = useState(false);
  const filteredStudentFees = studentFees;

  function handleAssignStudentFee(payload: any) {
    dispatch({
      type: feesActions.CREATE_STUDENT_FEE,
      method: "POST",
      endPoint: API.FEES.STUDENT_FEES_LIST,
      body: payload,
      auth: true,
      setLoading: setAssignFeeLoading,
      getResponse: (res: any) => {
        const created = res?.data ?? res;
        dispatch(addStudentFee(created));
        toast.success("Student fee assigned successfully.");
        setAssignFeeOpen(false);
      },
      getError: (err: any) => {
        const msg = err?.response?.data?.message || err?.message || "Failed to assign student fee";
        toast.error(msg);
      },
    });
  }

  function handleCreateInstallmentPlan(payload: any) {
    dispatch({
      type: feesActions.CREATE_INSTALLMENT_PLAN,
      method: "POST",
      endPoint: API.INSTALLMENTS.CREATE_PLAN,
      body: payload,
      auth: true,
      setLoading: setCreateInstallmentLoading,
      getResponse: (res: any) => {
        toast.success(res?.message || "Installment plan created successfully.");
        setCreateInstallmentOpen(false);
        setCreateInstallmentPrefill(null);
        setViewingInstallment(res?.data || res);
        setInstallmentCreatedMessage(res?.message || null);
        fetchInstallments(debouncedInstStudentName, instStatus);
        fetchStudentFees(debouncedSfStudentName, sfStatus, sfBatch, sfDateFrom, sfDateTo);
      },
      getError: (err: any) => {
        const msg =
          err?.response?.data?.message || err?.message || "Failed to create installment plan";
        toast.error(msg);
      },
    });
  }

  async function handleGenerateInstallmentLink(
    studentFeeId: string,
    installmentItemId: string,
  ): Promise<{ short_url?: string } | null> {
    try {
      const res = await axiosRequest({
        baseURL: import.meta.env.VITE_APP_BASE_URL,
        method: "POST",
        url: API.FEES.RAZORPAY_GENERATE_LINK,
        data: {
          student_fee_id: studentFeeId,
          installment_item_id: installmentItemId,
        },
      });
      const data = res?.data?.data || res?.data || res;
      toast.success(
        res?.data?.message || "Razorpay payment link generated and sent to student!",
      );
      return data;
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to generate Razorpay payment link";
      toast.error(msg);
      return null;
    }
  }

  function handleApproveRejectInstallment(id: string, status: string, rejection_reason = "") {
    setApproveLoadingId(id);
    dispatch({
      type: feesActions.APPROVE_INSTALLMENT_PLAN,
      method: "POST",
      endPoint: API.INSTALLMENTS.APPROVE(id),
      body: { status, rejection_reason },
      auth: true,
      getResponse: (res: any) => {
        toast.success(
          `Installment plan ${status === "approved" ? "approved" : "rejected"} successfully.`,
        );
        setApproveLoadingId(null);
        fetchInstallments();
      },
      getError: (err: any) => {
        setApproveLoadingId(null);
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Failed to update installment plan status";
        toast.error(msg);
      },
    });
  }

  const handleRejectSubmit = (reason: string) => {
    if (rejectInstallment) {
      handleApproveRejectInstallment(rejectInstallment.id, "rejected", reason);
      setRejectInstallment(null);
    }
  };

  const [overviewStudentId, setOverviewStudentId] = useState<string | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewResponse, setOverviewResponse] = useState<any>(null);
  const [overviewDialogOpen, setOverviewDialogOpen] = useState(false);

  function handleViewOverview(studentId: string) {
    setOverviewStudentId(studentId);
    setOverviewLoading(true);
    setOverviewDialogOpen(true);
    dispatch({
      type: feesActions.GET_STUDENT_FEES_BY_STUDENT,
      method: "GET",
      endPoint: API.FEES.STUDENT_FEES_DETAIL(studentId),
      auth: true,
      getResponse: (res: any) => {
        setOverviewLoading(false);
        setOverviewResponse(res?.data || res || null);
      },
      getError: (err: any) => {
        setOverviewLoading(false);
        const msg =
          err?.response?.data?.message || err?.message || "Failed to load student fee overview";
        toast.error(msg);
      },
    });
  }

  function handleCardClick(id: string) {
    setViewLoadingId(id);
    dispatch({
      type: feesActions.GET_FEE_STRUCTURE_DETAIL,
      method: "GET",
      endPoint: API.FEES.STRUCTURE_DETAIL(id),
      auth: true,
      getResponse: (response: any) => {
        setViewLoadingId(null);
        const detail = response?.data ?? response;
        setViewingStructure(detail);
      },
      getError: (error: any) => {
        setViewLoadingId(null);
        const msg =
          error?.response?.data?.message ||
          error?.message ||
          "Failed to load fee structure details";
        toast.error(msg);
      },
    });
  }

  function handleDeleteFeeStructure() {
    if (!deleteOpen) return;
    dispatch({
      type: feesActions.DELETE_FEE_STRUCTURES,
      method: "DELETE",
      endPoint: API.FEES.STRUCTURE_DETAIL(deleteOpen.id),
      auth: true,
      setLoading: setDeleteLoading,
      getResponse: () => {
        dispatch(deleteFeeStructure(deleteOpen.id));
        toast.success("Fee structure deleted successfully.");
        setDeleteOpen(null);
      },
      getError: (err: any) => {
        const msg =
          err?.response?.data?.message || err?.message || "Failed to delete fee structure";
        toast.error(msg);
      },
    });
  }

  function handleFeeStructureApiError(err: any, fallbackMsg: string) {
    const errData = err?.response?.data;
    if (errData?.errors && typeof errData.errors === "object") {
      setFsFieldErrors(errData.errors);
      const firstErr = Object.values(errData.errors).flat().find(Boolean) as string | undefined;
      toast.error(firstErr || errData?.message || fallbackMsg);
      return;
    }
    const msg = errData?.message || err?.message || fallbackMsg;
    toast.error(msg);
  }

  function handleSaveFeeStructure(payload: any) {
    setFsFieldErrors({});
    if (editingStructure) {
      dispatch({
        type: feesActions.UPDATE_FEE_STRUCTURES,
        method: "PATCH",
        endPoint: API.FEES.STRUCTURE_DETAIL(editingStructure.id),
        body: payload,
        auth: true,
        setLoading: setFsLoading,
        getResponse: (res: any) => {
          const updated = res?.data ?? res;
          dispatch(updateFeeStructure(updated));
          toast.success("Fee structure updated successfully.");
          setEditingStructure(null);
          setFsFieldErrors({});
        },
        getError: (err: any) => handleFeeStructureApiError(err, "Failed to update fee structure"),
      });
    } else {
      dispatch({
        type: feesActions.CREATE_FEE_STRUCTURES,
        method: "POST",
        endPoint: API.FEES.STRUCTURES,
        body: payload,
        auth: true,
        setLoading: setFsLoading,
        getResponse: (res: any) => {
          const created = res?.data ?? res;
          dispatch(addFeeStructure(created));
          toast.success("Fee structure created successfully.");
          setCreateOpen(false);
          setFsFieldErrors({});
        },
        getError: (err: any) => handleFeeStructureApiError(err, "Failed to create fee structure"),
      });
    }
  }

  function handleBankAccountApiError(err: any, fallbackMsg: string) {
    const errData = err?.response?.data;
    if (errData?.errors && typeof errData.errors === "object") {
      setBankAccountFieldErrors(errData.errors);
      const firstErr = Object.values(errData.errors).flat().find(Boolean) as string | undefined;
      toast.error(firstErr || errData?.message || fallbackMsg);
      return;
    }
    const msg = errData?.message || err?.message || fallbackMsg;
    toast.error(msg);
  }

  function handleOpenEditBankAccount(account: any) {
    setBankAccountFieldErrors({});
    setEditingBankAccount(account);
    setBankAccountDialogOpen(true);

    dispatch({
      type: feesActions.GET_BANK_ACCOUNTS,
      method: "GET",
      endPoint: API.BANK_ACCOUNTS.DETAIL(account.id),
      auth: true,
      setLoading: setBankAccountDetailLoading,
      getResponse: (res: any) => {
        const detail = res?.data ?? res;
        if (detail?.id) {
          setEditingBankAccount(detail);
        }
      },
      getError: (err: any) => {
        console.error("Failed to refresh bank account details", err);
      },
    });
  }

  function handleSaveBankAccount(payload: any) {
    setBankAccountFieldErrors({});
    if (editingBankAccount) {
      dispatch({
        type: feesActions.UPDATE_BANK_ACCOUNT,
        method: "PATCH",
        endPoint: API.BANK_ACCOUNTS.DETAIL(editingBankAccount.id),
        body: payload,
        auth: true,
        setLoading: setBankAccountFormLoading,
        getResponse: (res: any) => {
          if (res?.bank_cycle_reset) {
            toast.success(
              res?.message ||
                "Bank account updated. Automatic capacity cycle reset triggered across active limited accounts."
            );
          } else {
            toast.success(res?.message || "Bank account updated successfully.");
          }
          setBankAccountDialogOpen(false);
          setEditingBankAccount(null);
          setBankAccountFieldErrors({});
          fetchBankAccounts();
          fetchAvailableBankAccounts();
        },
        getError: (err: any) => handleBankAccountApiError(err, "Failed to update bank account"),
      });
    } else {
      dispatch({
        type: feesActions.CREATE_BANK_ACCOUNT,
        method: "POST",
        endPoint: API.BANK_ACCOUNTS.CREATE,
        body: payload,
        auth: true,
        setLoading: setBankAccountFormLoading,
        getResponse: (res: any) => {
          toast.success(res?.message || "Bank account created successfully.");
          setBankAccountDialogOpen(false);
          setBankAccountFieldErrors({});
          fetchBankAccounts();
          fetchAvailableBankAccounts();
        },
        getError: (err: any) => handleBankAccountApiError(err, "Failed to create bank account"),
      });
    }
  }

  function handleDeleteBankAccount() {
    if (!deleteBankAccountOpen) return;
    dispatch({
      type: feesActions.DELETE_BANK_ACCOUNT,
      method: "DELETE",
      endPoint: API.BANK_ACCOUNTS.DETAIL(deleteBankAccountOpen.id),
      auth: true,
      setLoading: setDeleteBankAccountLoading,
      getResponse: () => {
        toast.success("Bank account deleted successfully.");
        setDeleteBankAccountOpen(null);
        fetchBankAccounts();
        fetchAvailableBankAccounts();
      },
      getError: (err: any) => {
        const msg = err?.response?.data?.message || err?.message || "Failed to delete bank account";
        toast.error(msg);
      },
    });
  }

  // Fetch student detail for student/parent role
  const [selectedLinkedStudentId, setSelectedLinkedStudentId] = useState<string | null>(null);
  const [studentDetail, setStudentDetail] = useState<any>(null);
  const [studentDetailLoading, setStudentDetailLoading] = useState(false);

  useEffect(() => {
    if (user?.linked_students && user.linked_students.length > 0 && !selectedLinkedStudentId) {
      setSelectedLinkedStudentId(user.linked_students[0]);
    }
  }, [user?.linked_students, selectedLinkedStudentId]);

  useEffect(() => {
    const targetStudentId = selectedLinkedStudentId || user?.linked_students?.[0] || user?.id;
    if (isStudentLike && targetStudentId) {
      setStudentDetailLoading(true);
      dispatch({
        type: studentActions.GET_STUDENT_DETAIL,
        method: "GET",
        endPoint: API.STUDENTS.GET(targetStudentId),
        auth: true,
        setLoading: (val: boolean) => setStudentDetailLoading(val),
        getResponse: (res: any) => {
          const data = res?.data ?? res;
          setStudentDetail(data);
          setStudentDetailLoading(false);
        },
        getError: () => {
          setStudentDetailLoading(false);
        },
      });
    }
  }, [isStudentLike, user?.linked_students, dispatch]);

  // Fetch my-fees data from unified student endpoint
  const fetchMyFees = useCallback(() => {
    dispatch({
      type: feesActions.GET_MY_FEES,
      method: "GET",
      endPoint: API.FEES.MY_FEES,
      auth: true,
      setLoading: setMyFeesLoading,
      getResponse: (res: any) => {
        const data = res?.data ?? res;
        setMyFeesData(data);
        setMyFeesFetched(true);
      },
      getError: (err: any) => {
        setMyFeesFetched(true);
        const msg = err?.response?.data?.message || err?.message || "Failed to load your fee details";
        toast.error(msg);
      },
    });
  }, [dispatch]);

  useEffect(() => {
    if (isStudentLike && !myFeesFetched) {
      fetchMyFees();
    }
  }, [isStudentLike, myFeesFetched, fetchMyFees]);

  // Filter fee structures for the student's course/batch
  const studentFeeStructures = useMemo(() => {
    if (!isStudentLike || !studentDetail || !feeStructure) return [];
    return feeStructure.filter((fs) => {
      const matchesCourseId =
        studentDetail.course && String(fs.course) === String(studentDetail.course);
      const matchesCourseName =
        studentDetail.course_name && fs.course_name === studentDetail.course_name;
      const matchesCourseString =
        studentDetail.course &&
        fs.course_name &&
        fs.course_name.toLowerCase().replace(/[^a-z0-9]/g, "") ===
          String(studentDetail.course)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
      const matchesCourse = matchesCourseId || matchesCourseName || matchesCourseString;

      const matchesBatchId =
        studentDetail.batch && String(fs.batch) === String(studentDetail.batch);
      const matchesBatchName =
        studentDetail.batch_name && fs.batch_name === studentDetail.batch_name;
      const matchesCurrentBatchName =
        studentDetail.current_batch_name && fs.batch_name === studentDetail.current_batch_name;
      const matchesBatch = matchesBatchId || matchesBatchName || matchesCurrentBatchName;

      // Match by course, or by batch, or by both
      return matchesCourse || matchesBatch;
    });
  }, [isStudentLike, studentDetail, feeStructure]);

  const studentId = isStudentLike
    ? studentDetail?.id || selectedLinkedStudentId || user?.linked_students?.[0] || user?.id || ""
    : "";

  // Derive student fee data exclusively from my-fees API response
  const myFeeRoot = useMemo(() => {
    return myFeesData?.data ?? myFeesData ?? {};
  }, [myFeesData]);

  const myStudentFees = useMemo(() => {
    return myFeeRoot?.fees ?? [];
  }, [myFeeRoot]);

  const myPayments = useMemo(() => {
    return myFeeRoot?.payments ?? [];
  }, [myFeeRoot]);

  const myInstallments = useMemo(() => {
    const raw =
      Array.isArray(myFeeRoot?.installments) && myFeeRoot.installments.length > 0
        ? myFeeRoot.installments
        : myApiInstallments;
    return (raw || []).filter((plan: any) => {
      const st = String(plan?.status || "").toLowerCase();
      return st === "approved" || st === "completed";
    });
  }, [myApiInstallments, myFeeRoot]);

  const myRefunds = useMemo(() => {
    return myFeeRoot?.refunds ?? [];
  }, [myFeeRoot]);

  const myFeesSummary = useMemo(() => {
    return myFeeRoot?.summary ?? null;
  }, [myFeeRoot]);

  const myRemainingFeeOptions = useMemo(() => {
    return myFeeRoot?.remaining_fee_options ?? null;
  }, [myFeeRoot]);

  const myIsFullyPaid = useMemo(() => {
    return myFeeRoot?.is_fully_paid ?? false;
  }, [myFeeRoot]);

  const myAdmissionNumber = useMemo(() => {
    return myFeeRoot?.admission_number ?? myFeesData?.admission_number ?? null;
  }, [myFeeRoot, myFeesData]);

  const fetchMyInstallments = useCallback(async () => {
    if (!isStudentLike || !Array.isArray(myStudentFees) || myStudentFees.length === 0) {
      setMyApiInstallments([]);
      return;
    }
    try {
      const responses = await Promise.all(
        myStudentFees.map((sf: any) =>
          axiosRequest({
            baseURL: import.meta.env.VITE_APP_BASE_URL,
            method: "GET",
            url: `${API.INSTALLMENTS.LIST}?student_fee_id=${encodeURIComponent(sf.id)}`,
          }).catch(() => null),
        ),
      );
      const merged: any[] = [];
      const seenIds = new Set<string>();
      for (const r of responses) {
        const list = r?.data?.data ?? r?.data ?? [];
        if (Array.isArray(list)) {
          for (const plan of list) {
            const key = String(plan?.id || "");
            if (!key || !seenIds.has(key)) {
              if (key) seenIds.add(key);
              merged.push(plan);
            }
          }
        }
      }
      setMyApiInstallments(merged);
    } catch {
      // Fallback safely to my-fees installments if unavailable
    }
  }, [isStudentLike, myStudentFees]);

  useEffect(() => {
    if (isStudentLike && myFeesFetched) {
      fetchMyInstallments();
    }
  }, [isStudentLike, myFeesFetched, fetchMyInstallments]);

  const myInstallmentsEnabled = useMemo(() => {
    return Boolean(myFeeRoot?.installments_enabled) && myInstallments.length > 0;
  }, [myInstallments.length, myFeeRoot]);

  function handleRecordPayment(payload: any) {
    dispatch({
      type: feesActions.RECORD_PAYMENT,
      method: "POST",
      endPoint: API.PAYMENTS.RECORD,
      body: payload,
      auth: true,
      setLoading: setRecordPaymentLoading,
      getResponse: (res: any) => {
        toast.success(res?.message || "Payment recorded successfully.");
        setUploadOpen(false);
        setAdminRecordPaymentOpen(false);
        setRecordPrefill(null);
        setPaymentsRefreshKey((k) => k + 1);
        if (isStudentLike) {
          fetchMyFees();
          fetchMyInstallments();
        } else {
          fetchPayments(debouncedPayStudentName, payStatus, payMode, payDateFrom, payDateTo, payOrdering, payPage);
          fetchInstallments(debouncedInstStudentName, instStatus);
          dispatch({
            type: feesActions.GET_STUDENT_FEES,
            method: "GET",
            endPoint: API.FEES.STUDENT_FEES_LIST,
            auth: true,
            getResponse: (res: any) => {
              const data = res?.data ?? res;
              if (Array.isArray(data)) {
                dispatch(setStudentFees(data));
              }
            },
          });
        }
      },
      getError: (err: any) => {
        const msg = err?.response?.data?.message || err?.message || "Failed to record payment";
        toast.error(msg);
      },
    });
  }

  function handleVerifyPayment(payload: Record<string, any> | FormData) {
    if (!verifyingPayment) return;
    dispatch({
      type: feesActions.VERIFY_PAYMENT,
      method: "POST",
      endPoint: API.PAYMENTS.VERIFY(verifyingPayment.id),
      body: payload,
      auth: true,
      setLoading: setVerifyPaymentLoading,
      getResponse: (res: any) => {
        toast.success(res?.message || `Payment status updated successfully.`);
        setVerifyingPayment(null);
        setVerifyingInitialAction(undefined);
        setPaymentsRefreshKey((k) => k + 1);
        fetchPayments(debouncedPayStudentName, payStatus, payMode, payDateFrom, payDateTo, payOrdering, payPage);
        fetchInstallments(debouncedInstStudentName, instStatus);
        fetchBankAccounts();
        fetchAvailableBankAccounts();
        if (activeTab === "reports") {
          fetchReportData();
        }
        dispatch({
          type: feesActions.GET_STUDENT_FEES,
          method: "GET",
          endPoint: API.FEES.STUDENT_FEES_LIST,
          auth: true,
          getResponse: (res: any) => {
            const data = res?.data ?? res;
            if (Array.isArray(data)) {
              dispatch(setStudentFees(data));
            }
          },
        });
      },
      getError: (err: any) => {
        const errorsObj = err?.response?.data?.errors;
        let fieldErr = "";
        if (errorsObj && typeof errorsObj === "object") {
          const firstVal = Object.values(errorsObj)[0];
          fieldErr = Array.isArray(firstVal) ? String(firstVal[0]) : String(firstVal);
        }
        const msg =
          fieldErr ||
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to update payment status";
        toast.error(msg);
      },
    });
  }

  // Student/Parent view ----------------------
  if (isStudentLike)
    return (
      <StudentFeesView
        studentFees={myStudentFees}
        installments={myInstallments}
        installmentsEnabled={myInstallmentsEnabled}
        uploadOpen={uploadOpen}
        setUploadOpen={setUploadOpen}
        studentDetail={studentDetail}
        studentDetailLoading={studentDetailLoading || myFeesLoading}
        feeStructures={studentFeeStructures}
        onSubmitPayment={handleRecordPayment}
        paymentHistory={myPayments}
        paymentHistoryLoading={myFeesLoading}
        bankAccounts={availableCreditBankAccounts}
        selectedLinkedStudentId={selectedLinkedStudentId}
        setSelectedLinkedStudentId={setSelectedLinkedStudentId}
        linkedStudents={user?.linked_students || []}
        students={students}
        refunds={myRefunds}
        summary={myFeesSummary}
        remainingFeeOptions={myRemainingFeeOptions}
        isFullyPaid={myIsFullyPaid}
        admissionNumber={myAdmissionNumber}
        onRefreshFees={() => {
          fetchMyFees();
          fetchMyInstallments();
        }}
        onGenerateRazorpayLink={handleGenerateInstallmentLink}
      />
    );

  const pending = txns.filter(
    (t) => t.paymentMode === "online" && (t.status === "pending" || t.status === "verified"),
  );
  const cashApprovals = txns.filter((t) => t.paymentMode === "cash" && t.status === "verified");
  const overdueStudents = DUMMY_STUDENTS.filter((s) => s.feePaid < s.feeTotal * 0.5);

  const totalThisMonth = txns
    .filter(
      (t) =>
        t.status === "approved" && new Date(t.submittedAt) > new Date(Date.now() - 30 * 86400000),
    )
    .reduce((a, t) => a + t.amount, 0);

  function approvePayment(t: FeeTransaction) {
    setTxns((prev) =>
      prev.map((x) =>
        x.id === t.id
          ? {
              ...x,
              status: "approved",
              approvedBy: user?.name,
              approvedAt: new Date().toISOString(),
            }
          : x,
      ),
    );
    toast.success(
      `Payment of ${formatCurrency(t.amount)} approved for ${t.studentName}. Receipt generated.`,
    );
    setApprove(null);
  }
  function rejectPayment(t: FeeTransaction, reason: string) {
    setTxns((prev) =>
      prev.map((x) => (x.id === t.id ? { ...x, status: "rejected", remarks: reason } : x)),
    );
    toast.info("Payment rejected. Student notified.");
    setReject(null);
  }
  function approveRefund(t: FeeTransaction, txnRef: string) {
    setTxns((prev) =>
      prev.map((x) => (x.id === t.id ? { ...x, status: "refunded", transactionRef: txnRef } : x)),
    );
    toast.success(`Refund processed for ${t.studentName}.`);
    setRefundOpen(null);
  }

  const billed = Number(reportData?.total_billed ?? 0);
  const collected = Number(reportData?.total_collected ?? 0);
  const pendingVal = Number(reportData?.total_pending ?? 0);
  const discountVal = Number(reportData?.total_discount ?? 0);
  const overdueVal = Number(reportData?.total_overdue ?? 0);
  const partialVal = Number(reportData?.total_partial ?? 0);
  const approvalPendingVal = Number(
    reportData?.total_approval_pending ?? 0,
  );

  const trendChartData = useMemo(() => {
    const rawTrend = reportData?.monthly_trend ?? [];
    return rawTrend.map((t: any) => ({
      name: t.month || "—",
      amount: Number(t.collected || 0),
    }));
  }, [reportData]);

  const modeChartData = useMemo(() => {
    const rawModes = reportData?.collection_by_mode ?? {};
    return Object.entries(rawModes)
      .map(([mode, val]) => ({
        name: mode,
        value: Number(val || 0),
      }))
      .filter((item) => item.value > 0);
  }, [reportData]);

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

  return (
    <div>
      <PageHeader
        title="Fees Management"
        subtitle="Track collections, verifications and refunds."
        actions={
          activeTab === "structures" && (isAccountant || isAdmin) ? (
            <Button
              onClick={() => setCreateOpen(true)}
              className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create Fee Structure
            </Button>
          ) : activeTab === "student-fees" && (isAccountant || isAdmin) ? (
            <Button
              onClick={() => setAssignFeeOpen(true)}
              className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
            >
              <Plus className="w-4 h-4" /> Assign Student Fee
            </Button>
          ) : activeTab === "installments" && (isAccountant || isAdmin) ? (
            <Button
              onClick={() => setCreateInstallmentOpen(true)}
              className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create Installment Plan
            </Button>
          ) : activeTab === "payments" && (isAccountant || isAdmin) ? (
            <div className="flex gap-2 items-center">
              <Button
                onClick={() => setRazorpayLinkOpen(true)}
                className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
              >
                <Send className="w-4 h-4" /> Generate Payment Link
              </Button>
              <Button
                onClick={() => setAdminRecordPaymentOpen(true)}
                className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
              >
                <Plus className="w-4 h-4" /> Create Payment
              </Button>
            </div>
          ) : activeTab === "bank-accounts" && (isAccountant || isAdmin) ? (
            <Button
              onClick={() => {
                setBankAccountFieldErrors({});
                setEditingBankAccount(null);
                setBankAccountDialogOpen(true);
              }}
              className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Bank Account
            </Button>
          ) : activeTab === "refunds" && (isAccountant || isAdmin) ? (
            <Button
              onClick={() => setCreateRefundOpen(true)}
              className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create Refund
            </Button>
          ) : isAdminSr ? (
            <Button
              onClick={() => setCashOpen(true)}
              className="bg-primary hover:bg-primary-dark text-primary-foreground gap-1.5"
            >
              <Wallet className="w-4 h-4" /> Add Cash Entry
            </Button>
          ) : undefined
        }
      />
      <Tabs defaultValue="reports" value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          {(isAccountant || isAdmin) && (
            <TabsTrigger value="reports">Reports & Analytics</TabsTrigger>
          )}
          <TabsTrigger value="structures">Fee Structures</TabsTrigger>
          <TabsTrigger value="student-fees">
            Student Fees
          </TabsTrigger>
          <TabsTrigger value="installments">Installment Plans</TabsTrigger>
          <TabsTrigger value="payments">Payments </TabsTrigger>
          {(isAccountant || isAdmin) && (
            <TabsTrigger value="bank-accounts">Bank Accounts</TabsTrigger>
          )}
          {(isAccountant || isAdmin) && (
            <TabsTrigger value="refunds">Refunds</TabsTrigger>
          )}
        </TabsList>
        {(isAccountant || isAdmin) && (
          <TabsContent value="reports">
            <ReportsTab
              reportLoading={reportLoading}
              reportMonth={reportMonth}
              setReportMonth={setReportMonth}
              reportYear={reportYear}
              setReportYear={setReportYear}
              fetchReportData={fetchReportData}
              billed={billed}
              collected={collected}
              pendingVal={pendingVal}
              discountVal={discountVal}
              overdueVal={overdueVal}
              partialVal={partialVal}
              approvalPendingVal={approvalPendingVal}
              trendChartData={trendChartData}
              modeChartData={modeChartData}
              COLORS={COLORS}
            />
          </TabsContent>
        )}

        <TabsContent value="structures">
          <StructuresTab
            feeStructure={feeStructure}
            loading={feeStructuresLoading}
            viewLoadingId={viewLoadingId}
            handleCardClick={handleCardClick}
            isAccountant={isAccountant}
            isAdmin={isAdmin}
            setEditingStructure={setEditingStructure}
            setDeleteOpen={setDeleteOpen}
          />
        </TabsContent>

        <TabsContent value="student-fees">
          <StudentFeesTab
            sfStudentName={sfStudentName}
            setSfStudentName={setSfStudentName}
            sfStatus={sfStatus}
            setSfStatus={setSfStatus}
            sfBatch={sfBatch}
            setSfBatch={setSfBatch}
            sfDateFrom={sfDateFrom}
            setSfDateFrom={setSfDateFrom}
            sfDateTo={sfDateTo}
            setSfDateTo={setSfDateTo}
            batchesList={batchesList}
            filteredStudentFees={filteredStudentFees}
            students={students}
            feeStructure={feeStructure}
            handleViewOverview={handleViewOverview}
            onCreateInstallmentPlan={
              isAccountant || isAdmin
                ? (sf) => {
                    setCreateInstallmentPrefill({
                      studentId: String(sf.student),
                      studentFeeId: String(sf.id),
                    });
                    setCreateInstallmentOpen(true);
                  }
                : undefined
            }
            loading={studentFeesLoading}
          />
        </TabsContent>

        <TabsContent value="installments">
          <InstallmentsTab
            instStudentName={instStudentName}
            setInstStudentName={setInstStudentName}
            instStatus={instStatus}
            setInstStatus={setInstStatus}
            installments={installments}
            installmentsLoading={installmentsLoading}
            approveLoadingId={approveLoadingId}
            handleApproveRejectInstallment={handleApproveRejectInstallment}
            setRejectInstallment={setRejectInstallment}
            setViewingInstallment={setViewingInstallment}
            isSuperAdmin={isSuperAdmin}
            isAccountant={isAccountant}
            isAdmin={isAdmin}
          />
        </TabsContent>

        <TabsContent value="payments">
          <PaymentsTab
            payments={payments}
            paymentsLoading={paymentsLoading}
            setVerifyingPayment={(p, action) => {
              setVerifyingInitialAction(action);
              setVerifyingPayment(p);
            }}
            userRole={role}
            students={students}
            studentFees={studentFees}
            payStudentName={payStudentName}
            setPayStudentName={(val) => {
              setPayStudentName(val);
              setPayPage(1);
            }}
            payStatus={payStatus}
            setPayStatus={(val) => {
              setPayStatus(val);
              setPayPage(1);
            }}
            payMode={payMode}
            setPayMode={(val) => {
              setPayMode(val);
              setPayPage(1);
            }}
            payDateFrom={payDateFrom}
            setPayDateFrom={(val) => {
              setPayDateFrom(val);
              setPayPage(1);
            }}
            payDateTo={payDateTo}
            setPayDateTo={(val) => {
              setPayDateTo(val);
              setPayPage(1);
            }}
            payOrdering={payOrdering}
            setPayOrdering={(val) => {
              setPayOrdering(val);
              setPayPage(1);
            }}
            payPage={payPage}
            setPayPage={setPayPage}
            paymentsMeta={paymentsMeta}
            paymentsRefreshKey={paymentsRefreshKey}
          />
        </TabsContent>

        {(isAccountant || isAdmin) && (
          <TabsContent value="bank-accounts">
            <BankAccountsTab
              data={bankAccounts}
              onEdit={handleOpenEditBankAccount}
              onDelete={(account) => {
                setDeleteBankAccountOpen(account);
              }}
              loading={bankAccountsLoading}
              search={bankSearch}
              onSearchChange={setBankSearch}
              availableFilter={bankAvailableFilter}
              onAvailableFilterChange={setBankAvailableFilter}
              limitFilter={bankLimitFilter}
              onLimitFilterChange={setBankLimitFilter}
              activeFilter={bankActiveFilter}
              onActiveFilterChange={setBankActiveFilter}
              ordering={bankOrdering}
              onOrderingChange={setBankOrdering}
              onResetFilters={() => {
                clearPersistedFilters(bankFiltersKey);
                setBankSearch("");
                setDebouncedBankSearch("");
                setBankAvailableFilter("all");
                setBankLimitFilter("all");
                setBankActiveFilter("all");
                setBankOrdering("default");
              }}
            />
          </TabsContent>
        )}

        {(isAccountant || isAdmin) && (
          <TabsContent value="refunds">
            <RefundsTab
              refunds={refunds}
              refundsLoading={refundsLoading}
              onUpdateStatus={handleUpdateRefundStatus}
              students={students}
              payments={payments}
              refStudentName={refStudentName}
              setRefStudentName={setRefStudentName}
              refStatus={refStatus}
              setRefStatus={setRefStatus}
              isAccountant={isAccountant}
              isAdmin={isAdmin}
            />
          </TabsContent>
        )}
      </Tabs>

      <VerifyPaymentDialog
        open={!!verifyingPayment}
        onClose={() => {
          setVerifyingPayment(null);
          setVerifyingInitialAction(undefined);
        }}
        payment={verifyingPayment}
        onSubmit={handleVerifyPayment}
        loading={verifyPaymentLoading}
        userRole={role}
        bankAccounts={availableCreditBankAccounts}
        initialAction={verifyingInitialAction}
      />

      {/* Screenshot modal */}
      <Dialog open={!!screenshot} onOpenChange={(o) => !o && setScreenshot(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">Payment Screenshot</DialogTitle>
          </DialogHeader>
          {screenshot && <img src={screenshot} alt="screenshot" className="w-full rounded-lg" />}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!approve}
        onOpenChange={(o) => !o && setApprove(null)}
        title="Approve payment?"
        description={approve ? `${formatCurrency(approve.amount)} for ${approve.studentName}` : ""}
        confirmLabel="Approve"
        onConfirm={() => approve && approvePayment(approve)}
      />

      <RejectDialog
        txn={reject}
        onClose={() => setReject(null)}
        onSubmit={(reason) => reject && rejectPayment(reject, reason)}
      />

      <RefundDialog
        txn={refundOpen}
        onClose={() => setRefundOpen(null)}
        onApprove={(ref) => refundOpen && approveRefund(refundOpen, ref)}
      />

      <CashEntryDialog
        open={cashOpen}
        onClose={() => setCashOpen(false)}
        onSubmit={(data) => {
          setTxns((prev) => [
            {
              id: `RCP-2024-${String(prev.length + 1).padStart(3, "0")}`,
              studentId: data.studentId,
              studentName: DUMMY_STUDENTS.find((s) => s.id === data.studentId)?.name ?? "—",
              amount: data.amount,
              paymentMode: "cash",
              status: "verified",
              submittedBy: user?.name ?? "—",
              submittedAt: new Date().toISOString(),
              remarks: data.remarks,
            },
            ...prev,
          ]);
          toast.success("Cash entry submitted for Branch Manager approval.");
          setCashOpen(false);
        }}
      />

      <FeeStructureDialog
        open={createOpen || !!editingStructure}
        onClose={() => {
          setCreateOpen(false);
          setEditingStructure(null);
          setFsFieldErrors({});
        }}
        onSubmit={handleSaveFeeStructure}
        structure={editingStructure}
        courses={courses}
        loading={fsLoading}
        serverErrors={fsFieldErrors}
        onClearServerError={(field) =>
          setFsFieldErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
          })
        }
      />

      <ConfirmDialog
        open={!!deleteOpen}
        onOpenChange={(o) => !o && setDeleteOpen(null)}
        title="Delete Fee Structure?"
        description={
          deleteOpen
            ? `Are you sure you want to delete the fee structure "${deleteOpen.name}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={handleDeleteFeeStructure}
      />

      <ViewFeeStructureDialog
        open={!!viewingStructure}
        onClose={() => setViewingStructure(null)}
        structure={viewingStructure}
        canSyncSchoFee={isAdmin || isAccountant}
        onSynced={() => {
          if (viewingStructure?.id) handleCardClick(viewingStructure.id);
        }}
      />

      <AssignStudentFeeDialog
        open={assignFeeOpen}
        onClose={() => setAssignFeeOpen(false)}
        onSubmit={handleAssignStudentFee}
        students={students}
        feeStructures={feeStructure}
        loading={assignFeeLoading}
      />

      <ViewStudentFeeOverviewDialog
        open={overviewDialogOpen}
        onClose={() => setOverviewDialogOpen(false)}
        studentId={overviewStudentId}
        students={students}
        feeStructures={feeStructure}
        overviewData={overviewResponse}
        loading={overviewLoading}
      />

      <ViewInstallmentPlanDialog
        open={!!viewingInstallment}
        onClose={() => {
          setViewingInstallment(null);
          setInstallmentCreatedMessage(null);
        }}
        installment={viewingInstallment}
        message={installmentCreatedMessage}
        canCollectPayment={isAccountant || isAdmin}
        onGenerateRazorpayLink={handleGenerateInstallmentLink}
        onRecordOfflinePayment={(inst, item) => {
          const sfId = String(inst.student_fee?.id || inst.student_fee || "");
          const linkedSf = studentFees.find((sf) => String(sf.id) === sfId);
          const studId = String(inst.student?.id || inst.student || linkedSf?.student || "");
          setRecordPrefill({
            studentId: studId || undefined,
            studentFeeId: sfId || undefined,
            installmentItemId: item?.id ? String(item.id) : undefined,
          });
          setViewingInstallment(null);
          setAdminRecordPaymentOpen(true);
        }}
      />

      <RejectInstallmentDialog
        installment={rejectInstallment}
        onClose={() => setRejectInstallment(null)}
        onSubmit={handleRejectSubmit}
      />

      <RecordPaymentDialog
        open={adminRecordPaymentOpen}
        onClose={() => {
          setAdminRecordPaymentOpen(false);
          setRecordPrefill(null);
        }}
        onSubmit={(payload) => {
          handleRecordPayment(payload);
        }}
        studentFees={studentFees}
        installments={installments}
        students={students}
        bankAccounts={availableCreditBankAccounts}
        loading={recordPaymentLoading}
        initialStudentId={recordPrefill?.studentId}
        initialStudentFeeId={recordPrefill?.studentFeeId}
        initialInstallmentItemId={recordPrefill?.installmentItemId}
      />

      <BankAccountDialog
        open={bankAccountDialogOpen}
        onClose={() => {
          setBankAccountDialogOpen(false);
          setEditingBankAccount(null);
          setBankAccountFieldErrors({});
        }}
        onSubmit={handleSaveBankAccount}
        account={editingBankAccount}
        loading={bankAccountFormLoading}
        detailLoading={bankAccountDetailLoading}
        fieldErrors={bankAccountFieldErrors}
      />

      <ConfirmDialog
        open={!!deleteBankAccountOpen}
        onOpenChange={(o) => !o && setDeleteBankAccountOpen(null)}
        title="Delete Bank Account?"
        description={
          deleteBankAccountOpen
            ? `Are you sure you want to delete the bank account "${
                deleteBankAccountOpen.name &&
                deleteBankAccountOpen.bank_name &&
                deleteBankAccountOpen.name.trim().toLowerCase() !==
                  deleteBankAccountOpen.bank_name.trim().toLowerCase()
                  ? `${deleteBankAccountOpen.bank_name} - ${deleteBankAccountOpen.name}`
                  : deleteBankAccountOpen.name || deleteBankAccountOpen.bank_name
              }"? This action cannot be undone.`
            : ""
        }
        confirmLabel={deleteBankAccountLoading ? "Deleting..." : "Delete"}
        onConfirm={handleDeleteBankAccount}
      />

      <CreateRefundDialog
        open={createRefundOpen}
        onClose={() => setCreateRefundOpen(false)}
        onSubmit={handleCreateRefund}
        payments={payments}
        students={students}
        loading={createRefundLoading}
      />

      <CreateInstallmentDialog
        open={createInstallmentOpen}
        onClose={() => {
          setCreateInstallmentOpen(false);
          setCreateInstallmentPrefill(null);
        }}
        onSubmit={handleCreateInstallmentPlan}
        students={students}
        studentFees={studentFees}
        feeStructure={feeStructure}
        loading={createInstallmentLoading}
        initialStudentId={createInstallmentPrefill?.studentId}
        initialStudentFeeId={createInstallmentPrefill?.studentFeeId}
      />

      <RazorpayLinkDialog
        open={razorpayLinkOpen}
        onClose={() => setRazorpayLinkOpen(false)}
      />
    </div>
  );
}

/* --- Sub views --- */
function StudentFeesView({
  studentFees,
  installments,
  installmentsEnabled = false,
  uploadOpen,
  setUploadOpen,
  studentDetail,
  studentDetailLoading,
  feeStructures,
  onSubmitPayment,
  paymentHistory,
  paymentHistoryLoading,
  bankAccounts = [],
  selectedLinkedStudentId,
  setSelectedLinkedStudentId,
  linkedStudents,
  students,
  refunds = [],
  summary = null,
  remainingFeeOptions = null,
  isFullyPaid = false,
  admissionNumber = null,
  onRefreshFees,
  onGenerateRazorpayLink,
}: {
  studentFees: any[];
  installments: any[];
  installmentsEnabled?: boolean;
  uploadOpen: boolean;
  setUploadOpen: (b: boolean) => void;
  studentDetail: any;
  studentDetailLoading: boolean;
  feeStructures: FeesStructure[];
  onSubmitPayment: (payload: any) => void;
  paymentHistory: any[];
  paymentHistoryLoading: boolean;
  bankAccounts?: any[];
  selectedLinkedStudentId: string | null;
  setSelectedLinkedStudentId: (id: string) => void;
  linkedStudents: string[];
  students: any[];
  refunds?: any[];
  summary?: any;
  remainingFeeOptions?: any;
  isFullyPaid?: boolean;
  admissionNumber?: string | null;
  onRefreshFees?: () => void;
  onGenerateRazorpayLink?: (
    studentFeeId: string,
    installmentItemId: string,
  ) => Promise<{ short_url?: string } | null>;
}) {
  const toast = useToast();
  const { user } = useAuth();
  const [payRemainingOpen, setPayRemainingOpen] = useState(false);
  const [payingItemId, setPayingItemId] = useState<string | null>(null);
  const [itemPayLinks, setItemPayLinks] = useState<Record<string, string>>({});
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);
  const [studentOfflinePrefill, setStudentOfflinePrefill] = useState<{
    studentFeeId?: string;
    installmentItemId?: string;
  } | null>(null);

  // Derive student info from real API data, fallback to dummy if not loaded yet
  const studentName = studentDetail?.full_name || user?.name || "Loading...";
  const studentId = studentDetail?.id || selectedLinkedStudentId || user?.linked_students?.[0] || user?.id || "";
  const courseName = studentDetail?.course_name || studentDetail?.course || "";
  const batchName = studentDetail?.current_batch_name || studentDetail?.batch_name || "";

  // Use summary from my-fees API if available, otherwise calculate from studentFees
  const totalFee = summary ? Number(summary.total_billed || 0) : studentFees.reduce((sum, sf) => sum + Number(sf.total_amount || 0), 0);
  const totalDiscount = summary ? Number(summary.total_discount || 0) : studentFees.reduce((sum, sf) => sum + Number(sf.discount || 0), 0);
  const paidAmount = summary ? Number(summary.total_paid || 0) : studentFees.reduce((sum, sf) => sum + Number(sf.amount_paid || 0), 0);
  const outstanding = summary ? Number(summary.total_due || 0) : studentFees.reduce((sum, sf) => sum + Number(sf.amount_due || 0), 0);
  const isSettled = isFullyPaid || (outstanding <= 0 && paidAmount > 0);

  if (studentDetailLoading) {
    return <StudentDetailSkeleton />;
  }

  return (
    <div>
      <PageHeader
        title="My Fees"
        subtitle={`Account: ${studentName}${admissionNumber ? ` • Adm #${admissionNumber}` : ""}`}
        actions={
          <div className="flex gap-2 items-center">
            {linkedStudents.length > 1 && (
              <Select value={selectedLinkedStudentId || ""} onValueChange={setSelectedLinkedStudentId}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select Student" />
                </SelectTrigger>
                <SelectContent>
                  {linkedStudents.map((id) => {
                    const stu = students.find((s) => s.id === id);
                    return (
                      <SelectItem key={id} value={id}>
                        {stu ? stu.full_name || stu.first_name : `Student (${id.slice(0, 4)})`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
            {/* Button 1: Pay Remaining Balance */}
            {/* {!isSettled && (
              <Button
                onClick={() => setPayRemainingOpen(true)}
                className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 font-semibold shadow-xs"
              >
                <Wallet className="w-4 h-4" /> Pay Remaining Balance
              </Button>
            )} */}
            {isSettled && (
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1.5 py-1 px-3 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Fully Paid
              </Badge>
            )}
          </div>
        }
      />

      {/* ─── Celebratory Fully Paid Banner ─────────────────────────── */}
      {isSettled && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 mb-4 flex items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-300 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h4 className="font-heading font-bold text-sm text-emerald-950">
                Course Fees Fully Settled
              </h4>
              <p className="text-xs text-emerald-800/80">
                All course fees have been completely cleared. Your financial standing is in good standing.
              </p>
            </div>
          </div>
          <Badge className="bg-emerald-600 text-white text-xs font-semibold px-3 py-1">
            Paid in Full
          </Badge>
        </motion.div>
      )}

      {/* ─── My Fee Summary Card ────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-sidebar text-white p-5 mb-4 relative overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs uppercase tracking-wider opacity-80 font-semibold">My Fee Summary</p>
              {admissionNumber && (
                <span className="text-[11px] font-mono bg-white/10 px-2 py-0.5 rounded text-white/90">
                  {admissionNumber}
                </span>
              )}
            </div>
            {courseName && (
              <p className="text-xs opacity-75 mt-0.5">
                {courseName}
                {batchName ? ` — ${batchName}` : ""}
              </p>
            )}
          </div>
          {/* Button 3: Pay Remaining Fee */}
          {/* {!isSettled && (
            <Button
              size="sm"
              onClick={() => setPayRemainingOpen(true)}
              className="bg-primary hover:bg-primary-dark text-white font-semibold text-xs h-8 px-3 gap-1.5 shadow-sm self-start sm:self-auto"
            >
              <Wallet className="w-3.5 h-3.5" /> Pay Remaining Fee ({formatCurrency(outstanding)})
            </Button>
          )} */}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
          <div>
            <p className="text-xs opacity-80">Total Billed</p>
            <p className="text-xl font-heading font-bold">{formatCurrency(totalFee)}</p>
          </div>
          {totalDiscount > 0 ? (
            <div>
              <p className="text-xs opacity-80">Discount</p>
              <p className="text-xl font-heading font-bold text-green-400">
                -{formatCurrency(totalDiscount)}
              </p>
            </div>
          ) : (
            <div>
              <p className="text-xs opacity-80">Fee Mode</p>
              <p className="text-sm font-semibold capitalize mt-1">
                {studentDetail?.payment_type?.replace("_", " ") || "Full Package"}
              </p>
            </div>
          )}
          <div>
            <p className="text-xs opacity-80">Total Paid</p>
            <p className="text-xl font-heading font-bold text-primary">
              {formatCurrency(paidAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs opacity-80">Remaining Balance</p>
            <p
              className={`text-xl font-heading font-bold ${
                isSettled ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {formatCurrency(outstanding > 0 ? outstanding : 0)}
            </p>
          </div>
        </div>
      </motion.div>

      {/* My Fee Allocations */}
      {studentFees.length > 0 && (
        <div className="mb-4">
          <h3 className="font-heading font-semibold mb-2">My Fee Allocations</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {studentFees.map((sf: any) => (
              <motion.div
                key={sf.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-card border border-border p-4"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-heading font-semibold text-sm">
                      {sf.fee_name || sf.id}
                    </h4>
                    {(sf.course_name || sf.batch_name) && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {sf.course_name}{sf.batch_name ? ` — ${sf.batch_name}` : ""}
                      </p>
                    )}
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-semibold border capitalize",
                      sf.status === "paid"
                        ? "bg-green-500/10 text-green-500 border-green-500/20"
                        : sf.status === "partially_paid" || sf.status === "partial"
                          ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                          : sf.status === "approval_pending"
                            ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                            : "bg-red-500/10 text-red-500 border-red-500/20",
                    )}
                  >
                    {sf.status_display || sf.status?.replace(/_/g, " ") || "unpaid"}
                  </span>
                </div>
                <div className="mt-3 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Fee</span>
                    <span className="font-medium">{formatCurrency(Number(sf.total_amount))}</span>
                  </div>
                  {Number(sf.discount) > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-{formatCurrency(Number(sf.discount))}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paid Amount</span>
                    <span className="font-medium text-primary">
                      {formatCurrency(Number(sf.amount_paid))}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-1 mt-1">
                    <span className="text-muted-foreground font-medium">Due Amount</span>
                    <span className="font-semibold text-destructive">
                      {formatCurrency(Number(sf.amount_due))}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
                    <span>Due Date</span>
                    <span>{sf.due_date ? formatDate(sf.due_date) : "—"}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Installment Plans */}
      {installmentsEnabled &&
        installments &&
        installments.length > 0 && (
        <div className="mb-4">
          <h3 className="font-heading font-semibold mb-2 mt-6">Installment Plans</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {installments.map((inst: any) => {
              const instStudentFeeId = String(inst.student_fee?.id || inst.student_fee || "");
              const instStatus = String(inst.status || "").toLowerCase();
              const isInstApproved = instStatus === "approved";
              return (
              <motion.div
                key={inst.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-card border border-border p-4"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-heading font-semibold text-sm">
                      {inst.installment_months
                        ? `${inst.installment_months}-Month Installment Plan`
                        : inst.student_name || "Installment Plan"}
                    </h4>
                    {(inst.total_amount_after_installment || inst.per_installment_amount) && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {inst.per_installment_amount
                          ? `${formatCurrency(Number(inst.per_installment_amount))} / inst.`
                          : ""}
                        {inst.charge_percentage
                          ? ` (+${Number(inst.charge_percentage).toFixed(2)}%)`
                          : ""}
                        {inst.total_amount_after_installment
                          ? ` · Total ${formatCurrency(Number(inst.total_amount_after_installment))}`
                          : ""}
                      </p>
                    )}
                    {Number(inst.token_deducted || 0) > 0 && (
                      <p className="text-[11px] text-emerald-600 font-medium">
                        Token Deducted: -{formatCurrency(Number(inst.token_deducted))}
                      </p>
                    )}
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-semibold border capitalize",
                      instStatus === "approved" || instStatus === "completed"
                        ? "bg-green-500/10 text-green-500 border-green-500/20"
                        : instStatus === "rejected"
                          ? "bg-red-500/10 text-red-500 border-red-500/20"
                          : "bg-amber-500/10 text-amber-500 border-amber-500/20",
                    )}
                  >
                    {inst.status_display || inst.status?.replace(/_/g, " ") || "pending"}
                  </span>
                </div>
                {inst.items && inst.items.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {inst.items.map((item: any, idx: number) => {
                      const generatedUrl = itemPayLinks[item.id];
                      const isGenerating = payingItemId === item.id;
                      return (
                      <div key={item.id || idx} className="bg-muted/30 rounded-lg px-3 py-2 space-y-1.5">
                        <div className="flex justify-between items-center text-sm gap-2">
                          <div>
                            <span className="text-muted-foreground font-medium">Installment {idx + 1}</span>
                            <span className="text-xs text-muted-foreground ml-2">
                              Due: {item.due_date ? formatDate(item.due_date) : "—"}
                            </span>
                            {Number(item.token_deducted || 0) > 0 && (
                              <span className="block text-[10px] text-emerald-600">
                                Gross {formatCurrency(Number(item.original_amount ?? item.amount))} − Token{" "}
                                {formatCurrency(Number(item.token_deducted))}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{formatCurrency(Number(item.amount))}</span>
                            {item.is_paid ? (
                              <CheckCircle2 className="w-4 h-4 text-green-500" />
                            ) : (
                              <Clock className="w-4 h-4 text-amber-500" />
                            )}
                          </div>
                        </div>
                        {!item.is_paid && isInstApproved && (
                          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-border/50">
                            {onGenerateRazorpayLink && instStudentFeeId && (
                              <Button
                                type="button"
                                size="sm"
                                variant="default"
                                className="h-7 px-2.5 text-[11px] gap-1"
                                disabled={isGenerating}
                                onClick={async () => {
                                  setPayingItemId(item.id);
                                  try {
                                    const res = await onGenerateRazorpayLink(instStudentFeeId, item.id);
                                    if (res?.short_url) {
                                      setItemPayLinks((prev) => ({ ...prev, [item.id]: res.short_url! }));
                                      window.open(res.short_url, "_blank");
                                    }
                                  } finally {
                                    setPayingItemId(null);
                                  }
                                }}
                              >
                                {isGenerating ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Link2 className="w-3 h-3" />
                                )}
                                Pay Online (Razorpay)
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[11px] gap-1"
                              onClick={() => {
                                setStudentOfflinePrefill({
                                  studentFeeId: instStudentFeeId || undefined,
                                  installmentItemId: item.id,
                                });
                                setUploadOpen(true);
                              }}
                            >
                              <Wallet className="w-3 h-3" />
                              Pay Offline
                            </Button>
                          </div>
                        )}
                        {generatedUrl && !item.is_paid && (
                          <div className="flex items-center justify-between gap-2 bg-background border border-border rounded-md px-2 py-1 text-[11px]">
                            <a
                              href={generatedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary font-medium hover:underline inline-flex items-center gap-1 truncate"
                            >
                              {generatedUrl}
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                            <button
                              type="button"
                              className="text-muted-foreground hover:text-foreground shrink-0"
                              onClick={() => {
                                navigator.clipboard.writeText(generatedUrl);
                                setCopiedItemId(item.id);
                                toast.success("Payment link copied.");
                                setTimeout(() => setCopiedItemId(null), 2000);
                              }}
                              title="Copy link"
                            >
                              {copiedItemId === item.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                      );
                    })}
                  </div>
                )}
                {inst.rejection_reason && (
                  <p className="text-xs text-red-500 mt-2">Reason: {inst.rejection_reason}</p>
                )}
                <p className="text-xs text-muted-foreground mt-2">
                  Created: {formatDate(inst.created_at)}
                </p>
              </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Payment History */}
      <h3 className="font-heading font-semibold mb-2 mt-6">Payment History</h3>
      {paymentHistoryLoading ? (
        <FeeTableSkeleton columns={6} rows={3} hasFilter={false} />
      ) : paymentHistory.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground bg-muted/10 border border-dashed rounded-xl">
          No payments recorded yet.
        </div>
      ) : (
        <PaymentsHistoryTable data={paymentHistory} studentFees={studentFees} />
      )}

      {/* Refunds Section */}
      {refunds.length > 0 && (
        <div className="mb-4">
          <h3 className="font-heading font-semibold mb-2 mt-6">Refunds</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {refunds.map((ref: any) => (
              <motion.div
                key={ref.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-card border border-border p-4"
              >
                <div className="flex justify-between items-start">
                  <span className="font-medium text-sm">{formatCurrency(Number(ref.amount))}</span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-semibold border capitalize",
                      ref.status === "completed"
                        ? "bg-green-500/10 text-green-500 border-green-500/20"
                        : ref.status === "rejected"
                          ? "bg-red-500/10 text-red-500 border-red-500/20"
                          : "bg-amber-500/10 text-amber-500 border-amber-500/20",
                    )}
                  >
                    {ref.status_display || ref.status?.replace(/_/g, " ") || "pending"}
                  </span>
                </div>
                {ref.reason && (
                  <p className="text-xs text-muted-foreground mt-1">Reason: {ref.reason}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDate(ref.created_at)}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Student Pay Remaining Balance Dialog */}
      <StudentPayRemainingFeeDialog
        open={payRemainingOpen}
        onClose={() => setPayRemainingOpen(false)}
        amountDue={outstanding}
        remainingFeeOptions={remainingFeeOptions}
        bankAccounts={availableCreditBankAccounts}
        onSuccess={() => onRefreshFees && onRefreshFees()}
      />

      {/* Offline Record Payment Dialog (Fallback) */}
      <RecordPaymentDialog
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false);
          setStudentOfflinePrefill(null);
        }}
        onSubmit={onSubmitPayment}
        studentFees={studentFees}
        installments={installments}
        studentId={studentId}
        bankAccounts={bankAccounts}
        loading={false}
        initialStudentFeeId={studentOfflinePrefill?.studentFeeId}
        initialInstallmentItemId={studentOfflinePrefill?.installmentItemId}
      />
    </div>
  );
}

function PaymentsTable({
  data,
  onVerify,
  loading,
  students,
  studentFees,
}: {
  data: any[];
  onVerify: (payment: any) => void;
  loading: boolean;
  students: any[];
  studentFees: any[];
}) {
  const cols: DataTableColumn<any>[] = [
    {
      key: "receipt_number",
      header: "Receipt #",
      className: "font-mono text-xs font-semibold",
      render: (r) => r.receipt_number || "—",
    },
    {
      key: "student",
      header: "Student",
      render: (r) => {
        if (r.student_name) return r.student_name;
        const student = students.find((s) => s.id === r.student);
        return student ? student.full_name : r.student;
      },
    },
    {
      key: "student_fee",
      header: "Fee Allocation",
      render: (r) => {
        const fee = studentFees.find((f) => f.id === r.student_fee);
        return fee ? fee.fee_structure_name || fee.name || "-" : "-";
      },
    },
    {
      key: "amount",
      header: "Amount",
      render: (r) => formatCurrency(Number(r.amount)),
    },
    {
      key: "payment_mode",
      header: "Mode",
      render: (r) => (
        <span className="uppercase text-xs font-semibold">{r.payment_mode?.replace("_", " ")}</span>
      ),
    },
    {
      key: "transaction_ref",
      header: "Txn Ref",
      render: (r) => <span className="font-mono text-xs">{r.transaction_ref || "—"}</span>,
    },
    {
      key: "payment_date",
      header: "Payment Date",
      render: (r) => formatDate(r.payment_date),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const statusColors: Record<string, string> = {
          pending_verification: "bg-amber-500/10 text-amber-500 border-amber-500/20",
          verified: "bg-green-500/10 text-green-500 border-green-500/20",
          rejected: "bg-red-500/10 text-red-500 border-red-500/20",
        };
        const label = r.status === "pending_verification" ? "Pending Verification" : r.status;
        return (
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-xs font-semibold border capitalize whitespace-nowrap",
              statusColors[r.status] || "bg-muted text-muted-foreground border-muted-foreground/20",
            )}
          >
            {label?.replace("_", " ")}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => {
        const canVerify = r.status === "pending_verification";
        return (
          <div className="flex" onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => onVerify(r)}
                  className="text-primary hover:bg-primary/10 cursor-pointer font-medium"
                >
                  Verify Payment
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return <DataTable columns={cols} data={data} loading={loading} onRowClick={(row) => onVerify(row)} />;
}

function PaymentsHistoryTable({ data, studentFees }: { data: any[]; studentFees: StudentFee[] }) {
  const cols: DataTableColumn<any>[] = [
    {
      key: "receipt_number",
      header: "Receipt #",
      className: "font-mono text-xs font-semibold",
      render: (r) => r.receipt_number || "—",
    },
    {
      key: "payment_label",
      header: "Payment Type",
      render: (r) => {
        const label = r.payment_label || r.payment_type_display || r.payment_type || "Payment";
        return (
          <div className="flex flex-col">
            <span className="font-semibold text-xs text-foreground">{label}</span>
            {r.transaction_ref && (
              <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[130px]">
                Ref: {r.transaction_ref}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "amount",
      header: "Amount",
      render: (r) => (
        <span className="font-semibold font-mono text-xs text-foreground">
          {formatCurrency(Number(r.amount))}
        </span>
      ),
    },
    {
      key: "payment_mode",
      header: "Mode",
      render: (r) => {
        const mode = r.payment_mode_display || r.payment_mode || "—";
        return (
          <span className="text-xs font-medium capitalize">
            {mode.replace("_", " ")}
          </span>
        );
      },
    },
    {
      key: "payment_date",
      header: "Date",
      render: (r) => (r.payment_date ? formatDate(r.payment_date) : "—"),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const statusColors: Record<string, string> = {
          verified: "bg-green-500/10 text-green-600 border-green-500/20",
          paid: "bg-green-500/10 text-green-600 border-green-500/20",
          approval_pending: "bg-amber-500/10 text-amber-600 border-amber-500/20",
          pending_verification: "bg-amber-500/10 text-amber-600 border-amber-500/20",
          level_1_approved: "bg-blue-500/10 text-blue-600 border-blue-500/20",
          rejected: "bg-red-500/10 text-red-500 border-red-500/20",
        };
        const label = r.status_display || r.status?.replace(/_/g, " ") || "Pending";
        return (
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-xs font-semibold border capitalize whitespace-nowrap",
              statusColors[r.status] || "bg-muted text-muted-foreground border-muted-foreground/20",
            )}
          >
            {label}
          </span>
        );
      },
    },
    {
      key: "payment_proof",
      header: "Proof",
      render: (r) => {
        const proofUrl = r.payment_proof_url || r.payment_proof || r.payment_document;
        if (proofUrl) {
          return (
            <a
              href={proofUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <Eye className="w-3.5 h-3.5" />
              View
            </a>
          );
        }
        return <span className="text-xs text-muted-foreground">—</span>;
      },
    },
  ];

  return <DataTable columns={cols} data={data} />;
}

type RazorpayLinkField =
  | "amount"
  | "reference_id"
  | "customer_name"
  | "customer_email"
  | "customer_contact"
  | "description"
  | "bank_name"
  | "account_number"
  | "ifsc";

function RazorpayLinkDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dispatch = useDispatch<any>();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [description, setDescription] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<RazorpayLinkField>>({});

  const clearError = (field: RazorpayLinkField) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  useEffect(() => {
    if (open) {
      setGeneratedLink(null);
      setAmount("");
      setReferenceId("");
      setCustomerName("");
      setCustomerEmail("");
      setCustomerContact("");
      setDescription("");
      setBankName("");
      setAccountNumber("");
      setIfsc("");
      setFieldErrors({});
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedAcc = accountNumber.trim();
    const accErr =
      trimmedAcc &&
      trimmedAcc.toUpperCase() !== "NA" &&
      trimmedAcc.toUpperCase() !== "N/A" &&
      trimmedAcc.length < 6
        ? "Account number must be at least 6 characters."
        : undefined;

    const errors = cleanErrors<RazorpayLinkField>({
      amount: validatePositiveNumber(amount, true, "Amount"),
      reference_id: validateRequired(referenceId, "Reference ID"),
      customer_name: validateRequired(customerName, "Customer name"),
      customer_email: validateEmail(customerEmail, true, "Customer email"),
      customer_contact: validatePhone(customerContact, true, "Customer contact"),
      description: validateRequired(description, "Description"),
      account_number: accErr,
      ifsc: validateIfsc(ifsc, false, true),
    });

    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before submitting.");
      return;
    }

    setFieldErrors({});
    const payload = {
      amount: Number(amount),
      reference_id: referenceId.trim(),
      customer_name: customerName.trim(),
      customer_email: customerEmail.trim(),
      customer_contact: customerContact.trim(),
      description: description.trim(),
      bank_account_data: {
        account_number: trimmedAcc,
        name: bankName.trim(),
        ifsc: ifsc.trim().toUpperCase(),
      },
    };

    setLoading(true);
    dispatch({
      type: feesActions.GENERATE_RAZORPAY_LINK,
      method: "POST",
      endPoint: "/api/v1/razorpay/generate-direct-link/",
      body: payload,
      auth: true,
      getResponse: (res: any) => {
        setLoading(false);
        toast.success(res?.message || "Payment link generated successfully.");
        if (res?.data?.short_url || res?.short_url) {
          setGeneratedLink(res?.data?.short_url || res?.short_url);
        } else {
          onClose();
        }
      },
      getError: (err: any) => {
        setLoading(false);
        const msg =
          err?.response?.data?.message || err?.message || "Failed to generate payment link";
        toast.error(msg);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !loading && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Generate Razorpay Payment Link</DialogTitle>
          <DialogDescription>
            Create a direct payment link with specific customer and bank account details.
          </DialogDescription>
        </DialogHeader>

        {generatedLink ? (
          <div className="space-y-4 py-4">
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-sm text-green-700 font-medium mb-2">Link Generated Successfully!</p>
              <a href={generatedLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all font-mono text-sm">
                {generatedLink}
              </a>
            </div>
            <DialogFooter>
              <Button onClick={() => { setGeneratedLink(null); onClose(); }}>Close</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Amount *</Label>
                <Input
                  name="amount"
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    setAmount(sanitizeDecimal(e.target.value));
                    clearError("amount");
                  }}
                  placeholder="e.g. 5000"
                  className={errorInputClass(Boolean(fieldErrors.amount))}
                />
                <FieldError message={fieldErrors.amount} />
              </div>
              <div className="space-y-1.5">
                <Label>Reference ID *</Label>
                <Input
                  name="reference_id"
                  value={referenceId}
                  maxLength={100}
                  onChange={(e) => {
                    setReferenceId(e.target.value);
                    clearError("reference_id");
                  }}
                  placeholder="YOUR_CUSTOM_ID_123"
                  className={errorInputClass(Boolean(fieldErrors.reference_id))}
                />
                <FieldError message={fieldErrors.reference_id} />
              </div>
              <div className="space-y-1.5">
                <Label>Customer Name *</Label>
                <Input
                  name="customer_name"
                  value={customerName}
                  maxLength={120}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    clearError("customer_name");
                  }}
                  placeholder="John Doe"
                  className={errorInputClass(Boolean(fieldErrors.customer_name))}
                />
                <FieldError message={fieldErrors.customer_name} />
              </div>
              <div className="space-y-1.5">
                <Label>Customer Email *</Label>
                <Input
                  name="customer_email"
                  type="email"
                  value={customerEmail}
                  maxLength={150}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    clearError("customer_email");
                  }}
                  placeholder="john@example.com"
                  className={errorInputClass(Boolean(fieldErrors.customer_email))}
                />
                <FieldError message={fieldErrors.customer_email} />
              </div>
              <div className="space-y-1.5">
                <Label>Customer Contact *</Label>
                <Input
                  name="customer_contact"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={customerContact}
                  onChange={(e) => {
                    setCustomerContact(sanitizePhone(e.target.value));
                    clearError("customer_contact");
                  }}
                  placeholder="9876543210"
                  className={errorInputClass(Boolean(fieldErrors.customer_contact))}
                />
                <FieldError message={fieldErrors.customer_contact} />
              </div>
              <div className="space-y-1.5">
                <Label>Description *</Label>
                <Input
                  name="description"
                  value={description}
                  maxLength={250}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clearError("description");
                  }}
                  placeholder="Custom Fee Payment"
                  className={errorInputClass(Boolean(fieldErrors.description))}
                />
                <FieldError message={fieldErrors.description} />
              </div>
            </div>

            <div className="border-t pt-4 mt-2">
              <h4 className="font-medium text-sm mb-3">Bank Account Data</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Bank Name</Label>
                  <Input
                    name="bank_name"
                    value={bankName}
                    maxLength={120}
                    onChange={(e) => {
                      setBankName(e.target.value);
                      clearError("bank_name");
                    }}
                    placeholder="John's Bank"
                    className={errorInputClass(Boolean(fieldErrors.bank_name))}
                  />
                  <FieldError message={fieldErrors.bank_name} />
                </div>
                <div className="space-y-1.5">
                  <Label>Account Number</Label>
                  <Input
                    name="account_number"
                    value={accountNumber}
                    maxLength={30}
                    onChange={(e) => {
                      setAccountNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 30));
                      clearError("account_number");
                    }}
                    placeholder="1234567890"
                    className={errorInputClass(Boolean(fieldErrors.account_number), "font-mono")}
                  />
                  <FieldError message={fieldErrors.account_number} />
                </div>
                <div className="space-y-1.5">
                  <Label>IFSC Code</Label>
                  <Input
                    name="ifsc"
                    value={ifsc}
                    maxLength={11}
                    onChange={(e) => {
                      setIfsc(sanitizeIfsc(e.target.value));
                      clearError("ifsc");
                    }}
                    placeholder="HDFC0001234"
                    className={errorInputClass(Boolean(fieldErrors.ifsc), "uppercase font-mono")}
                  />
                  <FieldError message={fieldErrors.ifsc} />
                </div>
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Generating..." : "Generate Link"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
