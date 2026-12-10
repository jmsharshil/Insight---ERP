import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDropdown } from "@/hooks/useDropdown";
import { useToast } from "@/hooks/useToast";
import { getAvailableYears } from "@/lib/utils";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  FieldErrors,
  sanitizeDigits,
  validateRequired,
  validatePositiveNumber,
  validateNumberRange,
  validateDateRange,
  hasErrors,
  firstError,
} from "@/utils/formValidation";

interface Course {
  id: string;
  name: string;
  code?: string;
}

interface BatchForm {
  course: string;
  name: string;
  batch_code: string;
  group_module: "all" | "full" | "both" | "module_1" | "module_2" | "module_3" | "module_4" | "module_5" | string;
  batch_attempt: "june" | "oct" | "dec" | "feb";
  attempt_year?: string;
  branch: string;
  start_date: string;
  end_date: string;
  max_students: number;
  timing: string;
  is_active: boolean;
}

interface BatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEditing: boolean;
  batchForm: BatchForm;
  setBatchForm: (form: BatchForm) => void;
  onSave: () => void;
  courses: Course[];
}

export default function BatchDialog({
  open,
  onOpenChange,
  isEditing,
  batchForm,
  setBatchForm,
  onSave,
  courses,
}: BatchDialogProps) {
  const toast = useToast();
  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<"course" | "name" | "start_date" | "end_date" | "max_students" | "branch">
  >({});

  const selectedCourse = courses.find((c) => String(c.id) === String(batchForm.course));
  const isCseet = (selectedCourse?.name || "").toLowerCase().includes("cseet");

  const availableYears = useMemo(() => {
    return getAvailableYears(isCseet ? "cseet" : "other", batchForm.batch_attempt || "june", batchForm.group_module);
  }, [isCseet, batchForm.batch_attempt, batchForm.group_module]);

  useEffect(() => {
    if (batchForm && (!batchForm.attempt_year || !availableYears.includes(String(batchForm.attempt_year)))) {
      setBatchForm({ ...batchForm, attempt_year: availableYears[0] });
    }
  }, [availableYears]);
  const {
    options: branches,
    loading: branchesLoading,
    fetchOptions: fetchBranches,
  } = useDropdown("branches", false);

  useEffect(() => {
    if (open) {
      fetchBranches();
    } else {
      setFieldErrors({});
    }
  }, [open, fetchBranches]);

  const handleSave = () => {
    const errors: FieldErrors<"course" | "name" | "start_date" | "end_date" | "max_students" | "branch"> = {
      course: validateRequired(batchForm.course, "Course program"),
      name: validateRequired(batchForm.name, "Batch name"),
      start_date: validateRequired(batchForm.start_date, "Start date"),
      end_date:
        validateRequired(batchForm.end_date, "End date") ||
        validateDateRange(batchForm.start_date, batchForm.end_date, "Start date", "End date"),
      max_students:
        validatePositiveNumber(batchForm.max_students, true, "Max students") ||
        validateNumberRange(batchForm.max_students, 1, 10000, true, "Max students"),
      branch: validateRequired(batchForm.branch, "Branch"),
    };
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix validation errors.");
      return;
    }
    onSave();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-text-primary">
            {isEditing ? "Edit Batch Details" : "Create Student Batch"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-3">
          {/* Course Selector */}
          <div className="space-y-1">
            <Label
              htmlFor="batch-course"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Course Program <span className="text-destructive">*</span>
            </Label>
            <Select
              value={batchForm.course}
              onValueChange={(val) => {
                setBatchForm({ ...batchForm, course: val });
                if (fieldErrors.course) setFieldErrors((prev) => ({ ...prev, course: undefined }));
              }}
            >
              <SelectTrigger id="batch-course" className={errorInputClass(Boolean(fieldErrors.course), "bg-muted/10")}>
                <SelectValue placeholder="Select a course..." />
              </SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} {c.code ? `(${c.code})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.course} />
          </div>
          {/* Batch Name */}
          <div className="space-y-1">
            <Label
              htmlFor="batch-name"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Batch Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="batch-name"
              value={batchForm.name}
              maxLength={100}
              onChange={(e) => {
                setBatchForm({ ...batchForm, name: e.target.value });
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g. Batch A"
              className={errorInputClass(Boolean(fieldErrors.name))}
            />
            <FieldError message={fieldErrors.name} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Group Module */}
            <div className="space-y-1">
              <Label
                htmlFor="batch-module"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Group Module
              </Label>
              <Select
                value={batchForm.group_module}
                onValueChange={(val: any) => setBatchForm({ ...batchForm, group_module: val })}
              >
                <SelectTrigger id="batch-module" className="bg-muted/10">
                  <SelectValue placeholder="Select module" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modules</SelectItem>
                  <SelectItem value="both">Both Modules</SelectItem>
                  <SelectItem value="module_1">Module 1</SelectItem>
                  <SelectItem value="module_2">Module 2</SelectItem>
                  <SelectItem value="module_3">Module 3</SelectItem>
                  <SelectItem value="module_4">Module 4</SelectItem>
                  <SelectItem value="module_5">Module 5</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Attempt Month */}
            <div className="space-y-1">
              <Label
                htmlFor="batch-attempt"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Attempt Month
              </Label>
              <Select
                value={batchForm.batch_attempt}
                onValueChange={(val: any) => setBatchForm({ ...batchForm, batch_attempt: val })}
              >
                <SelectTrigger id="batch-attempt" className="bg-muted/10">
                  <SelectValue placeholder="Select attempt" />
                </SelectTrigger>
                <SelectContent>
                  {isCseet ? (
                    <>
                      <SelectItem value="june">June</SelectItem>
                      <SelectItem value="oct">October</SelectItem>
                      <SelectItem value="feb">February</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="june">June</SelectItem>
                      <SelectItem value="dec">December</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Attempt Year */}
            <div className="space-y-1">
              <Label
                htmlFor="batch-attempt-year"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Attempt Year
              </Label>
              <Select
                value={String(batchForm.attempt_year || availableYears[0])}
                onValueChange={(val: any) => setBatchForm({ ...batchForm, attempt_year: val })}
              >
                <SelectTrigger id="batch-attempt-year" className="bg-muted/10">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((y: string) => (
                    <SelectItem key={y} value={y}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Start Date */}
            <div className="space-y-1">
              <Label
                htmlFor="batch-start"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Start Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="batch-start"
                type="date"
                value={batchForm.start_date}
                onChange={(e) => {
                  setBatchForm({ ...batchForm, start_date: e.target.value });
                  if (fieldErrors.start_date || fieldErrors.end_date) {
                    setFieldErrors((prev) => ({ ...prev, start_date: undefined, end_date: undefined }));
                  }
                }}
                className={errorInputClass(Boolean(fieldErrors.start_date))}
              />
              <FieldError message={fieldErrors.start_date} />
            </div>

            {/* End Date */}
            <div className="space-y-1">
              <Label
                htmlFor="batch-end"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                End Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="batch-end"
                type="date"
                min={batchForm.start_date || undefined}
                value={batchForm.end_date}
                onChange={(e) => {
                  setBatchForm({ ...batchForm, end_date: e.target.value });
                  if (fieldErrors.end_date) setFieldErrors((prev) => ({ ...prev, end_date: undefined }));
                }}
                className={errorInputClass(Boolean(fieldErrors.end_date))}
              />
              <FieldError message={fieldErrors.end_date} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Max Students */}
            <div className="space-y-1">
              <Label
                htmlFor="batch-max-students"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Max Students <span className="text-destructive">*</span>
              </Label>
              <Input
                id="batch-max-students"
                type="number"
                min="1"
                max="10000"
                value={batchForm.max_students || ""}
                onChange={(e) => {
                  const digits = sanitizeDigits(e.target.value, 5);
                  setBatchForm({ ...batchForm, max_students: digits === "" ? 0 : Number(digits) });
                  if (fieldErrors.max_students) setFieldErrors((prev) => ({ ...prev, max_students: undefined }));
                }}
                className={errorInputClass(Boolean(fieldErrors.max_students))}
              />
              <FieldError message={fieldErrors.max_students} />
            </div>

            {/* Branch Name */}
            <div className="space-y-1">
              <Label
                htmlFor="batch-branch"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Branch Name <span className="text-destructive">*</span>
              </Label>
              <Select
                value={batchForm.branch || ""}
                onValueChange={(val) => {
                  setBatchForm({ ...batchForm, branch: val });
                  if (fieldErrors.branch) setFieldErrors((prev) => ({ ...prev, branch: undefined }));
                }}
                disabled={branchesLoading}
              >
                <SelectTrigger id="batch-branch" className={errorInputClass(Boolean(fieldErrors.branch), "bg-muted/10")}>
                  <SelectValue placeholder={branchesLoading ? "Loading branches..." : "Select Branch"} />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.value} value={String(b.value)}>
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={fieldErrors.branch} />
            </div>
          </div>

          {/* <div className="space-y-1"> */}
            {/* Timings */}
            {/* <Label
              htmlFor="batch-timing"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Timings
            </Label>
            <Input
              id="batch-timing"
              value={batchForm.timing}
              onChange={(e) => setBatchForm({ ...batchForm, timing: e.target.value })}
              placeholder="e.g. 09:00-12:00"
            /> */}
          {/* </div> */}

          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 bg-muted/30">
            <Label
              htmlFor="batch-active"
              className="text-xs font-semibold text-text-primary cursor-pointer"
            >
              Active Status
            </Label>
            <Switch
              id="batch-active"
              checked={batchForm.is_active}
              onCheckedChange={(checked) => setBatchForm({ ...batchForm, is_active: checked })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="bg-primary hover:bg-primary-dark text-primary-foreground font-semibold"
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
