import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { IncentiveRoleDistributionPayload } from "@/types/incentives";

export interface StaffRoleOption {
  value: string;
  label: string;
}

const ALLOWED_INCENTIVE_ROLES: StaffRoleOption[] = [
  { value: "tele_caller", label: "Tele Caller" },
  { value: "counsellor", label: "Counsellor" },
  { value: "seminar_taken_by", label: "Seminar Taken By" },
  { value: "seminar_reference_by", label: "Seminar Reference By" },
];

export function useStaffRoles(): StaffRoleOption[] {
  return ALLOWED_INCENTIVE_ROLES;
}

interface RoleDistributionsEditorProps {
  value: IncentiveRoleDistributionPayload[];
  onChange: (next: IncentiveRoleDistributionPayload[]) => void;
  roles: StaffRoleOption[];
  schoolPercentage?: number;
  distributableAmount?: number;
  disabled?: boolean;
  label?: string;
}

export default function RoleDistributionsEditor({
  value,
  onChange,
  roles,
  schoolPercentage = 0,
  distributableAmount,
  disabled = false,
  label = "Dynamic Staff Role Distributions",
}: RoleDistributionsEditorProps) {
  const staffPctTotal = value.reduce((sum, r) => sum + Number(r.percentage || 0), 0);
  const grandTotal = staffPctTotal + Number(schoolPercentage || 0);
  const isOverLimit = grandTotal > 100;

  const usedRoles = new Set(value.map((r) => r.role).filter(Boolean));
  const missingRoles = roles.filter((r) => !usedRoles.has(r.value));

  const handleAddRole = (roleValue?: string) => {
    const nextAvailable = roleValue || missingRoles[0]?.value || "";
    if (!nextAvailable) return;
    onChange([...value, { role: nextAvailable, percentage: "0" }]);
  };

  const handleUpdateRow = (
    idx: number,
    patch: Partial<IncentiveRoleDistributionPayload>
  ) => {
    onChange(value.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleRemoveRow = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  const getRoleLabel = (roleCode: string) =>
    roles.find((r) => r.value === roleCode)?.label ||
    roleCode.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="space-y-3 p-3.5 rounded-xl bg-muted/20 border border-border">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="text-sm font-semibold">{label}</Label>
          {schoolPercentage > 0 && (
            <p className="text-[11px] text-muted-foreground">
              Includes static School {Number(schoolPercentage).toFixed(2)}% in total
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isOverLimit ? "destructive" : "secondary"}>
            Total: {grandTotal.toFixed(2)}% / 100%
          </Badge>
        </div>
      </div>

      {value.length === 0 ? (
        <div className="text-xs text-muted-foreground py-3 text-center border border-dashed border-border rounded-lg">
          No role distributions added yet. Select a role below to add it.
        </div>
      ) : (
        <div className="space-y-2">
          {value.map((row, idx) => (
            <div
              key={`${idx}-${row.role}`}
              className="grid grid-cols-10 gap-2 items-center"
            >
              <div className="col-span-6 h-9 px-3 rounded-md border border-border bg-background flex items-center text-xs font-medium text-foreground truncate">
                {getRoleLabel(row.role)}
              </div>

              <div className={disabled ? "col-span-4" : "col-span-3"}>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    disabled={disabled}
                    value={row.percentage}
                    onChange={(e) => handleUpdateRow(idx, { percentage: e.target.value })}
                    className="h-9 text-xs pr-6 bg-background"
                    placeholder="0.00"
                  />
                  <span className="text-xs text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2">
                    %
                  </span>
                </div>
              </div>

              {!disabled && (
                <div className="col-span-1 flex justify-end">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:bg-red-50"
                    onClick={() => handleRemoveRow(idx)}
                    title="Remove role"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!disabled && missingRoles.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-muted-foreground mr-1">Add role:</span>
          {missingRoles.map((r) => (
            <Button
              key={r.value}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleAddRole(r.value)}
              className="h-7 px-2.5 text-xs gap-1"
            >
              <Plus className="w-3 h-3" />
              {r.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
