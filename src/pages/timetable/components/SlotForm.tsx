import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Lock, Check, ChevronsUpDown, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useDispatch } from "react-redux";
import { API } from "@/service/api";
import { dropdownActions } from "@/redux/actions";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import { sanitizeDecimal } from "@/utils/formValidation";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SessionType = "regular" | "class_test" | "prelim" | "practice" | "custom";

const SESSION_TYPES: { value: SessionType; label: string; color: string }[] = [
  { value: "regular",    label: "Regular",    color: "bg-[#E3F2FD] text-[#1E88E5]" },
  { value: "class_test", label: "Class Test", color: "bg-[#FFF3E0] text-[#FB8C00]" },
  { value: "prelim",     label: "Prelim",     color: "bg-[#FFEBEE] text-[#E53935]" },
  { value: "practice",   label: "Practice",   color: "bg-[#E8F5E9] text-[#43A047]" },
  { value: "custom",     label: "Special Session", color: "bg-[#F3E5F5] text-[#8E24AA]" },
];

const SLOT_CODES = [
  { value: "P1", label: "P1  08:00 – 10:00", start: "08:00", end: "10:00" },
  { value: "P2", label: "P2  10:15 – 12:15", start: "10:15", end: "12:15" },
  { value: "P3", label: "P3  12:45 – 14:45", start: "12:45", end: "14:45" },
  { value: "P4", label: "P4  15:00 – 17:00", start: "15:00", end: "17:00" },
];

const DAY_OPTIONS = [
  { value: "0", label: "Monday" },
  { value: "1", label: "Tuesday" },
  { value: "2", label: "Wednesday" },
  { value: "3", label: "Thursday" },
  { value: "4", label: "Friday" },
  { value: "5", label: "Saturday" },
  { value: "6", label: "Sunday" },
];

// ─── Zod Schema ───────────────────────────────────────────────────────────────

const schema = z.object({
  session_type:       z.enum(["regular", "class_test", "prelim", "practice", "custom"]),
  batch:              z.string().min(1, "Batch is required"),
  subject:            z.string().optional(),
  faculty:            z.string().optional(),
  classroom:          z.string().optional(),
  session_name:       z.string().optional(),

  // regular only
  slot_code:          z.string().optional(),
  day_of_week:        z.string().optional(),
  is_recurring:       z.boolean().optional(),
  effective_from:     z.string().optional(),
  effective_to:       z.string().optional(),

  // non-regular
  session_date:       z.string().optional(),
  start_time:         z.string().optional(),
  end_time:           z.string().optional(),

  // UUIDs as comma-separated strings (UI) — split before submitting
  chapters:           z.string().optional(), // comma-sep UUIDs
  examiners:          z.string().optional(), // comma-sep UUIDs
  paper_checkers:     z.string().optional(), // comma-sep UUIDs


  // exam_data sub-fields — shown when session needs exam
  exam_title:               z.string().optional(),
  exam_type:                z.enum(["mcq", "subjective"]).optional(),
  exam_mode:                z.enum(["online", "offline"]).optional(),
  exam_total_marks:         z.string().optional(),
  exam_pass_marks:          z.string().optional(),
  exam_instructions:        z.string().optional(),
  exam_result_release_mode: z.enum(["instant", "manual"]).optional(),
  selected_papers:          z.string().optional(), // comma-sep UUIDs
}).superRefine((data, ctx) => {
  if (["regular", "class_test", "prelim", "practice"].includes(data.session_type) && !data.faculty) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["faculty"], message: "Faculty is required" });
  }
  if (data.session_type === "regular") {
    if (!data.slot_code) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slot_code"], message: "Slot Code is required" });
    }
    if (!data.day_of_week) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["day_of_week"], message: "Day of Week is required" });
    }
    if (data.effective_from && data.effective_to && data.effective_to < data.effective_from) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["effective_to"], message: "Effective To cannot be earlier than Effective From" });
    }
  } else {
    if (!data.session_date) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["session_date"], message: "Date is required" });
    }
    if (!data.start_time) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["start_time"], message: "Start time is required" });
    }
    if (data.session_type === "prelim" && !data.end_time) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["end_time"], message: "End time is required" });
    }
    if ((data.session_type === "prelim" || data.session_type === "custom") && data.start_time && data.end_time && data.end_time <= data.start_time) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["end_time"], message: "End time must be after start time" });
    }
  }

  const needsExam = data.session_type === "class_test" || data.session_type === "prelim";
  const hasExam = needsExam || (data.session_type === "custom" && Boolean(data.exam_title?.trim()));
  if (hasExam) {
    if (needsExam && !data.exam_title?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["exam_title"], message: "Exam title is required" });
    }
    const totalRaw = (data.exam_total_marks ?? "").trim();
    const totalNum = Number(totalRaw);
    if (!totalRaw || Number.isNaN(totalNum) || totalNum <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["exam_total_marks"], message: "Total marks must be greater than 0" });
    }
    const passRaw = (data.exam_pass_marks ?? "").trim();
    const passNum = Number(passRaw);
    if (!passRaw || Number.isNaN(passNum) || passNum < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["exam_pass_marks"], message: "Passing marks must be 0 or greater" });
    } else if (!Number.isNaN(totalNum) && totalNum > 0 && passNum > totalNum) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["exam_pass_marks"], message: `Passing marks cannot exceed total marks (${totalNum})` });
    }
  }
});

