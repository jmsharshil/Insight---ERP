import { useEffect, useState } from "react";
import { Award, Info, Loader2 } from "lucide-react";
import { scholarshipService } from "@/service/scholarshipService";
import { formatCurrency } from "@/lib/utils";
import type {
  LeadScholarship,
  ScholarshipCriterion,
  ScholarshipFormValues,
} from "@/types/crm";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const EMPTY_SCHOLARSHIP_FORM: ScholarshipFormValues = {
  enabled: false,
  scholarship_1_criteria: "",
  scholarship_1_amount: "",
  scholarship_2_criteria: "",
  scholarship_2_amount: "",
  student_reference_name: "",
};

/**
 * Validates optional scholarship fields submitted during lead conversion.
 */
export function validateScholarshipForm(
  values: ScholarshipFormValues
): { error?: string; payload?: Record<string, any> } {
  if (!values.enabled) return {};

  const c1 = values.scholarship_1_criteria;
  const a1Raw = values.scholarship_1_amount.trim();
  const a1 = a1Raw ? Number(a1Raw) : 0;

  const c2 = values.scholarship_2_criteria;
  const a2Raw = values.scholarship_2_amount.trim();
  const a2 = a2Raw ? Number(a2Raw) : 0;

  if (!c1 && !c2) {
    return { error: "Select at least one scholarship criterion or uncheck Request Scholarship." };
  }
  if (c1 && c2 && c1 === c2) {
    return { error: "Please select two distinct scholarship criteria." };
  }
  if (c1 && (!a1Raw || Number.isNaN(a1) || a1 <= 0)) {
    return { error: "Enter a positive amount for Scholarship 1." };
  }
  if (!c1 && a1 > 0) {
    return { error: "Select a criterion for Scholarship 1." };
  }
  if (c2 && (!a2Raw || Number.isNaN(a2) || a2 <= 0)) {
    return { error: "Enter a positive amount for Scholarship 2." };
  }
  if (!c2 && a2 > 0) {
    return { error: "Select a criterion for Scholarship 2." };
  }

  const requiresStudentName = c1 === "student_reference" || c2 === "student_reference";
  const refName = values.student_reference_name.trim();
  if (requiresStudentName && !refName) {
    return { error: "Referring student's name is required for Student's Reference." };
  }

  const payload: Record<string, any> = {};
  if (c1) {
    payload.scholarship_1_criteria = c1;
    payload.scholarship_1_amount = a1;
  }
  if (c2) {
    payload.scholarship_2_criteria = c2;
    payload.scholarship_2_amount = a2;
  }
  if (requiresStudentName) {
    payload.student_reference_name = refName;
  }

  return { payload };
}

interface ScholarshipConversionFieldsProps {
  values: ScholarshipFormValues;
  onChange: (values: ScholarshipFormValues) => void;
  existingScholarship?: LeadScholarship | null;
}

/**
 * Optional scholarship request controls shown to counsellors when converting a lead.
 */
export default function ScholarshipConversionFields({
  values,
  onChange,
  existingScholarship,
}: ScholarshipConversionFieldsProps) {
  const [criteria, setCriteria] = useState<ScholarshipCriterion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    scholarshipService
      .getCriteria()
      .then((res) => {
        if (active) setCriteria(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (existingScholarship?.status === "approved") {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 space-y-1">
        <div className="flex items-center gap-1.5 font-semibold">
          <Award className="w-4 h-4 text-emerald-600" />
          Approved Scholarship Already Applied
        </div>
        <p>
          Approved amount: <strong>{formatCurrency(Number(existingScholarship.applied_scholarship_amount || existingScholarship.total_scholarship_amount || 0))}</strong>. Approved scholarships cannot be overwritten.
        </p>
      </div>
    );
  }

  const requiresRefName =
    values.scholarship_1_criteria === "student_reference" ||
    values.scholarship_2_criteria === "student_reference";

  const totalAmount =
    (Number(values.scholarship_1_amount) || 0) + (Number(values.scholarship_2_amount) || 0);

  return (
    <div className="rounded-lg border border-amber-200/90 bg-amber-50/40 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <Checkbox
            checked={values.enabled}
            onCheckedChange={(checked) =>
              onChange({
                ...values,
                enabled: Boolean(checked),
              })
            }
          />
          <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Award className="w-4 h-4 text-amber-600" />
            Request Scholarship (Optional)
          </span>
        </label>
        {values.enabled && totalAmount > 0 && (
          <span className="text-xs font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full tabular-nums">
            Total: {formatCurrency(totalAmount)}
          </span>
        )}
      </div>

      {existingScholarship?.status === "pending" && !values.enabled && (
        <p className="text-[11px] text-amber-800">
          This lead currently has a pending scholarship request ({formatCurrency(Number(existingScholarship.total_scholarship_amount || 0))}).
        </p>
      )}

      {values.enabled && (
        <div className="space-y-3 pt-1">
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading criteria...
            </div>
          ) : (
            <>
              {/* Slot 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-xs text-muted-foreground">Scholarship 1 Criteria *</Label>
                  <Select
                    value={values.scholarship_1_criteria || "none"}
                    onValueChange={(val) =>
                      onChange({
                        ...values,
                        scholarship_1_criteria: val === "none" ? "" : val,
                      })
                    }
                  >
                    <SelectTrigger className="h-9 text-sm bg-white">
                      <SelectValue placeholder="Select criterion" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {criteria.map((c) => (
                        <SelectItem
                          key={c.value}
                          value={c.value}
                          disabled={values.scholarship_2_criteria === c.value}
                        >
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Amount (₹) *</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 5000"
                    className="h-9 text-sm bg-white"
                    value={values.scholarship_1_amount}
                    onChange={(e) =>
                      onChange({ ...values, scholarship_1_amount: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Slot 2 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-xs text-muted-foreground">
                    Scholarship 2 Criteria (Optional)
                  </Label>
                  <Select
                    value={values.scholarship_2_criteria || "none"}
                    onValueChange={(val) =>
                      onChange({
                        ...values,
                        scholarship_2_criteria: val === "none" ? "" : val,
                      })
                    }
                  >
                    <SelectTrigger className="h-9 text-sm bg-white">
                      <SelectValue placeholder="Select 2nd criterion" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {criteria.map((c) => (
                        <SelectItem
                          key={c.value}
                          value={c.value}
                          disabled={values.scholarship_1_criteria === c.value}
                        >
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Amount (₹)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 2000"
                    className="h-9 text-sm bg-white"
                    value={values.scholarship_2_amount}
                    onChange={(e) =>
                      onChange({ ...values, scholarship_2_amount: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Referring Student Name */}
              {requiresRefName && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">
                    Referring Student&apos;s Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    placeholder="Enter existing student's full name"
                    className="h-9 text-sm bg-white"
                    value={values.student_reference_name}
                    onChange={(e) =>
                      onChange({ ...values, student_reference_name: e.target.value })
                    }
                  />
                </div>
              )}

              <div className="flex items-start gap-1.5 text-[11px] text-amber-900/90 pt-0.5">
                <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Submitted as <strong>Pending Approval</strong>. Fees remain unchanged until a Super Admin approves the request. Deducted from Institute Fees only (ICSI fees are unaffected).
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
