import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface FeeStructureMonthPlan {
  id?: string;
  months: number;
  name?: string;
  institute_base_amount?: string | number;
  institute_per_installment_amount?: string | number;
  institute_total_amount?: string | number;
  icsi_fees_amount?: string | number;
  schofee_base_amount?: string | number;
  schofee_processing_fee_percent?: string | number;
  schofee_processing_fee_amount?: string | number;
  schofee_total_amount?: string | number;
  schofee_per_installment_amount?: string | number;
  schofee_course_id?: string | null;
  schofee_course_code?: string | null;
  is_synced?: boolean;
  is_active?: boolean;
  payload?: Record<string, any>;
}

export interface FeesStructure {
  id: string;
  name: string;
  course: string;
  course_name: string;
  level: string | null;
  level_name: string | null;
  total_amount: string | number;
  icsi_registration_fees?: string | number;
  icsi_exam_fees?: string | number;
  icsi_registration_fees_via_cseet?: string | number;
  icsi_registration_fees_direct?: string | number;
  institute_fees_both_modules?: string | number; // legacy
  institute_fees_all_modules?: string | number;
  institute_fees_module_1?: string | number;
  institute_fees_module_2?: string | number;
  institute_fees_module_3?: string | number;
  institute_fees_module_4?: string | number;
  institute_fees_module_5?: string | number;
  token_amount?: string | number;
  after_24_hours_till_15_days_amount?: string | number | null;
  installment_months?: number[] | null;
  installment_charge_percent?: string | number | null;
  schofee_processing_fee_percent?: string | number | null;
  month_plans?: FeeStructureMonthPlan[] | null;
  schofee_month_plans?: FeeStructureMonthPlan[] | null;
  installment_1_amount?: string | number | null;
  installment_2_amount?: string | number | null;
  installment_3_amount?: string | number | null;
  installment_4_amount?: string | number | null;
  syllabus?: string | number | null;
  syllabus_name?: string | null;
  modules_count?: number;
  group_module?: string;
  attempt?: string;
  attempt_display?: string;
  course_tenure?: number | string | null;
  batch?: string | null;
  batch_name?: string | null;
  year?: string;
  is_active: boolean;
  is_combo?: boolean;
  created_at: string;
  description?: string;
}

export interface StudentFee {
  id: string;
  student: string;
  student_name?: string;
  fee_structure: string;
  fee_name?: string;
  total_amount: string | number;
  original_total_amount?: string | number | null;
  total_fees_after_installment?: string | number | null;
  discount: string | number;
  discount_reason?: string;
  amount_paid: string | number;
  amount_due: string | number;
  status: "unpaid" | "partially_paid" | "paid";
  due_date: string;
  created_at: string;
}

interface FeesState {
  feeStructure: FeesStructure[];
  studentFees: StudentFee[];
  loading: boolean;
  error: any;
}

const initialState: FeesState = {
  feeStructure: [],
  studentFees: [],
  loading: false,
  error: null,
};

export const feesSlice = createSlice({
  name: "fees",
  initialState,
  reducers: {
    setFeeStructure: (state, action: PayloadAction<FeesStructure[]>) => {
      state.feeStructure = action.payload;
    },
    addFeeStructure: (state, action: PayloadAction<FeesStructure>) => {
      state.feeStructure = [action.payload, ...state.feeStructure];
    },
    updateFeeStructure: (state, action: PayloadAction<FeesStructure>) => {
      state.feeStructure = state.feeStructure.map((fs) =>
        fs.id === action.payload.id ? action.payload : fs
      );
    },
    deleteFeeStructure: (state, action: PayloadAction<string>) => {
      state.feeStructure = state.feeStructure.filter((fs) => fs.id !== action.payload);
    },
    setStudentFees: (state, action: PayloadAction<StudentFee[]>) => {
      state.studentFees = action.payload;
    },
    addStudentFee: (state, action: PayloadAction<StudentFee>) => {
      state.studentFees = [action.payload, ...state.studentFees];
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<Error | null>) => {
      state.error = action.payload;
    },
  },
});

export const {
  setFeeStructure,
  addFeeStructure,
  updateFeeStructure,
  deleteFeeStructure,
  setStudentFees,
  addStudentFee,
  setLoading,
  setError,
} = feesSlice.actions;
export const feesReducer = feesSlice.reducer;

