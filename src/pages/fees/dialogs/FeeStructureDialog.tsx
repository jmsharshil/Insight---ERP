import { useEffect, useState, useRef, useMemo } from "react";
import { useDispatch } from "react-redux";
import { levelActions, syllabusActions, moduleActions } from "@/redux/actions";
import { API } from "@/service/api";
import { AppDispatch } from "@/store";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus, Minus } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  sanitizeDecimal,
  validateRequired,
  validatePositiveNumber,
  validateNonNegativeNumber,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { type FeesStructure } from "@/redux/slices/feesSlice";
import { getAvailableYears } from "@/lib/utils";

interface FeeStructureDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  structure: FeesStructure | null;
  courses: any[];
  loading: boolean;
  serverErrors?: Record<string, string[]>;
  onClearServerError?: (field: string) => void;
}

export function FeeStructureDialog({
  open,
  onClose,
  onSubmit,
  structure,
  courses,
  loading,
  serverErrors,
  onClearServerError,
}: FeeStructureDialogProps) {
  const toast = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [level, setLevel] = useState("");
  const [syllabus, setSyllabus] = useState("");
  const [syllabuses, setSyllabuses] = useState<any[]>([]);
  const [syllabusesLoading, setSyllabusesLoading] = useState(false);
  const [syllabusModules, setSyllabusModules] = useState<any[]>([]);
  const [modulesLoading, setModulesLoading] = useState(false);
  const [manualModuleCount, setManualModuleCount] = useState(2);

  const [levelsByCourse, setLevelsByCourse] = useState<Record<string, any[]>>({});
  const [fetchingLevels, setFetchingLevels] = useState<Record<string, boolean>>({});
  const fetchedRef = useRef<Set<string>>(new Set());

  const levels = course ? (levelsByCourse[course] || []) : [];
  const levelsLoading = course ? (fetchingLevels[course] && !levelsByCourse[course]) : false;
  const [totalAmount, setTotalAmount] = useState("");
  const [tokenAmount, setTokenAmount] = useState("");
  const [after24HoursTill15DaysAmount, setAfter24HoursTill15DaysAmount] = useState("");
  const [installmentMonths, setInstallmentMonths] = useState<number[]>([]);
  const [monthInput, setMonthInput] = useState("");
  const [installmentChargePercent, setInstallmentChargePercent] = useState("1.00");
  const [schofeeProcessingFeePercent, setSchofeeProcessingFeePercent] = useState("1.00");
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [instituteFeesModule1, setInstituteFeesModule1] = useState("");
  const [instituteFeesModule2, setInstituteFeesModule2] = useState("");
  const [instituteFeesModule3, setInstituteFeesModule3] = useState("");
  const [instituteFeesModule4, setInstituteFeesModule4] = useState("");
  const [instituteFeesModule5, setInstituteFeesModule5] = useState("");
  const [icsiRegistrationFees, setIcsiRegistrationFees] = useState("");
  const [icsiExamFees, setIcsiExamFees] = useState("");
  const [icsiRegistrationFeesViaCseet, setIcsiRegistrationFeesViaCseet] = useState("");
  const [icsiRegistrationFeesDirect, setIcsiRegistrationFeesDirect] = useState("");
  const [attempt, setAttempt] = useState("june");
  const [year, setYear] = useState(() => getAvailableYears("other", "june")[0]);
  const [courseTenure, setCourseTenure] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isCombo, setIsCombo] = useState(false);

  const selectedCourseObj = courses?.find(c => String(c.id) === String(course));
  const selectedLevelName = levels.find(l => String(l.id) === String(level))?.name || structure?.level_name || "";
  const ln = selectedLevelName.toLowerCase();
  const cn = (selectedCourseObj?.name || structure?.course_name || "").toLowerCase();
  const ct = (selectedCourseObj?.course_type || "").toLowerCase();

  const isCseet = ln === "cseet" || ln.includes("cseet") || ct === "cseet" || cn === "cseet";
  const isCsExecutive = ln === "cs executive" || ln === "cs_executive" || ln.includes("executive") || ct === "cs_executive" || cn.includes("executive");
  const isCsProfessional = ln === "cs professional" || ln === "cs_professional" || ln.includes("professional") || ct === "cs_professional" || cn.includes("professional");
  const isSpecialLevel = isCseet || isCsExecutive || isCsProfessional;
  const hasModules = isCsExecutive || isCsProfessional || Boolean(Number(structure?.institute_fees_module_1 || 0) > 0 || Number(structure?.institute_fees_module_2 || 0) > 0) || (!isCseet && !!course);

  const attemptOptions = isCseet
    ? [
        { value: "june", label: "June" },
        { value: "oct", label: "October" },
        { value: "feb", label: "February" }
      ]
    : [
        { value: "june", label: "June" },
        { value: "dec", label: "December" }
      ];

  const computedAvailableYears = useMemo(() => {
    return getAvailableYears(isCseet ? "cseet" : "other", attempt || "june");
  }, [isCseet, attempt]);

  const availableYears = useMemo(() => {
    if (structure?.year && !computedAvailableYears.includes(String(structure.year))) {
      return [String(structure.year), ...computedAvailableYears];
    }
    return computedAvailableYears;
  }, [computedAvailableYears, structure?.year]);

  // Keep attempt valid based on course type
  useEffect(() => {
    if (isCseet) {
      if (!["june", "oct", "feb"].includes(attempt)) {
        setAttempt("june");
      }
    } else {
      if (!["june", "dec"].includes(attempt)) {
        setAttempt("june");
      }
    }
  }, [isCseet, attempt]);

  // Keep year valid based on availableYears
  useEffect(() => {
    if (!availableYears.includes(year)) {
      setYear(availableYears[0]);
    }
  }, [availableYears, year]);

  // Pre-fetch levels for all courses to avoid loading delays when selecting a course
  useEffect(() => {
    courses?.forEach(c => {
      const id = String(c.id);
      if (!fetchedRef.current.has(id)) {
        fetchedRef.current.add(id);
        setFetchingLevels(prev => ({ ...prev, [id]: true }));
        dispatch({
          type: levelActions.GET_LEVELS,
          method: "GET",
          endPoint: API.COURSES.LEVELS.LIST(id),
          auth: true,
          getResponse: (res: any) => {
            setLevelsByCourse(prev => ({ ...prev, [id]: res?.data || res || [] }));
            setFetchingLevels(prev => ({ ...prev, [id]: false }));
          },
          getError: () => {
            setLevelsByCourse(prev => ({ ...prev, [id]: [] }));
            setFetchingLevels(prev => ({ ...prev, [id]: false }));
          }
        });
      }
    });
  }, [courses, dispatch]);

  // Fetch syllabuses when course and level are selected
  useEffect(() => {
    if (course && level) {
      setSyllabusesLoading(true);
      dispatch({
        type: syllabusActions.GET_SYLLABUSES,
        method: "GET",
        endPoint: API.COURSES.LEVELS.SYLLABUSES.LIST(course, level),
        auth: true,
        getResponse: (res: any) => {
          let list: any[] = [];
          if (Array.isArray(res?.data)) list = res.data;
          else if (Array.isArray(res?.results)) list = res.results;
          else if (Array.isArray(res)) list = res;
          else if (res?.data?.syllabuses && Array.isArray(res.data.syllabuses)) list = res.data.syllabuses;
          setSyllabuses(list);
          setSyllabusesLoading(false);
        },
        getError: () => {
          // Fallback to level detail which often includes syllabuses array
          dispatch({
            type: levelActions.GET_LEVEL_DETAILS,
            method: "GET",
            endPoint: API.COURSES.LEVELS.DETAIL(course, level),
            auth: true,
            getResponse: (lRes: any) => {
              const lData = lRes?.data ?? lRes;
              if (lData?.syllabuses && Array.isArray(lData.syllabuses)) {
                setSyllabuses(lData.syllabuses);
              } else {
                setSyllabuses([]);
              }
              setSyllabusesLoading(false);
            },
            getError: () => {
              setSyllabuses([]);
              setSyllabusesLoading(false);
            }
          });
        }
      });
    } else {
      setSyllabuses([]);
      setSyllabus("");
      setSyllabusModules([]);
    }
  }, [course, level, dispatch]);

  // Inspect syllabus modules when syllabus is selected
  useEffect(() => {
    if (syllabus) {
      const selectedSyl = syllabuses.find((s) => String(s.id) === String(syllabus));
      if (selectedSyl?.modules && Array.isArray(selectedSyl.modules) && selectedSyl.modules.length > 0) {
        setSyllabusModules(selectedSyl.modules);
        return;
      }

      setModulesLoading(true);
      dispatch({
        type: syllabusActions.GET_SYLLABUS_DETAILS,
        method: "GET",
        endPoint: API.SYLLABUSES.DETAIL(syllabus),
        auth: true,
        getResponse: (res: any) => {
          const data = res?.data ?? res;
          if (data?.modules && Array.isArray(data.modules)) {
            setSyllabusModules(data.modules);
          } else if (Array.isArray(data)) {
            setSyllabusModules(data);
          } else if (data?.modules_count) {
            const count = Math.min(Number(data.modules_count) || 2, 5);
            setSyllabusModules(
              Array.from({ length: count }, (_, i) => ({
                id: String(i + 1),
                name: `Module ${i + 1}`,
                order: i + 1,
              }))
            );
          } else {
            // Try syllabus modules list endpoint
            dispatch({
              type: moduleActions.GET_MODULES,
              method: "GET",
              endPoint: API.SYLLABUSES.MODULES.LIST(syllabus),
              auth: true,
              getResponse: (mRes: any) => {
                const mList = Array.isArray(mRes?.data) ? mRes.data : Array.isArray(mRes) ? mRes : [];
                setSyllabusModules(mList);
                setModulesLoading(false);
              },
              getError: () => {
                setSyllabusModules([]);
                setModulesLoading(false);
              },
            });
            return;
          }
          setModulesLoading(false);
        },
        getError: () => {
          setSyllabusModules([]);
          setModulesLoading(false);
        },
      });
    } else {
      setSyllabusModules([]);
    }
  }, [syllabus, syllabuses, dispatch]);

  useEffect(() => {
    const toOptionalInput = (val: string | number | null | undefined) =>
      val !== undefined && val !== null && String(val).trim() !== "" ? String(val) : "";

    setLocalErrors({});
    if (structure) {
      setName(structure.name || "");
      setCourse(structure.course || "");
      setLevel(structure.level || "");
      setSyllabus(structure.syllabus ? String(structure.syllabus) : "");
      setTotalAmount(
        structure.total_amount !== undefined && structure.total_amount !== null
          ? String(structure.total_amount)
          : String(structure.institute_fees_all_modules ?? structure.institute_fees_both_modules ?? "")
      );
      setInstituteFeesModule1(
        structure.institute_fees_module_1 !== undefined && structure.institute_fees_module_1 !== null && Number(structure.institute_fees_module_1) > 0
          ? String(structure.institute_fees_module_1)
          : ""
      );
      setInstituteFeesModule2(
        structure.institute_fees_module_2 !== undefined && structure.institute_fees_module_2 !== null && Number(structure.institute_fees_module_2) > 0
          ? String(structure.institute_fees_module_2)
          : ""
      );
      setInstituteFeesModule3(
        structure.institute_fees_module_3 !== undefined && structure.institute_fees_module_3 !== null && Number(structure.institute_fees_module_3) > 0
          ? String(structure.institute_fees_module_3)
          : ""
      );
      setInstituteFeesModule4(
        structure.institute_fees_module_4 !== undefined && structure.institute_fees_module_4 !== null && Number(structure.institute_fees_module_4) > 0
          ? String(structure.institute_fees_module_4)
          : ""
      );
      setInstituteFeesModule5(
        structure.institute_fees_module_5 !== undefined && structure.institute_fees_module_5 !== null && Number(structure.institute_fees_module_5) > 0
          ? String(structure.institute_fees_module_5)
          : ""
      );
      let c = 2;
      if (Number(structure.institute_fees_module_5 || 0) > 0) c = 5;
      else if (Number(structure.institute_fees_module_4 || 0) > 0) c = 4;
      else if (Number(structure.institute_fees_module_3 || 0) > 0) c = 3;
      setManualModuleCount(c);

      setIcsiRegistrationFees(String(structure.icsi_registration_fees || ""));
      setIcsiExamFees(String(structure.icsi_exam_fees || ""));
      setIcsiRegistrationFeesViaCseet(String(structure.icsi_registration_fees_via_cseet || ""));
      setIcsiRegistrationFeesDirect(String(structure.icsi_registration_fees_direct || ""));
      setTokenAmount(
        structure.token_amount !== undefined && structure.token_amount !== null && Number(structure.token_amount) > 0
          ? String(structure.token_amount)
          : ""
      );
      setAfter24HoursTill15DaysAmount(toOptionalInput(structure.after_24_hours_till_15_days_amount));
      const existingMonths = Array.isArray(structure.installment_months)
        ? Array.from(
            new Set(
              structure.installment_months
                .map((m) => Math.trunc(Number(m)))
                .filter((m) => Number.isFinite(m) && m > 0)
            )
          ).sort((a, b) => a - b)
        : [];
      setInstallmentMonths(existingMonths);
      setMonthInput("");
      setInstallmentChargePercent(
        structure.installment_charge_percent !== undefined &&
          structure.installment_charge_percent !== null &&
          structure.installment_charge_percent !== ""
          ? String(structure.installment_charge_percent)
          : "1.00"
      );
      setSchofeeProcessingFeePercent(
        structure.schofee_processing_fee_percent !== undefined &&
          structure.schofee_processing_fee_percent !== null &&
          structure.schofee_processing_fee_percent !== ""
          ? String(structure.schofee_processing_fee_percent)
          : "1.00"
      );
      setAttempt(structure.attempt || "june");
      setYear(structure.year ? String(structure.year) : getAvailableYears("other", "june")[0]);
      setCourseTenure(
        structure.course_tenure !== undefined &&
          structure.course_tenure !== null &&
          String(structure.course_tenure).trim() !== ""
          ? String(structure.course_tenure)
          : ""
      );
      setDescription(structure.description || "");
      setIsActive(structure.is_active !== false);
      setIsCombo(Boolean(structure.is_combo));
    } else {
      setName("");
      setCourse("");
      setLevel("");
      setSyllabus("");
      setSyllabusModules([]);
      setTotalAmount("");
      setInstituteFeesModule1("");
      setInstituteFeesModule2("");
      setInstituteFeesModule3("");
      setInstituteFeesModule4("");
      setInstituteFeesModule5("");
      setManualModuleCount(2);
      setTokenAmount("");
      setAfter24HoursTill15DaysAmount("");
      setInstallmentMonths([]);
      setMonthInput("");
      setInstallmentChargePercent("1.00");
      setSchofeeProcessingFeePercent("1.00");
      setIcsiRegistrationFees("");
      setIcsiExamFees("");
      setIcsiRegistrationFeesViaCseet("");
      setIcsiRegistrationFeesDirect("");
      setAttempt("june");
      setYear(getAvailableYears("other", "june")[0]);
      setCourseTenure("");
      setDescription("");
      setIsActive(true);
      setIsCombo(false);
    }        
  }, [structure, open]);

  // Determine dynamic or manual module inputs to display
  const renderedModules = useMemo(() => {
    if (syllabusModules && syllabusModules.length > 0) {
      return syllabusModules.slice(0, 5).map((m, idx) => ({
        index: idx + 1,
        name: m.name || `Module ${idx + 1}`,
      }));
    }

    const count = Math.max(
      manualModuleCount,
      Number(instituteFeesModule5 || 0) > 0 ? 5 : 0,
      Number(instituteFeesModule4 || 0) > 0 ? 4 : 0,
      Number(instituteFeesModule3 || 0) > 0 ? 3 : 0,
      2
    );

    return Array.from({ length: Math.min(count, 5) }, (_, i) => ({
      index: i + 1,
      name: `Module ${i + 1}`,
    }));
  }, [syllabusModules, manualModuleCount, instituteFeesModule3, instituteFeesModule4, instituteFeesModule5]);

  const getModuleVal = (idx: number) => {
    if (idx === 1) return instituteFeesModule1;
    if (idx === 2) return instituteFeesModule2;
    if (idx === 3) return instituteFeesModule3;
    if (idx === 4) return instituteFeesModule4;
    if (idx === 5) return instituteFeesModule5;
    return "";
  };

  const setModuleVal = (idx: number, val: string) => {
    if (idx === 1) setInstituteFeesModule1(val);
    else if (idx === 2) setInstituteFeesModule2(val);
    else if (idx === 3) setInstituteFeesModule3(val);
    else if (idx === 4) setInstituteFeesModule4(val);
    else if (idx === 5) setInstituteFeesModule5(val);
  };

  const handleModuleBlur = () => {
    // Module fees and All Modules Fee are independent — no auto-calculation
  };

  const isEdit = !!structure;

  const getFieldError = (field: string): string | undefined => {
    if (localErrors[field]) return localErrors[field];
    const srv = serverErrors?.[field];
    return Array.isArray(srv) && srv.length > 0 ? srv[0] : undefined;
  };

  const clearFieldError = (field: string) => {
    setLocalErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    onClearServerError?.(field);
  };

  const parseOptionalAmount = (val: string): number | null => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  };

  const handleSave = () => {
    const mod1 = parseFloat(instituteFeesModule1 || "0");
    const mod2 = parseFloat(instituteFeesModule2 || "0");
    const mod3 = parseFloat(instituteFeesModule3 || "0");
    const mod4 = parseFloat(instituteFeesModule4 || "0");
    const mod5 = parseFloat(instituteFeesModule5 || "0");
    const enteredTotal = parseFloat(totalAmount || "0");
    const finalTotalAmount = enteredTotal;

    const after24Val = parseOptionalAmount(after24HoursTill15DaysAmount);
    const sortedUniqueMonths = Array.from(
      new Set(installmentMonths.map((m) => Math.trunc(Number(m))).filter((m) => Number.isFinite(m) && m > 0))
    ).sort((a, b) => a - b);
    const chargePctVal =
      installmentChargePercent.trim() === "" ? 1 : Number(installmentChargePercent);
    const processingFeePctVal =
      schofeeProcessingFeePercent.trim() === "" ? 1 : Number(schofeeProcessingFeePercent);

    let tokenErr = validateNonNegativeNumber(tokenAmount, false, "Token amount");
    if (!tokenErr && tokenAmount.trim() && finalTotalAmount > 0 && Number(tokenAmount) > finalTotalAmount) {
      tokenErr = "Token amount cannot exceed total fee.";
    }

    const rawErrors: Record<string, string | undefined> = {
      course: validateRequired(course, "Course"),
      attempt: validateRequired(attempt, "Attempt"),
      year: validateRequired(year, "Year"),
      total_amount: validatePositiveNumber(
        totalAmount,
        true,
        hasModules ? "All modules fee" : "Institute fee",
      ),
      token_amount: tokenErr,
      icsi_registration_fees:
        isCseet || isCsProfessional
          ? validateNonNegativeNumber(icsiRegistrationFees, false, "ICSI registration fees")
          : undefined,
      icsi_exam_fees: isSpecialLevel
        ? validateNonNegativeNumber(icsiExamFees, false, "ICSI exam fees")
        : undefined,
      icsi_registration_fees_via_cseet: isCsExecutive
        ? validateNonNegativeNumber(icsiRegistrationFeesViaCseet, false, "ICSI registration fees (Via CSEET)")
        : undefined,
      icsi_registration_fees_direct: isCsExecutive
        ? validateNonNegativeNumber(icsiRegistrationFeesDirect, false, "ICSI registration fees (Direct)")
        : undefined,
      institute_fees_module_1: hasModules
        ? validateNonNegativeNumber(instituteFeesModule1, false, "Module 1 fee")
        : undefined,
      institute_fees_module_2: hasModules
        ? validateNonNegativeNumber(instituteFeesModule2, false, "Module 2 fee")
        : undefined,
      institute_fees_module_3: hasModules
        ? validateNonNegativeNumber(instituteFeesModule3, false, "Module 3 fee")
        : undefined,
      institute_fees_module_4: hasModules
        ? validateNonNegativeNumber(instituteFeesModule4, false, "Module 4 fee")
        : undefined,
      institute_fees_module_5: hasModules
        ? validateNonNegativeNumber(instituteFeesModule5, false, "Module 5 fee")
        : undefined,
      after_24_hours_till_15_days_amount: validateNonNegativeNumber(
        after24HoursTill15DaysAmount,
        false,
        "After 24 hours till 15 days amount",
      ),
      installment_charge_percent: validateNonNegativeNumber(
        installmentChargePercent,
        false,
        "Installment charge percentage",
      ),
      schofee_processing_fee_percent: validateNonNegativeNumber(
        schofeeProcessingFeePercent,
        false,
        "SchoFee processing fee percentage",
      ),
    };

    const validationErrors = cleanErrors(rawErrors) as Record<string, string>;
    if (hasErrors(validationErrors)) {
      setLocalErrors(validationErrors);
      toast.error(firstError(validationErrors) || "Please fix the errors before saving.");
      return;
    }
    setLocalErrors({});

    const payload: any = {
      ...(name.trim() ? { name: name.trim() } : {}),
      course,
      level: level || null,
      syllabus: syllabus || null,
      total_amount: finalTotalAmount,
      token_amount: parseFloat(tokenAmount || "0"),
      icsi_registration_fees: (isCseet || isCsProfessional) ? parseFloat(icsiRegistrationFees || "0") : 0,
      icsi_exam_fees: isSpecialLevel ? parseFloat(icsiExamFees || "0") : 0,
      icsi_registration_fees_via_cseet: isCsExecutive ? parseFloat(icsiRegistrationFeesViaCseet || "0") : 0,
      icsi_registration_fees_direct: isCsExecutive ? parseFloat(icsiRegistrationFeesDirect || "0") : 0,
      institute_fees_both_modules: finalTotalAmount,
      institute_fees_all_modules: finalTotalAmount,
      institute_fees_module_1: mod1,
      institute_fees_module_2: mod2,
      institute_fees_module_3: mod3,
      institute_fees_module_4: mod4,
      institute_fees_module_5: mod5,
      after_24_hours_till_15_days_amount: after24Val,
      installment_months: sortedUniqueMonths,
      installment_charge_percent: (Number.isFinite(chargePctVal) ? chargePctVal : 1).toFixed(2),
      schofee_processing_fee_percent: (Number.isFinite(processingFeePctVal)
        ? processingFeePctVal
        : 1
      ).toFixed(2),
      group_module: null,
      attempt,
      year,
      course_tenure: courseTenure.trim()
        ? /^\d+$/.test(courseTenure.trim())
          ? Number(courseTenure.trim())
          : courseTenure.trim()
        : null,
      description: description.trim(),
      is_active: isActive,
      is_combo: isCombo,
    };

    onSubmit(payload);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">
            {isEdit ? "Edit Fee Structure" : "Create Fee Structure"}
          </SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Modify the details for this fee structure."
              : "Set up a new fee structure for a course and level combination."}
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Course *</Label>
              <Select value={course} onValueChange={(val) => {
                setCourse(val);
                setLevel("");
                setAttempt("");
                clearFieldError("course");
              }}>
                <SelectTrigger className={errorInputClass(Boolean(getFieldError("course")), "mt-1")}>
                  <SelectValue placeholder="Select Course" />
                </SelectTrigger>
                <SelectContent>
                  {courses?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={getFieldError("course")} />
            </div>
            <div>
              <Label>Level</Label>
              <Select
                value={level}
                onValueChange={(val) => {
                  setLevel(val);
                  setSyllabus("");
                  setSyllabusModules([]);
                }}
                disabled={!course || levelsLoading}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder={levelsLoading ? "Loading..." : "Select Level"} />
                </SelectTrigger>
                <SelectContent>
                  {levels?.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!isCseet && (
            <div>
              <Label>Syllabus</Label>
              <Select
                value={syllabus}
                onValueChange={(val) => {
                  setSyllabus(val);
                }}
                disabled={!level || syllabusesLoading}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue
                    placeholder={
                      !level
                        ? "Select Level First"
                        : syllabusesLoading
                        ? "Loading syllabuses..."
                        : "Select Syllabus (Optional)"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {syllabuses.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name} {s.modules_count ? `(${s.modules_count} Modules)` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Attempt *</Label>
              <Select
                value={attempt}
                onValueChange={(val) => {
                  setAttempt(val);
                  clearFieldError("attempt");
                }}
              >
                <SelectTrigger className={errorInputClass(Boolean(getFieldError("attempt")), "mt-1")}>
                  <SelectValue placeholder="Select Attempt" />
                </SelectTrigger>
                <SelectContent>
                  {attemptOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={getFieldError("attempt")} />
            </div>
            <div>
              <Label>Year *</Label>
              <Select
                value={year}
                onValueChange={(val) => {
                  setYear(val);
                  clearFieldError("year");
                }}
              >
                <SelectTrigger className={errorInputClass(Boolean(getFieldError("year")), "mt-1")}>
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((y) => (
                    <SelectItem key={y} value={y}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={getFieldError("year")} />
            </div>
          </div>

          <div>
            <Label htmlFor="fs-course-tenure">Course Tenure</Label>
            <Input
              id="fs-course-tenure"
              type="text"
              maxLength={50}
              value={courseTenure}
              onChange={(e) => {
                setCourseTenure(e.target.value);
                clearFieldError("course_tenure");
              }}
              placeholder="e.g. 6 or 6 Months"
              className={errorInputClass(Boolean(getFieldError("course_tenure")), "mt-1")}
            />
            <FieldError message={getFieldError("course_tenure")} />
          </div>
          {isCseet && (
            <div className="flex items-center justify-between p-3 rounded-xl border border-purple-200 bg-purple-50/50 dark:bg-purple-950/20 dark:border-purple-800">
              <div className="space-y-0.5">
                <Label htmlFor="fs-combo" className="text-sm font-semibold text-purple-900 dark:text-purple-200 flex items-center gap-1.5 cursor-pointer">
                  <span>Combo Offer (CSEET + CS Executive)</span>
                  <span className="text-[10px] bg-purple-200 dark:bg-purple-800 text-purple-800 dark:text-purple-100 font-mono px-1.5 py-0.5 rounded font-semibold">is_combo</span>
                </Label>
                <p className="text-xs text-purple-700/80 dark:text-purple-300">
                  Direct package price for CSEET + CS Executive combo.
                </p>
              </div>
              <input
                id="fs-combo"
                type="checkbox"
                checked={isCombo}
                onChange={(e) => {
                  setIsCombo(e.target.checked);
                  if (e.target.checked && !description) {
                    setDescription("CSEET and CS Executive combo offer");
                  }
                }}
                className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
              />
            </div>
          )}

          <div>
            <Label htmlFor="fs-desc">Description</Label>
            <Textarea
              id="fs-desc"
              value={description}
              maxLength={500}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Standard annual fee description..."
              rows={2}
              className="mt-1"
            />
          </div>

          {isCseet && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="fs-icsi-reg">ICSI Reg. Fees</Label>
                <Input
                  id="fs-icsi-reg"
                  type="text"
                  inputMode="decimal"
                  value={icsiRegistrationFees}
                  onChange={(e) => {
                    setIcsiRegistrationFees(sanitizeDecimal(e.target.value));
                    clearFieldError("icsi_registration_fees");
                  }}
                  placeholder="0.00"
                  className={errorInputClass(Boolean(getFieldError("icsi_registration_fees")), "mt-1")}
                />
                <FieldError message={getFieldError("icsi_registration_fees")} />
              </div>
              <div>
                <Label htmlFor="fs-icsi-exam">ICSI Exam Fees</Label>
                <Input
                  id="fs-icsi-exam"
                  type="text"
                  inputMode="decimal"
                  value={icsiExamFees}
                  onChange={(e) => {
                    setIcsiExamFees(sanitizeDecimal(e.target.value));
                    clearFieldError("icsi_exam_fees");
                  }}
                  placeholder="0.00"
                  className={errorInputClass(Boolean(getFieldError("icsi_exam_fees")), "mt-1")}
                />
                <FieldError message={getFieldError("icsi_exam_fees")} />
              </div>
            </div>
          )}

          {isCsExecutive && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="fs-icsi-reg-cseet">ICSI Reg. Fees (Via CSEET)</Label>
                  <Input
                    id="fs-icsi-reg-cseet"
                    type="text"
                    inputMode="decimal"
                    value={icsiRegistrationFeesViaCseet}
                    onChange={(e) => {
                      setIcsiRegistrationFeesViaCseet(sanitizeDecimal(e.target.value));
                      clearFieldError("icsi_registration_fees_via_cseet");
                    }}
                    placeholder="0.00"
                    className={errorInputClass(Boolean(getFieldError("icsi_registration_fees_via_cseet")), "mt-1")}
                  />
                  <FieldError message={getFieldError("icsi_registration_fees_via_cseet")} />
                </div>
                <div>
                  <Label htmlFor="fs-icsi-reg-direct">ICSI Reg. Fees (Direct)</Label>
                  <Input
                    id="fs-icsi-reg-direct"
                    type="text"
                    inputMode="decimal"
                    value={icsiRegistrationFeesDirect}
                    onChange={(e) => {
                      setIcsiRegistrationFeesDirect(sanitizeDecimal(e.target.value));
                      clearFieldError("icsi_registration_fees_direct");
                    }}
                    placeholder="0.00"
                    className={errorInputClass(Boolean(getFieldError("icsi_registration_fees_direct")), "mt-1")}
                  />
                  <FieldError message={getFieldError("icsi_registration_fees_direct")} />
                </div>
              </div>
              <div>
                <Label htmlFor="fs-icsi-exam">ICSI Exam Fees (Per Module)</Label>
                <Input
                  id="fs-icsi-exam"
                  type="text"
                  inputMode="decimal"
                  value={icsiExamFees}
                  onChange={(e) => {
                    setIcsiExamFees(sanitizeDecimal(e.target.value));
                    clearFieldError("icsi_exam_fees");
                  }}
                  placeholder="0.00 (per module)"
                  className={errorInputClass(Boolean(getFieldError("icsi_exam_fees")), "mt-1")}
                />
                <FieldError message={getFieldError("icsi_exam_fees")} />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Exam fee charged per module.
                  {parseFloat(icsiExamFees || "0") > 0 && renderedModules.length > 0 && (
                    <span className="font-medium text-foreground ml-1">
                      (Total: ₹{(parseFloat(icsiExamFees) * renderedModules.length).toLocaleString("en-IN")} for all {renderedModules.length} modules)
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

          {isCsProfessional && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="fs-icsi-reg">ICSI Registration Fees</Label>
                <Input
                  id="fs-icsi-reg"
                  type="text"
                  inputMode="decimal"
                  value={icsiRegistrationFees}
                  onChange={(e) => {
                    setIcsiRegistrationFees(sanitizeDecimal(e.target.value));
                    clearFieldError("icsi_registration_fees");
                  }}
                  placeholder="0.00"
                  className={errorInputClass(Boolean(getFieldError("icsi_registration_fees")), "mt-1")}
                />
                <FieldError message={getFieldError("icsi_registration_fees")} />
              </div>
              <div>
                <Label htmlFor="fs-icsi-exam">ICSI Exam Fees (Per Module)</Label>
                <Input
                  id="fs-icsi-exam"
                  type="text"
                  inputMode="decimal"
                  value={icsiExamFees}
                  onChange={(e) => {
                    setIcsiExamFees(sanitizeDecimal(e.target.value));
                    clearFieldError("icsi_exam_fees");
                  }}
                  placeholder="0.00 (per module)"
                  className={errorInputClass(Boolean(getFieldError("icsi_exam_fees")), "mt-1")}
                />
                <FieldError message={getFieldError("icsi_exam_fees")} />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Exam fee charged per module.
                  {parseFloat(icsiExamFees || "0") > 0 && renderedModules.length > 0 && (
                    <span className="font-medium text-foreground ml-1">
                      (Total: ₹{(parseFloat(icsiExamFees) * renderedModules.length).toLocaleString("en-IN")} for all {renderedModules.length} modules)
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

          {hasModules && (
            <div className="space-y-3 p-3 bg-muted/20 rounded-lg border border-border/60">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Module Breakdown Fees
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    {syllabusModules.length > 0
                      ? `Dynamic modules from syllabus (${syllabusModules.length} Modules)`
                      : "Enter individual module fees. All Modules fee will auto-calculate."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {renderedModules.map((m) => {
                  const modKey = `institute_fees_module_${m.index}`;
                  const modErr = getFieldError(modKey);
                  return (
                    <div key={m.index}>
                      <Label htmlFor={`fs-inst-mod${m.index}`}>{m.name} Fee</Label>
                      <Input
                        id={`fs-inst-mod${m.index}`}
                        type="text"
                        inputMode="decimal"
                        value={getModuleVal(m.index)}
                        onChange={(e) => {
                          setModuleVal(m.index, sanitizeDecimal(e.target.value));
                          clearFieldError(modKey);
                        }}
                        onBlur={handleModuleBlur}
                        placeholder="0.00"
                        className={errorInputClass(Boolean(modErr), "mt-1")}
                      />
                      <FieldError message={modErr} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="fs-amount">
              {hasModules ? "All Modules Fee *" : "Institute Fee *"}
            </Label>
            <Input
              id="fs-amount"
              type="text"
              inputMode="decimal"
              value={totalAmount}
              onChange={(e) => {
                setTotalAmount(sanitizeDecimal(e.target.value));
                clearFieldError("total_amount");
                clearFieldError("token_amount");
              }}
              placeholder="0.00"
              className={errorInputClass(Boolean(getFieldError("total_amount")), "mt-1")}
            />
            <FieldError message={getFieldError("total_amount")} />
            {hasModules && (
              <p className="text-[11px] text-muted-foreground mt-1">
                Enter the total fee for all modules combined.
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="fs-token-amount">Token Amount</Label>
            <Input
              id="fs-token-amount"
              type="text"
              inputMode="decimal"
              value={tokenAmount}
              onChange={(e) => {
                setTokenAmount(sanitizeDecimal(e.target.value));
                clearFieldError("token_amount");
              }}
              placeholder="0.00"
              className={errorInputClass(Boolean(getFieldError("token_amount")), "mt-1")}
            />
            <FieldError message={getFieldError("token_amount")} />
            <p className="text-[11px] text-muted-foreground mt-1">
              Token amount collected during online admission. Students choosing Token Payment receive a Razorpay link for this amount, with the remaining balance due within 15 days.
            </p>
          </div>

          <div>
            <Label htmlFor="fs-after-24h">After 24 Hours Till 15 Days Amount (Optional)</Label>
            <Input
              id="fs-after-24h"
              type="text"
              inputMode="decimal"
              value={after24HoursTill15DaysAmount}
              onChange={(e) => {
                setAfter24HoursTill15DaysAmount(sanitizeDecimal(e.target.value));
                clearFieldError("after_24_hours_till_15_days_amount");
              }}
              placeholder="Leave blank if not applicable"
              className={errorInputClass(Boolean(getFieldError("after_24_hours_till_15_days_amount")), "mt-1")}
            />
            <FieldError message={getFieldError("after_24_hours_till_15_days_amount")} />
          </div>

          <div className="space-y-3 p-3 bg-muted/20 rounded-lg border border-border/60">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Installment Plan Options (Month-Based)
              </h4>
              <p className="text-[11px] text-muted-foreground">
                Configure available installment month options (e.g. 2, 4, 6) and the per-installment surcharge percentage (default 1.00%).
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fs-inst-month-input">Installment Months</Label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {[2, 3, 4, 6, 9, 12].map((m) => {
                  const selected = installmentMonths.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setInstallmentMonths((prev) =>
                          prev.includes(m)
                            ? prev.filter((x) => x !== m)
                            : [...prev, m].sort((a, b) => a - b)
                        );
                        clearFieldError("installment_months");
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                        selected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-foreground border-border hover:bg-muted"
                      }`}
                    >
                      {m} mo
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Input
                  id="fs-inst-month-input"
                  type="text"
                  inputMode="numeric"
                  value={monthInput}
                  onChange={(e) => {
                    setMonthInput(e.target.value.replace(/\D/g, ""));
                    clearFieldError("installment_months");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const val = parseInt(monthInput, 10);
                      if (Number.isFinite(val) && val > 0) {
                        setInstallmentMonths((prev) =>
                          Array.from(new Set([...prev, val])).sort((a, b) => a - b)
                        );
                        setMonthInput("");
                      }
                    }
                  }}
                  placeholder="Custom months (e.g. 5)"
                  className="h-9"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 shrink-0"
                  onClick={() => {
                    const val = parseInt(monthInput, 10);
                    if (!Number.isFinite(val) || val <= 0) {
                      toast.error("Enter a positive whole number of months.");
                      return;
                    }
                    setInstallmentMonths((prev) =>
                      Array.from(new Set([...prev, val])).sort((a, b) => a - b)
                    );
                    setMonthInput("");
                  }}
                >
                  Add
                </Button>
              </div>
              {installmentMonths.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {installmentMonths.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-semibold border border-primary/20"
                    >
                      {m} Months
                      <button
                        type="button"
                        className="hover:text-destructive ml-0.5"
                        onClick={() =>
                          setInstallmentMonths((prev) => prev.filter((x) => x !== m))
                        }
                        aria-label={`Remove ${m} months`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <FieldError message={getFieldError("installment_months")} />
            </div>

            <div>
              <Label htmlFor="fs-inst-charge">Installment Charge (%) Per Installment</Label>
              <Input
                id="fs-inst-charge"
                type="text"
                inputMode="decimal"
                value={installmentChargePercent}
                onChange={(e) => {
                  setInstallmentChargePercent(sanitizeDecimal(e.target.value));
                  clearFieldError("installment_charge_percent");
                }}
                placeholder="1.00"
                className={errorInputClass(Boolean(getFieldError("installment_charge_percent")), "mt-1")}
              />
              <FieldError message={getFieldError("installment_charge_percent")} />
              <p className="text-[11px] text-muted-foreground mt-1">
                Default is 1.00% added per installment (rounded to the nearest whole rupee).
              </p>
            </div>

            <div>
              <Label htmlFor="fs-schofee-fee">SchoFee Processing Fee (%)</Label>
              <Input
                id="fs-schofee-fee"
                type="text"
                inputMode="decimal"
                value={schofeeProcessingFeePercent}
                onChange={(e) => {
                  setSchofeeProcessingFeePercent(sanitizeDecimal(e.target.value));
                  clearFieldError("schofee_processing_fee_percent");
                }}
                placeholder="1.00"
                className={errorInputClass(Boolean(getFieldError("schofee_processing_fee_percent")), "mt-1")}
              />
              <FieldError message={getFieldError("schofee_processing_fee_percent")} />
              <p className="text-[11px] text-muted-foreground mt-1">
                Applied once on (Institute Fee + ICSI Fees) when building month-wise SchoFee courses.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              id="fs-active"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <Label htmlFor="fs-active" className="cursor-pointer select-none">
              Is Active
            </Label>
          </div>
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={loading}
            className="bg-primary hover:bg-primary-dark text-primary-foreground"
          >
            {loading ? "Saving..." : "Save"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