export type SlotFormValues = z.infer<typeof schema>;

// ─── Helper ───────────────────────────────────────────────────────────────────

function csvToArray(val?: string): string[] {
  return (val || "").split(",").map(s => s.trim()).filter(Boolean);
}

export function buildSlotPayload(values: SlotFormValues): Record<string, any> {
  const base: Record<string, any> = {
    batch:        values.batch,
    session_type: values.session_type,
    session_name: values.session_name || undefined,
    subject:      values.subject || undefined,
    faculty:      values.faculty || undefined,
    classroom:    values.classroom || undefined,
    chapters:     csvToArray(values.chapters),
  };

  if (values.session_type === "regular") {
    base.slot_code    = values.slot_code;
    base.day_of_week  = Number(values.day_of_week);
    base.is_recurring = values.is_recurring ?? true;
    if (values.effective_from) base.effective_from = values.effective_from;
    if (values.effective_to)   base.effective_to   = values.effective_to;
    if (values.session_date)   base.session_date   = values.session_date;
  } else {
    base.session_date = values.session_date;
    base.start_time   = values.start_time ? values.start_time + ":00" : undefined;
    if (values.session_type === "prelim" || values.session_type === "custom") {
      base.end_time = values.end_time ? values.end_time + ":00" : undefined;
    }
  }

  if (["class_test", "prelim"].includes(values.session_type)) {
    base.examiners      = csvToArray(values.examiners);
    base.paper_checkers = csvToArray(values.paper_checkers);
    base.exam_data = {
      title:               values.exam_title,
      exam_type:           values.exam_type,
      exam_mode:           values.exam_mode,
      total_marks:         Number(values.exam_total_marks),
      pass_marks:          Number(values.exam_pass_marks),
      instructions:        values.exam_instructions,
      result_release_mode: (values.exam_mode === "online" && values.exam_type === "mcq") ? "instant" : "manual",
      selected_papers:     csvToArray(values.selected_papers),
    };
  }

  if (values.session_type === "practice") {
    base.examiners = csvToArray(values.examiners);
  }

  if (values.session_type === "custom" && values.exam_title) {
    base.examiners      = csvToArray(values.examiners);
    base.paper_checkers = csvToArray(values.paper_checkers);
    base.exam_data = {
      title:               values.exam_title,
      exam_type:           values.exam_type,
      exam_mode:           values.exam_mode,
      total_marks:         Number(values.exam_total_marks),
      pass_marks:          Number(values.exam_pass_marks),
      instructions:        values.exam_instructions,
      result_release_mode: (values.exam_mode === "online" && values.exam_type === "mcq") ? "instant" : "manual",
      selected_papers:     csvToArray(values.selected_papers),
    };
  }

  return base;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface SlotFormProps {
  defaultValues?: Partial<SlotFormValues>;
  /** Fields that are pre-filled from grid context and should NOT be editable */
  lockedFields?:  (keyof SlotFormValues)[];
  batches:        { id: string; name: string }[];
  subjects:       { id: string; name: string; level_id?: string; level_name?: string; course_level_name?: string; level?: any }[];
  levels?:        any[];
  facultyList:    { id: string; name: string; employee_id?: string; levels?: any[] }[];
  classrooms:     { id: string; name: string }[];
  chapters:       { id: string; name: string; order: number; subject?: string }[];
  papers?:        { id: string; name: string; subject?: string; file?: string }[];
  examinersList?: { id: string; name: string; employee_id?: string; levels?: any[] }[];
  paperCheckersList?: { id: string; name: string; employee_id?: string; levels?: any[] }[];
  loading:        boolean;
  onSubmit:       (payload: Record<string, any>, values: SlotFormValues) => void;
  onCancel:       () => void;
  isEdit?:        boolean;
}

// ─── Reusable Field ──────────────────────────────────────────────────────────

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label className="text-xs text-muted-foreground">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</Label>
      {children}
      <FieldError message={error} />
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SlotForm({
  defaultValues, lockedFields = [], batches, subjects, levels, facultyList, classrooms,
  chapters, papers = [], examinersList = [], paperCheckersList = [], loading, onSubmit, onCancel, isEdit,
}: SlotFormProps) {
  const { control, register, handleSubmit, watch, setValue, formState: { errors } } = useForm<SlotFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      session_type: "regular",
      is_recurring: true,
      exam_type: "mcq",
      exam_mode: "offline",
      exam_result_release_mode: "manual",
      ...defaultValues,
    },
  });

  const dispatch = useDispatch();
  const toast = useToast();

  const isLocked = (field: keyof SlotFormValues) => lockedFields.includes(field);

  const sessionType = watch("session_type");
  const selectedSubject = watch("subject");

  const isRegular    = sessionType === "regular";
  const isClassTest  = sessionType === "class_test";
  const isPrelim     = sessionType === "prelim";
  const isPractice   = sessionType === "practice";
  const isCustom     = sessionType === "custom";
  const needsExam        = isClassTest || isPrelim;
  const needsChapters    = true; // chapters available for all session types
  const needsExaminers   = isClassTest || isPrelim || isPractice || isCustom;
  const needsPaperCheck  = isClassTest || isPrelim || isCustom;
  const customExamOpt    = isCustom;

  // Filter chapters by selected subject
  const filteredChapters = selectedSubject
    ? chapters.filter(c => !c.subject || c.subject === selectedSubject)
    : [];

  // Filter papers by selected subject
  const filteredPapers = selectedSubject
    ? papers.filter(p => p.subject === selectedSubject)
    : [];

  const selectedBatchId = watch("batch");
  const selectedBatch = batches.find((b: any) => b.id === selectedBatchId);
  const selectedBatchName = selectedBatch?.name?.toLowerCase() || "";


  
  const isCSEET = selectedBatchName.includes("cseet");
  const isExecutive = selectedBatchName.includes("executive");
  const isProfessional = selectedBatchName.includes("professional");
  const hasRecognizedLevel = isCSEET || isExecutive || isProfessional;

  const matchesBatchLevel = (targetStr: string | undefined | null) => {
    if (!targetStr) return false;
    const lowerTarget = targetStr.toLowerCase();
    if (isCSEET && lowerTarget.includes("cseet")) return true;
    if (isExecutive && lowerTarget.includes("executive")) return true;
    if (isProfessional && lowerTarget.includes("professional")) return true;
    return false;
  };

  const filteredSubjects = subjects.filter((subject: any) => {
    if (!selectedBatchId || !hasRecognizedLevel) return true;
    
    let subjectLevelName = subject.level_name || subject.course_level_name || subject.level?.name;
    
    if (!subjectLevelName && subject.level_id && levels && levels.length > 0) {
      const foundLevel = levels.find(l => l.id === subject.level_id);
      if (foundLevel) {
        subjectLevelName = foundLevel.name;
      }
    }
    
    if (subjectLevelName && typeof subjectLevelName === 'string') {
      return matchesBatchLevel(subjectLevelName);
    }
    
    if (subject.level && typeof subject.level === 'object' && subject.level.name) {
      return matchesBatchLevel(subject.level.name);
    }
    
    if (subject.name && typeof subject.name === 'string') {
      if (matchesBatchLevel(subject.name)) return true;
    }
    
    return true; // Fallback to showing it instead of hiding if we can't determine the level
  });

  const [internalExaminers, setInternalExaminers] = useState<any[]>(examinersList || []);
  const [internalPaperCheckers, setInternalPaperCheckers] = useState<any[]>(paperCheckersList || []);

  useEffect(() => {
    if (examinersList && examinersList.length > 0) {
      setInternalExaminers(examinersList);
    }
  }, [examinersList]);

  useEffect(() => {
    if (paperCheckersList && paperCheckersList.length > 0) {
      setInternalPaperCheckers(paperCheckersList);
    }
  }, [paperCheckersList]);

  useEffect(() => {
    if (!examinersList || examinersList.length === 0) {
      dispatch({
        type: dropdownActions.GET_DROPDOWN,
        method: "GET",
        endPoint: "/api/auth/users/?role=exam_supervisor",
        auth: true,
        getResponse: (res: any) => {
          const raw = res?.data?.results || res?.results || res?.data || res;
          let list = Array.isArray(raw) ? raw : [];
          if (list.length === 0) {
            dispatch({
              type: dropdownActions.GET_DROPDOWN,
              method: "GET",
              endPoint: "/api/auth/users/",
              auth: true,
              getResponse: (allRes: any) => {
                const allRaw = allRes?.data?.results || allRes?.results || allRes?.data || allRes;
                const allList = Array.isArray(allRaw) ? allRaw : [];
                const matched = allList.filter((u: any) => {
                  const r = (u.role || "").toLowerCase();
                  const addRoles = Array.isArray(u.additional_roles) ? u.additional_roles.map((ar: any) => String(ar).toLowerCase()) : [];
                  return r === "exam_supervisor" || r === "supervisor" || addRoles.includes("exam_supervisor") || addRoles.includes("supervisor");
                });
                if (matched.length > 0) {
                  setInternalExaminers(matched.map((item: any) => ({
                    id: String(item.id),
                    name: item.full_name || item.name || `${item.first_name || ""} ${item.last_name || ""}`.trim() || item.username || item.email || "Supervisor",
                    employee_id: item.employee_id,
                    role: item.role,
                    levels: item.levels || (item.level ? [item.level] : []),
                    levels_details: item.levels_details,
                  })));
                }
              },
              getError: () => {},
            } as any);
          } else {
            setInternalExaminers(list.map((item: any) => ({
              id: String(item.id),
              name: item.full_name || item.name || `${item.first_name || ""} ${item.last_name || ""}`.trim() || item.username || item.email || "Supervisor",
              employee_id: item.employee_id,
              role: item.role,
              levels: item.levels || (item.level ? [item.level] : []),
              levels_details: item.levels_details,
            })));
          }
        },
        getError: () => {},
      } as any);
    }
  }, [examinersList, dispatch]);

  const filterStaffByLevel = (staffList: any[]) => {
    return staffList.filter((staff: any) => {
      if (!selectedBatchId || !hasRecognizedLevel) return true;
      if (staff.levels && Array.isArray(staff.levels) && staff.levels.length > 0) {
        const matches = staff.levels.some((lvl: any) => {
          let lvlStr = typeof lvl === 'string' ? lvl : (lvl?.name || lvl?.level_name || "");
          if (levels && levels.length > 0) {
            const foundLevel = levels.find((l: any) => String(l.id) === String(lvlStr) || String(l.id) === String(lvl?.id));
            if (foundLevel?.name) {
              lvlStr = foundLevel.name;
            }
          }
          if (staff.levels_details && Array.isArray(staff.levels_details)) {
            const foundDetail = staff.levels_details.find((d: any) => String(d.id) === String(lvlStr) || String(d.id) === String(lvl?.id));
            if (foundDetail?.name) {
              lvlStr = foundDetail.name;
            }
          }
          return matchesBatchLevel(lvlStr);
        });
        if (!matches) return false;
        return true;
      }
      return true;
    });
  };

  const filteredFacultyList = filterStaffByLevel(facultyList);

  const activeExaminers = (internalExaminers && internalExaminers.length > 0) ? internalExaminers : examinersList;
  const levelFilteredExaminers = filterStaffByLevel(activeExaminers);
  const filteredExaminersList = levelFilteredExaminers.length > 0 ? levelFilteredExaminers : activeExaminers;

  const activePaperCheckers = (internalPaperCheckers && internalPaperCheckers.length > 0) ? internalPaperCheckers : paperCheckersList;
  const levelFilteredPaperCheckers = filterStaffByLevel(activePaperCheckers);
  const filteredPaperCheckersList = levelFilteredPaperCheckers.length > 0 ? levelFilteredPaperCheckers : activePaperCheckers;

  const slotCode = watch("slot_code");
  useEffect(() => {
    if (slotCode) {
      const slot = SLOT_CODES.find(s => s.value === slotCode);
      if (slot) {
        setValue("start_time", slot.start);
        setValue("end_time", slot.end);
      }
    }
  }, [slotCode, setValue]);

  const onFormSubmit = (values: SlotFormValues) => {
    // Re-inject locked fields to ensure they are never stripped by react-hook-form
    lockedFields.forEach((field) => {
      if (defaultValues?.[field] !== undefined) {
        (values as any)[field] = defaultValues[field];
      }
    });
    console.log("Submitting form values:", values);
    const payload = buildSlotPayload(values);
    console.log("Built payload:", payload);
    onSubmit(payload, values);
  };

  const onFormInvalid = (fieldErrors: any) => {
    const firstMsg = Object.values(fieldErrors).find((e: any) => e?.message) as any;
    if (firstMsg?.message) {
      toast.error(firstMsg.message);
    } else {
      toast.error("Please fix the validation errors in the form.");
    }
  };
  // ── Resolve display labels for locked fields ───────────────────────────────
  const getBatchName = (id?: string) => batches.find(b => b.id === id)?.name ?? id ?? "—";
  const getDayLabel = (val?: string) => DAY_OPTIONS.find(d => d.value === val)?.label ?? val ?? "—";
  const getSlotLabel = (val?: string) => SLOT_CODES.find(s => s.value === val)?.label ?? val ?? "—";

  // ─── Locked Field Display ──────────────────────────────────────────────────
  const LockedDisplay = ({ label, value, name, rawValue }: { label: string; value: string; name?: keyof SlotFormValues; rawValue?: any }) => (
    <div className="flex flex-col gap-1">
      {name && <input type="hidden" {...register(name)} value={rawValue || ""} />}
      <Label className="text-xs text-muted-foreground flex items-center gap-1">
        {label}
        <Lock className="w-3 h-3 text-muted-foreground/50" />
      </Label>
      <div className="h-9 px-3 flex items-center bg-muted/50 rounded-md text-sm text-foreground font-medium border border-border">
        {value}
      </div>
    </div>
  );

  // ─── Session Type Selector ─────────────────────────────────────────────────
  const SessionTypeRow = () => (
    <div className="space-y-2">
      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Session Type <span className="text-red-500">*</span></Label>
      <div className="flex flex-wrap gap-2">
        {SESSION_TYPES.map(st => (
          <button
            key={st.value}
            type="button"
            disabled={isLocked("session_type")}
            onClick={() => !isLocked("session_type") && setValue("session_type", st.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all
              ${isLocked("session_type") ? "cursor-not-allowed opacity-70" : "cursor-pointer"}
              ${sessionType === st.value
                ? `${st.color} border-current`
                : "bg-white border-border text-muted-foreground hover:border-muted-foreground"}`}
          >
            {st.label}
          </button>
        ))}
      </div>
      {/* Info hint per type */}
      <div className="flex items-start gap-1.5 text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2">
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        {isRegular   && "Regular lecture. Pick a slot code (P1–P4) — start/end time is auto-filled."}
        {isClassTest && "Class test. Exam record is auto-created. Chapters must have order ≤ 2."}
        {isPrelim    && "Prelim exam. Set custom start and end time. Exam record auto-created."}
        {isPractice  && "Practice session. No paper checkers or exam data allowed."}
        {isCustom    && "Special Session. Optionally attach an exam by filling the Exam Details section."}
      </div>
    </div>
  );

  const renderExaminersField = (required = true) => (
    <Field label="Exam Supervisors" required={required} error={errors.examiners?.message}>
      <Controller
        name="examiners"
        control={control}
        render={({ field }) => {
          const selectedIds = csvToArray(field.value);
          const allKnownExaminers = [...filteredExaminersList, ...activeExaminers];

          const toggleSupervisor = (id: string) => {
            const exists = selectedIds.includes(id);
            const nextIds = exists
              ? selectedIds.filter((s) => s !== id)
              : [...selectedIds, id];
            field.onChange(nextIds.join(", "));
          };

          return (
            <Popover modal={true}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  className="w-full justify-between font-normal text-sm min-h-[36px] h-auto px-2.5 py-1.5"
                >
                  {selectedIds.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 text-left">
                      {selectedIds.map((id) => {
                        const sup = allKnownExaminers.find((e) => String(e.id) === String(id));
                        const label = sup
                          ? `${sup.name || sup.full_name || sup.username || sup.email || id}${sup.employee_id ? ` (${sup.employee_id})` : ""}`
                          : id;
                        return (
                          <Badge
                            key={id}
                            variant="secondary"
                            className="text-xs font-medium bg-primary/10 text-primary hover:bg-primary/15 flex items-center gap-1 pr-1"
                          >
                            <span>{label}</span>
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSupervisor(id);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  toggleSupervisor(id);
                                }
                              }}
                              className="rounded-full p-0.5 hover:bg-primary/20 cursor-pointer"
                              aria-label={`Remove ${label}`}
                            >
                              <X className="w-3 h-3" />
                            </span>
                          </Badge>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Select exam supervisors...</span>
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[360px] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search exam supervisors..." />
                  <CommandList className="max-h-[220px] overflow-y-auto">
                    <CommandEmpty>No exam supervisors found.</CommandEmpty>
                    <CommandGroup>
                      {filteredExaminersList.map((fac) => {
                        const facId = String(fac.id);
                        const label = fac.name || fac.full_name || fac.username || fac.email || `Supervisor (${facId})`;
                        const displayLabel = `${label}${fac.employee_id ? ` (${fac.employee_id})` : ""}`;
                        const isSelected = selectedIds.includes(facId);
                        return (
                          <CommandItem
                            key={facId}
                            value={displayLabel}
                            onSelect={() => toggleSupervisor(facId)}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4 shrink-0",
                                isSelected ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <span>{displayLabel}</span>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          );
        }}
      />
    </Field>
  );

  const PaperCheckersField = ({ required = true }: { required?: boolean }) => (
    <Field label="Paper Checker" required={required} error={errors.paper_checkers?.message}>
      <Controller name="paper_checkers" control={control} render={({ field }) => (
        <Select value={field.value || ""} onValueChange={field.onChange}>
          <SelectTrigger className="w-full text-sm">
            <SelectValue placeholder="Select paper checker..." />
          </SelectTrigger>
          <SelectContent className="max-h-[250px]">
            {filteredPaperCheckersList.map((fac) => {
              const label = fac.name || fac.full_name || fac.username || fac.email || `Paper Checker (${fac.id})`;
              return (
                <SelectItem key={String(fac.id)} value={String(fac.id)}>
                  {label} {fac.employee_id ? `(${fac.employee_id})` : ""}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      )} />
    </Field>
  );

  return (
    <form onSubmit={handleSubmit(onFormSubmit, onFormInvalid)} className="space-y-6">

      {/* Session Type Picker */}
      <SessionTypeRow />

      {/* ── Pre-filled context banner (when coming from grid) ───────────────── */}
      {lockedFields.length > 0 && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-2.5 flex items-start gap-2">
          <Lock className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
          <span className="text-xs text-blue-700">
            Some fields are pre-filled from the timetable grid and cannot be changed.
          </span>
        </div>
      )}

      {/* ── Common Fields ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {isLocked("batch") ? (
          <LockedDisplay label="Batch" value={getBatchName(defaultValues?.batch)} name="batch" rawValue={defaultValues?.batch} />
        ) : (
          <Field label="Batch" required error={errors.batch?.message}>
            <Controller name="batch" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className={errorInputClass(Boolean(errors.batch), "h-9 text-sm")}><SelectValue placeholder="Select batch" /></SelectTrigger>
                <SelectContent>
                  {batches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
          </Field>
        )}

        <Field label="Subject">
          <Controller name="subject" control={control} render={({ field }) => (
            <Select value={field.value || ""} onValueChange={field.onChange}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select subject" /></SelectTrigger>
              <SelectContent>
                {filteredSubjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )} />
        </Field>

        <Field label="Faculty" required={isRegular || isClassTest || isPrelim || isPractice} error={errors.faculty?.message}>
          <Controller name="faculty" control={control} render={({ field }) => (
            <Select value={field.value || ""} onValueChange={field.onChange}>
              <SelectTrigger className={errorInputClass(Boolean(errors.faculty), "h-9 text-sm")}><SelectValue placeholder="Select faculty" /></SelectTrigger>
              <SelectContent>
                {filteredFacultyList.map(f => (
                  <SelectItem key={f.id} value={f.id}>{f.name} {f.employee_id ? `(${f.employee_id})` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )} />
        </Field>

        <Field label="Classroom">
          <Controller name="classroom" control={control} render={({ field }) => (
            <Select value={field.value || ""} onValueChange={field.onChange}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select classroom" /></SelectTrigger>
              <SelectContent>
                {classrooms.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )} />
        </Field>

        <Field label="Session Name" error={errors.session_name?.message}>
          <Input {...register("session_name")} maxLength={150} placeholder="e.g. Monday Morning Lecture" className={errorInputClass(Boolean(errors.session_name), "h-9 text-sm")} />
        </Field>
      </div>

      {/* ── Regular Fields ─────────────────────────────────────────────────── */}
      {isRegular && (
        <div className="space-y-4 p-4 bg-[#E3F2FD]/40 rounded-xl border border-[#90CAF9]/60">
          <div className="text-xs font-semibold text-[#1E88E5] uppercase tracking-wide">Regular Session Settings</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {isLocked("slot_code") ? (
              <LockedDisplay label="Slot Code" value={getSlotLabel(defaultValues?.slot_code)} name="slot_code" rawValue={defaultValues?.slot_code} />
            ) : (
              <Field label="Slot Code" required error={errors.slot_code?.message}>
                <Controller name="slot_code" control={control} render={({ field }) => (
                  <Select value={field.value || ""} onValueChange={field.onChange}>
                    <SelectTrigger className={errorInputClass(Boolean(errors.slot_code), "h-9 text-sm")}><SelectValue placeholder="Pick slot" /></SelectTrigger>
                    <SelectContent>
                      {SLOT_CODES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )} />
              </Field>
            )}

            {isLocked("day_of_week") ? (
              <LockedDisplay label="Day of Week" value={getDayLabel(String(defaultValues?.day_of_week))} name="day_of_week" rawValue={String(defaultValues?.day_of_week)} />
            ) : (
              <Field label="Day of Week" required error={errors.day_of_week?.message}>
                <Controller name="day_of_week" control={control} render={({ field }) => (
                  <Select value={field.value || ""} onValueChange={field.onChange}>
                    <SelectTrigger className={errorInputClass(Boolean(errors.day_of_week), "h-9 text-sm")}><SelectValue placeholder="Select day" /></SelectTrigger>
                    <SelectContent>
                      {DAY_OPTIONS.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )} />
              </Field>
            )}

            <Field label="Session Date" error={errors.session_date?.message}>
              <Input type="date" {...register("session_date")} className={errorInputClass(Boolean(errors.session_date), "h-9 text-sm")} />
            </Field>
            <Field label="Effective From" error={errors.effective_from?.message}>
              <Input type="date" {...register("effective_from")} className={errorInputClass(Boolean(errors.effective_from), "h-9 text-sm")} />
            </Field>
            <Field label="Effective To" error={errors.effective_to?.message}>
              <Input type="date" min={watch("effective_from") || undefined} {...register("effective_to")} className={errorInputClass(Boolean(errors.effective_to), "h-9 text-sm")} />
            </Field>
          </div>
          <div className="flex items-center gap-2">
            <Controller name="is_recurring" control={control} render={({ field }) => (
              <Checkbox checked={field.value} onCheckedChange={field.onChange} id="is_recurring" />
            )} />
            <label htmlFor="is_recurring" className="text-sm text-foreground cursor-pointer">Is Recurring (repeats every week)</label>
          </div>
        </div>
      )}

      {/* ── Non-Regular Date/Time Fields ───────────────────────────────────── */}
      {!isRegular && (
        <div className="space-y-4 p-4 bg-muted/30 rounded-xl border border-border">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date & Time</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Session Date" required error={errors.session_date?.message}>
              <Input type="date" {...register("session_date")} className={errorInputClass(Boolean(errors.session_date), "h-9 text-sm")} />
            </Field>
            <Field label="Start Time" required error={errors.start_time?.message}>
              <Input type="time" {...register("start_time")} className={errorInputClass(Boolean(errors.start_time), "h-9 text-sm")} />
            </Field>
            {(isPrelim || isCustom) && (
              <Field label="End Time" required={isPrelim} error={errors.end_time?.message}>
                <Input type="time" {...register("end_time")} className={errorInputClass(Boolean(errors.end_time), "h-9 text-sm")} />
              </Field>
            )}
            {(isClassTest || isPractice) && (
              <div className="flex flex-col gap-1 justify-end">
                <span className="text-xs text-muted-foreground">End time</span>
                <div className="h-9 px-3 flex items-center bg-muted/50 rounded-md text-sm text-muted-foreground border border-border">
                  {isClassTest ? "Auto (+90 min)" : "Auto-computed"}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Chapters (class_test + prelim) ─────────────────────────────────── */}
      {needsChapters && (
        <div className="space-y-3 p-4 bg-[#FFF3E0]/40 rounded-xl border border-[#FFCC80]/60">
          <div className="text-xs font-semibold text-[#FB8C00] uppercase tracking-wide">
            Chapters
          </div>
          <Field label="Select Chapters" required error={errors.chapters?.message}>
            <Controller name="chapters" control={control} render={({ field }) => {
              const selectedIds = csvToArray(field.value);
              const selectedNames = selectedIds.map(id => filteredChapters.find(c => c.id === id)?.name || id);

              return (
                <Popover modal={true}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between font-normal text-sm min-h-[36px] h-auto p-2"
                      disabled={!selectedSubject}
                    >
                      {!selectedSubject ? (
                        <span className="text-muted-foreground">Please select a subject first</span>
                      ) : selectedNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 text-left">
                          {selectedNames.map((name, i) => (
                            <Badge key={i} variant="secondary" className="text-xs font-medium bg-[#FFF3E0] text-[#FB8C00] hover:bg-[#FFE0B2]">
                              {name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Select chapters...</span>
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search chapters..." />
                      <CommandList className="max-h-[200px] overflow-y-auto">
                        <CommandEmpty>No chapters found.</CommandEmpty>
                        <CommandGroup>
                          {filteredChapters.map((chapter) => (
                            <CommandItem
                              key={chapter.id}
                              value={chapter.name}
                              onSelect={() => {
                                const isSelected = selectedIds.includes(chapter.id);
                                const newIds = isSelected
                                  ? selectedIds.filter(id => id !== chapter.id)
                                  : [...selectedIds, chapter.id];
                                field.onChange(newIds.join(", "));
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  selectedIds.includes(chapter.id) ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {chapter.name} (order {chapter.order})
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              );
            }} />
          </Field>
          {isClassTest && (
            <p className="text-xs text-[#FB8C00]/80">⚠ Class test only allows chapters with order ≤ 2</p>
          )}
        </div>
      )}

      {/* ── Examiners (For Practice Session) ───────────────────────────────── */}
      {needsExaminers && !needsExam && !customExamOpt && renderExaminersField()}



      {/* ── Exam Data (class_test, prelim = required; custom = optional) ────── */}
      {(needsExam || customExamOpt) && (
        <div className="space-y-4 p-4 bg-[#F3E5F5]/40 rounded-xl border border-[#CE93D8]/60">
          <div className="text-xs font-semibold text-[#8E24AA] uppercase tracking-wide">
            Exam Details {customExamOpt && <span className="font-normal normal-case text-[#8E24AA]/60">(optional for custom)</span>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {needsExaminers && renderExaminersField(needsExam || !!watch("exam_title"))}
            {needsPaperCheck && <PaperCheckersField required={needsExam || !!watch("exam_title")} />}
            <Field label="Exam Title" required={needsExam} error={errors.exam_title?.message}>
              <Input {...register("exam_title")} maxLength={150} placeholder="e.g. Company Law — Ch 1 & 2 Test" className={errorInputClass(Boolean(errors.exam_title), "h-9 text-sm")} />
            </Field>

            <Field label="Exam Type" required={needsExam}>
              <Controller name="exam_type" control={control} render={({ field }) => (
                <Select value={field.value || "mcq"} onValueChange={(val) => {
                  field.onChange(val);
                  if (val === "subjective") {
                    setValue("exam_mode", "offline", { shouldValidate: true });
                  }
                }}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mcq">MCQ</SelectItem>
                    <SelectItem value="subjective">Subjective</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </Field>

            <Field label="Exam Mode" required={needsExam}>
              <Controller name="exam_mode" control={control} render={({ field }) => (
                <Select value={field.value || "offline"} onValueChange={field.onChange} disabled={watch("exam_type") === "subjective"}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="offline">Offline</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </Field>

            <Field label="Total Marks (Initial)" required={needsExam} error={errors.exam_total_marks?.message}>
              <div className="relative">
                <Controller
                  name="exam_total_marks"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      min="1"
                      step="0.5"
                      value={field.value || ""}
                      onChange={(e) => field.onChange(sanitizeDecimal(e.target.value, 2))}
                      placeholder="100"
                      className={errorInputClass(Boolean(errors.exam_total_marks), "h-9 text-sm")}
                    />
                  )}
                />
                <span className="absolute -bottom-4 left-0 text-[10px] text-muted-foreground whitespace-nowrap">Auto-syncs when questions are added</span>
              </div>
            </Field>

            <Field label="Passing Marks" required={needsExam} error={errors.exam_pass_marks?.message}>
              <Controller
                name="exam_pass_marks"
                control={control}
                render={({ field }) => (
                  <Input
                    type="number"
                    min="0"
                    step="0.5"
                    value={field.value || ""}
                    onChange={(e) => field.onChange(sanitizeDecimal(e.target.value, 2))}
                    placeholder="35"
                    className={errorInputClass(Boolean(errors.exam_pass_marks), "h-9 text-sm")}
                  />
                )}
              />
            </Field>

            <Field label="Result Release Mode" required={needsExam}>
              <Controller name="exam_result_release_mode" control={control} render={({ field }) => {
                const isOnlineMcq = watch("exam_mode") === "online" && watch("exam_type") === "mcq";
                return (
                  <Select value={isOnlineMcq ? "instant" : "manual"} onValueChange={field.onChange} disabled>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="instant">Instant</SelectItem>
                    </SelectContent>
                  </Select>
                );
              }} />
            </Field>

              {/* X */}
          </div>

          <Field label="Instructions">
            <Textarea {...register("exam_instructions")} maxLength={2000} placeholder="Attempt all questions..." rows={3} className="text-sm resize-none" />
          </Field>
        </div>
      )}

      {/* ── Actions ────────────────────────────────────────────────────────── */}
      <div className="flex justify-end gap-3 pt-2 border-t border-border">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>Cancel</Button>
        <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[100px]">
          {loading ? "Saving…" : isEdit ? "Update Slot" : "Create Slot"}
        </Button>
      </div>
    </form>
  );
}
