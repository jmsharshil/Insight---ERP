/**
 * Centralized API endpoint definitions.
 * Usage:
 *   import { API } from "@/service/api";
 *   endPoint: API.DROPDOWNS.PUBLIC("roles")
 *   endPoint: API.DROPDOWNS.AUTH("branches")
 */

/* ─── Base paths ─────────────────────────────────────────────── */

const DROPDOWN_PUBLIC_BASE = "/api/v1/dropdowns/public";
const DROPDOWN_AUTH_BASE = "/api/v1/dropdowns/auth";

/* ─── Helpers ────────────────────────────────────────────────── */

/** Build a dropdown URL, e.g. `/api/v1/dropdowns/public/` */
const buildDropdownUrl = (base: string, params?: Record<string, string>) => {
  const url = `${base}/`;
  if (!params || Object.keys(params).length === 0) return url;
  const qs = new URLSearchParams(params).toString();
  return `${url}?${qs}`;
};

/* ─── Exported API map ───────────────────────────────────────── */

export const API = {
  /** Dropdown endpoints — the most commonly reused APIs */
  DROPDOWNS: {
    /**
     * Public dropdown (no auth required). Returns all public dropdowns.
     * @param params - Optional query params
     */
    PUBLIC: (params?: Record<string, string>) => buildDropdownUrl(DROPDOWN_PUBLIC_BASE, params),

    /**
     * Authenticated dropdown (requires Bearer token). Returns all auth dropdowns.
     * @param params - Optional query params
     */
    AUTH: (params?: Record<string, string>) => buildDropdownUrl(DROPDOWN_AUTH_BASE, params),
  },

  /** Auth endpoints */
  AUTH: {
    LOGIN: "/api/auth/login/",
    LOGOUT: "/api/auth/logout/",
    SET_PASSWORD: "/api/auth/set-password/",
    FCM_WEB_REGISTER: "/api/auth/fcm-token/web/",
    FCM_WEB_UNREGISTER: "/api/auth/fcm-token/web/unregister/",
  },

  /** User management endpoints */
  USERS: {
    LIST: "/api/auth/users/",
    DETAIL: (id: string) => `/api/auth/users/${id}/`,
  },

  /** Leads endpoints */
  LEADS: {
    CREATE: "/api/v1/leads/",
    LIST: "/api/v1/leads/",
    GET: (id: string | number) => `/api/v1/leads/${id}/`,
    STATUS: (id: string | number) => `/api/v1/leads/${id}/status/`,
    ASSIGN: (id: string | number) => `/api/v1/leads/${id}/assign/`,
    REASSIGN: (id: string | number) => `/api/v1/leads/${id}/reassign/`,
    TRANSFER_REQUESTS: "/api/v1/leads/transfer-requests/",
    TRANSFER_REQUEST_REVIEW: (id: string | number) => `/api/v1/leads/transfer-requests/${id}/review/`,
    SCHOLARSHIP_CRITERIA: "/api/v1/leads/scholarships/criteria/",
    SCHOLARSHIPS: "/api/v1/leads/scholarships/",
    SCHOLARSHIP_DETAIL: (id: string | number) => `/api/v1/leads/scholarships/${id}/`,
    SCHOLARSHIP_APPROVE: (id: string | number) => `/api/v1/leads/scholarships/${id}/approve/`,
    SCHOLARSHIP_REJECT: (id: string | number) => `/api/v1/leads/scholarships/${id}/reject/`,
  },

  /** Admissions endpoints */
  ADMISSIONS: {
    CREATE: "/api/v1/admissions/",
    LIST: "/api/v1/admissions/",
    GET: (id: string | number) => `/api/v1/admissions/${id}/`,
    SUBMIT: (id: string | number) => `/api/v1/admissions/${id}/`,
    SETUP: (id: string | number) => `/api/v1/admissions/${id}/setup/`,
    APPROVE: (id: string | number) => `/api/v1/admissions/${id}/approve/`,
    REJECT: (id: string | number) => `/api/v1/admissions/${id}/reject/`,
    PAYMENT_UPLOAD: (id: string | number) => `/api/v1/admissions/${id}/payment/`,
  },

  /** Students endpoints */
  STUDENTS: {
    LIST: "/api/v1/students/",
    GET: (id: string | number) => `/api/v1/students/${id}/`,
    UPDATE: (id: string | number) => `/api/v1/students/${id}/`,
    TOPPER: (id: string | number) => `/api/v1/students/${id}/topper/`,
    TOPPERS: "/api/v1/students/toppers/",
    TOPPERS_BATCH_WISE: "/api/v1/students/toppers/batch-wise/",
  },

  /** Courses endpoints */
  COURSES: {
    LIST: "/api/v1/courses/",
    CREATE: "/api/v1/courses/",
    DETAIL: (id: string | number) => `/api/v1/courses/${id}/`,
    UPDATE: (id: string | number) => `/api/v1/courses/${id}/`,
    DELETE: (id: string | number) => `/api/v1/courses/${id}/`,
    LEVELS: {
      LIST: (courseId: string | number) => `/api/v1/courses/${courseId}/levels/`,
      CREATE: (courseId: string | number) => `/api/v1/courses/${courseId}/levels/`,
      DETAIL: (courseId: string | number, levelId: string | number) =>
        `/api/v1/courses/${courseId}/levels/${levelId}/`,
      UPDATE: (courseId: string | number, levelId: string | number) =>
        `/api/v1/courses/${courseId}/levels/${levelId}/`,
      DELETE: (courseId: string | number, levelId: string | number) =>
        `/api/v1/courses/${courseId}/levels/${levelId}/`,
      SYLLABUSES: {
        LIST: (courseId: string | number, levelId: string | number) =>
          `/api/v1/courses/${courseId}/levels/${levelId}/syllabuses/`,
        CREATE: (courseId: string | number, levelId: string | number) =>
          `/api/v1/courses/${courseId}/levels/${levelId}/syllabuses/`,
        DETAIL: (courseId: string | number, levelId: string | number, syllabusId: string | number) =>
          `/api/v1/courses/${courseId}/levels/${levelId}/syllabuses/${syllabusId}/`,
        UPDATE: (courseId: string | number, levelId: string | number, syllabusId: string | number) =>
          `/api/v1/courses/${courseId}/levels/${levelId}/syllabuses/${syllabusId}/`,
        DELETE: (courseId: string | number, levelId: string | number, syllabusId: string | number) =>
          `/api/v1/courses/${courseId}/levels/${levelId}/syllabuses/${syllabusId}/`,
      },
    },
  },

  /** Syllabus & Module endpoints */
  SYLLABUSES: {
    DETAIL: (syllabusId: string | number) => `/api/v1/syllabuses/${syllabusId}/`,
    MODULES: {
      LIST: (syllabusId: string | number) => `/api/v1/syllabuses/${syllabusId}/modules/`,
      CREATE: (syllabusId: string | number) => `/api/v1/syllabuses/${syllabusId}/modules/`,
      DETAIL: (syllabusId: string | number, moduleId: string | number) =>
        `/api/v1/syllabuses/${syllabusId}/modules/${moduleId}/`,
      UPDATE: (syllabusId: string | number, moduleId: string | number) =>
        `/api/v1/syllabuses/${syllabusId}/modules/${moduleId}/`,
      DELETE: (syllabusId: string | number, moduleId: string | number) =>
        `/api/v1/syllabuses/${syllabusId}/modules/${moduleId}/`,
      CHAPTERS: {
        LIST: (syllabusId: string | number, moduleId: string | number) =>
          `/api/v1/syllabuses/${syllabusId}/modules/${moduleId}/chapters/`,
        CREATE: (syllabusId: string | number, moduleId: string | number) =>
          `/api/v1/syllabuses/${syllabusId}/modules/${moduleId}/chapters/`,
        UPDATE: (syllabusId: string | number, moduleId: string | number, chapterId: string | number) =>
          `/api/v1/syllabuses/${syllabusId}/modules/${moduleId}/chapters/${chapterId}/`,
        DELETE: (syllabusId: string | number, moduleId: string | number, chapterId: string | number) =>
          `/api/v1/syllabuses/${syllabusId}/modules/${moduleId}/chapters/${chapterId}/`,
      },
    },
    CHAPTERS: {
      LIST: (syllabusId: string | number, params?: string) =>
        `/api/v1/syllabuses/${syllabusId}/chapters/${params ? `?${params}` : ""}`,
      CREATE: (syllabusId: string | number) => `/api/v1/syllabuses/${syllabusId}/chapters/`,
      UPDATE: (syllabusId: string | number, chapterId: string | number) =>
        `/api/v1/syllabuses/${syllabusId}/chapters/${chapterId}/`,
      DELETE: (syllabusId: string | number, chapterId: string | number) =>
        `/api/v1/syllabuses/${syllabusId}/chapters/${chapterId}/`,
    },
  },

  /** Batches endpoints */
BATCHES: {
    LIST: "/api/v1/batches/",
    CREATE: "/api/v1/batches/",
    DETAIL: (id: string | number) => `/api/v1/batches/${id}/`,
    UPDATE: (id: string | number) => `/api/v1/batches/${id}/`,
    DELETE: (id: string | number) => `/api/v1/batches/${id}/`,
    ASSIGN_STUDENT: (id: string | number) => `/api/v1/batches/${id}/assign-students/`,
    REMOVE_STUDENT: (id: string | number, student_id: string | number) =>
      `/api/v1/batches/${id}/remove-student/${student_id}/`,
    ASSIGN_FACULTY: (id: string | number) => `/api/v1/batches/${id}/assign-faculty/`,
    REMOVE_FACULTY: (id: string | number, faculty_id: string | number) =>
      `/api/v1/batches/${id}/remove-faculty/${faculty_id}/`,
  },

  /** Subjects endpoints */
  SUBJECTS: {
    CREATE: "/api/v1/subjects/",
    UPDATE: (id: string | number) => `/api/v1/subjects/${id}/`,
    DELETE: (id: string | number) => `/api/v1/subjects/${id}/`,
    QUESTIONS: (subjectId: string | number) => `/api/v1/subjects/${subjectId}/questions/`,
    QUESTION_DETAIL: (subjectId: string | number, questionId: string | number) =>
      `/api/v1/subjects/${subjectId}/questions/${questionId}/`,
  },

  /** Chapters endpoints */
  CHAPTERS: {
    CREATE: (subjectId: string | number) => `/api/v1/subjects/${subjectId}/chapters/`,
    UPDATE: (subjectId: string | number, chapterId: string | number) =>
      `/api/v1/subjects/${subjectId}/chapters/${chapterId}/`,
    DELETE: (subjectId: string | number, chapterId: string | number) =>
      `/api/v1/subjects/${subjectId}/chapters/${chapterId}/`,
  },

  /** Subject Papers endpoints */
  SUBJECT_PAPERS: {
    LIST: (subjectId: string | number) => `/api/v1/subjects/${subjectId}/papers/`,
    CREATE: (subjectId: string | number) => `/api/v1/subjects/${subjectId}/papers/`,
    GET: (subjectId: string | number, paperId: string | number) =>
      `/api/v1/subjects/${subjectId}/papers/${paperId}/`,
    UPDATE: (subjectId: string | number, paperId: string | number) =>
      `/api/v1/subjects/${subjectId}/papers/${paperId}/`,
    DELETE: (subjectId: string | number, paperId: string | number) =>
      `/api/v1/subjects/${subjectId}/papers/${paperId}/`,
  },

  /** Reports endpoints */
  REPORTS: {
    LEADS: "/api/v1/reports/leads/",
  },

  /** Attendance endpoints */
  ATTENDANCE: {
    DASHBOARD: "/api/v1/attendance/dashboard/",
    STUDENTS: "/api/v1/attendance/students/",
    STUDENT_DETAIL: (id: string) => `/api/v1/attendance/students/${id}/`,
    HISTORY: "/api/v1/attendance/",
    FACULTY: "/api/v1/attendance/employee/",
    FACULTY_DETAIL: (id: string, params?: { from_date?: string; to_date?: string }) => {
      const url = `/api/v1/attendance/employee/${id}/`;
      if (!params) return url;
      const q: Record<string, string> = {};
      if (params.from_date) q.from_date = params.from_date;
      if (params.to_date) q.to_date = params.to_date;
      const qs = new URLSearchParams(q).toString();
      return qs ? `${url}?${qs}` : url;
    },
    ANALYTICS: "/api/v1/attendance/analytics/",
    DEFAULTERS: "/api/v1/attendance/defaulters/",
    VIOLATIONS: "/api/v1/attendance/violations/",
    EMPLOYEE_VIOLATIONS: "/api/v1/attendance/employee/violations/",
    BATCH_REGISTER: (batchId?: string) =>
      batchId && batchId !== "all"
        ? `/api/v1/attendance/batches/${batchId}/register/`
        : `/api/v1/attendance/batches/register/`,
    REGISTER_ALL: (params?: { branch_id?: string; batch_id?: string }) => {
      const url = "/api/v1/attendance/batches/register/";
      if (!params) return url;
      const q: Record<string, string> = {};
      if (params.branch_id && params.branch_id !== "all") q.branch_id = params.branch_id;
      if (params.batch_id && params.batch_id !== "all") q.batch_id = params.batch_id;
      const qs = new URLSearchParams(q).toString();
      return qs ? `${url}?${qs}` : url;
    },
    EXPORT: "/api/v1/attendance/export/",
    TOPPERS_BATCH_WISE: "/api/v1/attendance/toppers/batch-wise/",
    TOPPERS_STUDENTS: "/api/v1/attendance/toppers/students/",
    TOPPERS_REGISTER: (batchId?: string) =>
      batchId && batchId !== "all"
        ? `/api/v1/attendance/toppers/batches/${batchId}/register/`
        : `/api/v1/attendance/toppers/batches/register/`,
    TOPPERS_HISTORY: "/api/v1/attendance/toppers/history/",
  },

  /** Timetable endpoints (new slot-based API) */
  TIMETABLE: {
    SLOTS: "/api/v1/timetable/",
    SLOT_DETAIL: (id: string) => `/api/v1/timetable/${id}/`,
    EXAM_TYPES: "/api/v1/timetable/exam-types/",
    EXAM_TYPE_DETAIL: (id: string) => `/api/v1/timetable/exam-types/${id}/`,
    FACULTY_VIEW: (facultyId: string) => `/api/v1/timetable/faculty/${facultyId}/`,
    STUDENT_VIEW: (studentId: string) => `/api/v1/timetable/student/${studentId}/`,
    DUPLICATE: (id: string) => `/api/v1/timetable/${id}/duplicate/`,
  },

  /** Exams endpoints */
  EXAMS: {
    LIST: "/api/v1/exams/",
    DETAIL: (id: string) => `/api/v1/exams/${id}/`,
    QUESTIONS: (examId: string) => `/api/v1/exams/${examId}/questions/`,
    QUESTION_DETAIL: (examId: string, qId: string) => `/api/v1/exams/${examId}/questions/${qId}/`,
    IMPORT_QUESTIONS: (examId: string | number) => `/api/v1/exams/${examId}/import-questions/`,
    SEATING: (examId: string) => `/api/v1/exams/${examId}/seating/`,
    SEAT_DETAIL: (examId: string, seatId: string) => `/api/v1/exams/${examId}/seating/${seatId}/`,
    DISTRIBUTE_ANSWER_KEY: (examId: string) => `/api/v1/exams/${examId}/answer-key/distribute/`,
    ANSWER_KEY_PUBLIC: (examId: string) => `/api/v1/answer-key/${examId}/`,
    MALPRACTICE: (examId: string) => `/api/v1/exams/${examId}/screen-events/`,
    MALPRACTICE_DETAIL: (examId: string, rId: string) =>
      `/api/v1/exams/${examId}/malpractice/${rId}/`,
    SCHEDULE: (examId: string) => `/api/v1/exams/${examId}/schedule/`,
    PAPERS: (examId: string) => `/api/v1/exams/${examId}/papers/`,
    PAPER_DETAIL: (examId: string, marksheetId: string) =>
      `/api/v1/exams/${examId}/papers/${marksheetId}/`,
    PAPER_MARKS: (examId: string, marksheetId: string) =>
      `/api/v1/exams/${examId}/papers/${marksheetId}/marks/`,
    PAPER_QUERY: (examId: string, marksheetId: string) =>
      `/api/v1/exams/${examId}/papers/${marksheetId}/query/`,
    RESOLVE_QUERY: (examId: string, queryId: string) =>
      `/api/v1/exams/${examId}/queries/${queryId}/resolve/`,
    CHECKER_STATUS: (examId: string) => `/api/v1/exams/${examId}/checker-status/`,
    RESULTS: (examId: string) => `/api/v1/exams/${examId}/results/`,
    RESULTS_TOPPERS: (examId: string) => `/api/v1/exams/${examId}/results/toppers/`,
    PUBLISH_RESULTS: (examId: string) => `/api/v1/exams/${examId}/results/publish/`,
    RESULT_DETAIL: (examId: string, resultId: string) =>
      `/api/v1/exams/${examId}/results/${resultId}/`,
    CREATE_RECHECK_REQUEST: (examId: string) => `/api/v1/exams/${examId}/results/recheck-request/`,
    RECHECK_REQUESTS: (examId: string) => `/api/v1/exams/${examId}/recheck-requests/`,
    RECHECK_REQUEST_ACTION: (examId: string, requestId: string) =>
      `/api/v1/exams/${examId}/recheck-requests/${requestId}/`,
    SUPERVISOR_DUTY_PHOTO: (examId: string) =>
      `/api/v1/exams/${examId}/supervisor-duty/photo/`,
  },

  /** Fees endpoints */
  FEES: {
    STRUCTURES: "/api/v1/fee-structures/",
    STRUCTURE_DETAIL: (id: string | number) => `/api/v1/fee-structures/${id}/`,
    STRUCTURE_SYNC_SCHOFEE_COURSES: (id: string | number) =>
      `/api/v1/fee-structures/${id}/sync-schofee-courses/`,
    STUDENT_FEES_LIST: "/api/v1/student-fees/",
    STUDENT_FEE_DETAIL: (id: string | number) => `/api/v1/student-fees/${id}/`,
    STUDENT_FEES_DETAIL: (studentId: string | number) => `/api/v1/fees/student/${studentId}/`,
    STUDENT_FEES_SUMMARY: "/api/v1/student-fees/summary/",
    MY_FEES: "/api/v1/fees/my-fees/",
    RAZORPAY_GENERATE_LINK: "/api/v1/razorpay/generate-link/",
    REPORT: (month?: number | string, year?: number | string) => {
      const base = "/api/v1/fees/report/";
      if (!month || !year) return base;
      return `${base}?month=${month}&year=${year}`;
    },
  },
  INSTALLMENTS: {
    LIST: "/api/v1/installments/",
    CREATE_PLAN: "/api/v1/installments/create/",
    APPROVE: (id: string | number) => `/api/v1/installments/${id}/approve/`,
  },

  /** Leave Management endpoints */
  LEAVE: {
    // Policies
    POLICIES: "/api/v1/leave/policy/",
    POLICY_DETAIL: (id: string) => `/api/v1/leave/policy/${id}/`,

    // Holidays
    HOLIDAYS: "/api/v1/leave/public-holidays/",
    HOLIDAY_DETAIL: (id: string) => `/api/v1/leave/public-holidays/${id}/`,
    HOLIDAYS_UPLOAD_EXCEL: "/api/v1/leave/public-holidays/upload/",
    HOLIDAYS_EXCEL_TEMPLATE: "/api/v1/leave/public-holidays/template/",

    // Balances
    MY_BALANCE: "/api/v1/leave/balance/",
    USER_BALANCE: (userId: string) => `/api/v1/leave/balance/${userId}/`,

    // Applications
    LIST: "/api/v1/leave/",
    DETAIL: (id: string) => `/api/v1/leave/${id}/`,
    APPROVE: (id: string) => `/api/v1/leave/${id}/approve/`,
    REJECT: (id: string) => `/api/v1/leave/${id}/reject/`,

    // Student Applications
    STUDENT_LIST: "/api/v1/leave/student/",
    STUDENT_DETAIL: (id: string) => `/api/v1/leave/student/${id}/`,
    STUDENT_APPROVE: (id: string) => `/api/v1/leave/student/${id}/approve/`,
    STUDENT_REJECT: (id: string) => `/api/v1/leave/student/${id}/reject/`,

    // Late Entries
    LATE_ENTRIES: "/api/v1/leave/late-entries/",
    LATE_ENTRY_DETAIL: (id: string) => `/api/v1/leave/late-entries/${id}/`,
  },
  PAYMENTS: {
    LIST: "/api/v1/payments/",
    DETAIL: (admissionId: string | number) => `/api/v1/payments/${admissionId}/`,
    RECORD: "/api/v1/payments/",
    VERIFY: (id: string | number) => `/api/v1/payments/${id}/verify/`,
  },
  BANK_ACCOUNTS: {
    LIST: "/api/v1/bank-accounts/",
    CREATE: "/api/v1/bank-accounts/",
    DETAIL: (id: string | number) => `/api/v1/bank-accounts/${id}/`,
  },
  REFUNDS: {
    LIST: "/api/v1/refunds/",
    CREATE: "/api/v1/refunds/create/",
    UPDATE: (id: string | number) => `/api/v1/refunds/${id}/`,
  },

  /** Inventory Management endpoints */
  INVENTORY: {
    CATEGORIES: "/api/v1/inventory/categories/",
    CATEGORY_DETAIL: (id: string) => `/api/v1/inventory/categories/${id}/`,

    ITEMS: "/api/v1/inventory/items/",
    ITEM_DETAIL: (id: string) => `/api/v1/inventory/items/${id}/`,

    TRANSACTIONS: "/api/v1/inventory/transactions/",

    ALLOCATIONS: "/api/v1/inventory/allocations/",
    ALLOCATION_DETAIL: (id: string) => `/api/v1/inventory/allocations/${id}/`,
    ALLOCATION_RETURN: (id: string) => `/api/v1/inventory/allocations/${id}/return_item/`,
    ALLOCATION_BULK: "/api/v1/inventory/allocations/bulk_issue/",

    FORECAST: "/api/v1/inventory/forecast/",
  },

  PAYROLL: {
    RUNS: "/api/v1/payroll/",
    RUN_DETAIL: (id: string) => `/api/v1/payroll/${id}/`,
    REGENERATE: (id: string) => `/api/v1/payroll/${id}/regenerate/`,
    APPROVE: (id: string) => `/api/v1/payroll/${id}/approve/`,
    DISBURSE: (id: string) => `/api/v1/payroll/${id}/disburse/`,
    PAYSLIPS: (runId: string) => `/api/v1/payroll/${runId}/payslips/`,
    PAYSLIP_DETAIL: (runId: string, slipId: string) =>
      `/api/v1/payroll/${runId}/payslips/${slipId}/`,
    MY: "/api/v1/payroll/my/",
    LATE_POLICY: "/api/v1/payroll/late-policy/",
    LATE_POLICY_DETAIL: (id: string) => `/api/v1/payroll/late-policy/${id}/`,
    EXTRA_HOURS: "/api/v1/payroll/extra-hours/",
    EXTRA_HOUR_DETAIL: (id: string) => `/api/v1/payroll/extra-hours/${id}/`,
    FACULTY_PAYSLIPS: (fId: string) => `/api/v1/faculty/${fId}/payslips/`,
    FACULTY_PREVIEW: (fId: string) => `/api/v1/faculty/${fId}/salary-preview/`,
    ODOMETER_READINGS: "/api/v1/sales/odometer-readings/",
    ODOMETER_READING_APPROVE: (id: string | number) => `/api/v1/sales/odometer-readings/${id}/approve/`,
    ODOMETER_READING_REJECT: (id: string | number) => `/api/v1/sales/odometer-readings/${id}/reject/`,
  },

  /** Result Analytics endpoints */
  RESULTS_ANALYTICS: {
    SUBJECT_WISE: "/api/v1/results/subject-wise/",
    FACULTY_WISE: "/api/v1/results/faculty-wise/",
    BATCH_WISE: "/api/v1/results/batch-wise/",
    SUMMARY: "/api/v1/results/summary/",
    ANALYTICS: "/api/v1/results/analytics/",
    EXPORT: "/api/v1/results/export/",
    TOPPERS_BATCH_WISE: "/api/v1/results/toppers/batch-wise/",
    TOPPERS_SUBJECT_WISE: "/api/v1/results/toppers/subject-wise/",
    TOPPERS_STUDENTS: "/api/v1/results/toppers/students/",
    TOPPERS_SUMMARY: "/api/v1/results/toppers/summary/",
    TOPPERS_ANALYTICS: "/api/v1/results/toppers/analytics/",
    TOPPERS_EXPORT: "/api/v1/results/toppers/export/",
  },

  /** Audit Logs endpoints */
  AUDIT_LOGS: {
    LIST: "/api/audit-logs/",
    DETAIL: (id: string) => `/api/audit-logs/${id}/`,
    FLUSH: "/api/audit-logs/flush/",
    BY_USER: "/api/audit-logs/by-user/",
  },

  /** Reimbursements endpoints */
  REIMBURSEMENTS: {
    LIST: "/api/v1/reimbursements/",
    SUMMARY: "/api/v1/reimbursements/summary/",
    DETAIL: (id: string | number) => `/api/v1/reimbursements/${id}/`,
    APPROVE: (id: string | number) => `/api/v1/reimbursements/${id}/approve/`,
    REJECT: (id: string | number) => `/api/v1/reimbursements/${id}/reject/`,
  },

  /** Sales Field Activities & Tracking endpoints */
  SALES: {
    CALENDAR: "/api/v1/sales/calendar/",
    CALENDAR_DATE: (dateStr: string) => `/api/v1/sales/calendar/${encodeURIComponent(dateStr)}/`,
    CALENDAR_TODAY: "/api/v1/sales/calendar/today/",
    CALENDAR_DAY: "/api/v1/sales/calendar/day/",
    PLANS: "/api/v1/sales/plans/",
    PLAN_DETAIL: (id: string | number) => `/api/v1/sales/plans/${id}/`,
    PLAN_INVENTORY_STATUS: (id: string | number) => `/api/v1/sales/plans/${id}/inventory-status/`,
    ACTIVITIES: "/api/v1/sales/activities/",
    PHOTOS: "/api/v1/sales/photos/",
    ACTIVITY_DETAIL: (id: string | number) => `/api/v1/sales/activities/${id}/`,
    ACTIVITY_PHOTOS: (activityId: string | number) => `/api/v1/sales/activities/${activityId}/photos/`,
    ODOMETER_READINGS: "/api/v1/sales/odometer-readings/",
    ODOMETER_READING_APPROVE: (id: string | number) => `/api/v1/sales/odometer-readings/${id}/approve/`,
    ODOMETER_READING_REJECT: (id: string | number) => `/api/v1/sales/odometer-readings/${id}/reject/`,
    ODOMETER_MONTHLY_APPROVE: "/api/v1/sales/odometer/monthly/approve/",
    ODOMETER_MONTHLY_REJECT: "/api/v1/sales/odometer/monthly/reject/",
    ATTENDANCE_APPROVALS: "/api/v1/sales/attendance-approvals/",
    ATTENDANCE_APPROVAL_APPROVE: (id: string | number) => `/api/v1/sales/attendance-approvals/${id}/approve/`,
    ATTENDANCE_APPROVAL_REJECT: (id: string | number) => `/api/v1/sales/attendance-approvals/${id}/reject/`,
  },

  /** SchoFee Education Loan Integration endpoints */
  FINANCE: {
    COURSES: "/api/v1/finance/courses/",
    BANKS: "/api/v1/finance/banks/",
    STUDENTS: "/api/v1/finance/students/",
    LOANS: "/api/v1/finance/loans/",
    APPLICATION_DETAIL: (pk: string | number) => `/api/v1/finance/applications/${pk}/`,
    CONSENTS: (pk: string | number) => `/api/v1/finance/applications/${pk}/consents/`,
    REQUIRED_ACTIONS: (pk: string | number) => `/api/v1/finance/applications/${pk}/required-actions/`,
    PARTICIPANT_OTP_SEND: (pk: string | number, participantId: string) =>
      `/api/v1/finance/applications/${pk}/participants/${participantId}/otp/send/`,
    PARTICIPANT_OTP_VERIFY: (pk: string | number, participantId: string) =>
      `/api/v1/finance/applications/${pk}/participants/${participantId}/otp/verify/`,
    CREDIT_REPORT: (pk: string | number) => `/api/v1/finance/applications/${pk}/credit-report/`,
    CREDIT_REPORT_OTP_RESEND: (pk: string | number) =>
      `/api/v1/finance/applications/${pk}/credit-report/otp/resend/`,
    CREDIT_REPORT_OTP_VERIFY: (pk: string | number) =>
      `/api/v1/finance/applications/${pk}/credit-report/otp/verify/`,
    BANK_STATEMENTS: (pk: string | number) => `/api/v1/finance/applications/${pk}/bank-statements/`,
    BANK_STATEMENTS_VALIDATE: (pk: string | number) =>
      `/api/v1/finance/applications/${pk}/bank-statements/validate/`,
    BANKING_REPORT: (pk: string | number) => `/api/v1/finance/applications/${pk}/banking-report/`,
    BANK_STATEMENT_DELETE: (pk: string | number, documentId: string) =>
      `/api/v1/finance/applications/${pk}/bank-statements/${documentId}/delete/`,
    BANK_STATEMENT_REUPLOAD: (pk: string | number, documentId: string) =>
      `/api/v1/finance/applications/${pk}/bank-statements/${documentId}/reupload/`,
    REPORTS: (pk: string | number) => `/api/v1/finance/applications/${pk}/reports/`,
    LOAN_360: (pk: string | number) => `/api/v1/finance/applications/${pk}/loan360/`,
    CAM_READY: (pk: string | number) => `/api/v1/finance/applications/${pk}/camready/`,
    OFFER_EVALUATIONS: (pk: string | number) =>
      `/api/v1/finance/applications/${pk}/offer-evaluations/`,
    OFFERS: (pk: string | number) => `/api/v1/finance/applications/${pk}/offers/`,
    NBFC_PAY_PROCESSING_FEE: (pk: string | number, nbfcId: string) =>
      `/api/v1/finance/applications/${pk}/nbfc/${nbfcId}/payprocessingfee/`,
    SUBMIT: (pk: string | number) => `/api/v1/finance/applications/${pk}/submit/`,
    SUBMISSION_STATUS: (pk: string | number, submissionId: string) =>
      `/api/v1/finance/applications/${pk}/submissions/${submissionId}/`,
  },

  /** Incentive Module endpoints */
  INCENTIVES: {
    PUBLIC_SOURCES: "/api/v1/incentives/public/sources/",
    PUBLIC_SCHOOLS: "/api/v1/incentives/public/schools/",
    SCHOOLS: "/api/v1/incentives/schools/",
    SCHOOL_DETAIL: (id: string) => `/api/v1/incentives/schools/${id}/`,
    SCHOOLS_EXCEL_TEMPLATE: "/api/v1/incentives/schools/excel-template/",
    SCHOOLS_EXCEL_UPLOAD: "/api/v1/incentives/schools/excel-upload/",
    BREAKDOWNS: "/api/v1/incentives/breakdowns/",
    BREAKDOWN_DETAIL: (id: string) => `/api/v1/incentives/breakdowns/${id}/`,
    BREAKDOWN_APPLY: (id: string) => `/api/v1/incentives/breakdowns/${id}/apply/`,
    SOURCES: "/api/v1/incentives/sources/",
    SOURCE_DETAIL: (id: string) => `/api/v1/incentives/sources/${id}/`,
    LEADS_EXCEL_TEMPLATE: "/api/v1/incentives/leads/excel-template/",
    LEADS_EXCEL_UPLOAD: "/api/v1/incentives/leads/excel-upload/",
    ENTRIES: "/api/v1/incentives/entries/",
    ENTRY_DETAIL: (id: string) => `/api/v1/incentives/entries/${id}/`,
    ENTRY_APPROVE: (id: string) => `/api/v1/incentives/entries/${id}/approve/`,
    ENTRY_REJECT: (id: string) => `/api/v1/incentives/entries/${id}/reject/`,
    ENTRIES_BULK_REVIEW: "/api/v1/incentives/entries/bulk-review/",
    CALCULATE: (studentId: string) => `/api/v1/incentives/calculate/${studentId}/`,
    RELEASE_DUE: "/api/v1/incentives/release-due/",
    SCHOOL_PAYOUTS: "/api/v1/incentives/school-payouts/",
    SCHOOL_PAYOUT_MARK_PAID: (id: string) => `/api/v1/incentives/school-payouts/${id}/mark-paid/`,
    NOTIFY_WHATSAPP: "/api/v1/incentives/notify-whatsapp/",
    DASHBOARD: "/api/v1/incentives/dashboard/",
    MY_INCENTIVES: "/api/v1/incentives/my-incentives/",
    USER_RETENTION_INCENTIVES: "/api/v1/incentives/user-retention-incentives/",
    USER_RETENTION_INCENTIVE_DETAIL: (userId: string) =>
      `/api/v1/incentives/user-retention-incentives/${userId}/`,
  },
} as const;
