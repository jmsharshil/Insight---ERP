import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import type { IncentiveRoleDistributionPayload } from "@/types/incentives";
import { formatINR } from "./incentiveUtils";

export interface StaffRoleOption {
  value: string;
  label: string;
}

const EXCLUDED_ROLES = new Set(["student", "parents", "parent"]);

export function useStaffRoles(): StaffRoleOption[] {
  const [roles, setRoles] = useState<StaffRoleOption[]>([]);

  useEffect(() => {
    let mounted = true;
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    axiosRequest({
      baseURL: import.meta.env.VITE_APP_BASE_URL || "",
      method: "GET",
      url: API.DROPDOWNS.AUTH(),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        if (!mounted) return;
        const rawRoles = res.data?.data?.roles || res.data?.roles || [];
        const normalized: StaffRoleOption[] = (Array.isArray(rawRoles) ? rawRoles : [])
          .map((item: any) => {
            if (typeof item === "string") {
              return {
                value: item,
                label: item.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
              };
            }
            const value = String(item?.value ?? item?.id ?? item?.code ?? "").trim();
            const label = String(
              item?.label ??
                item?.name ??
                value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
            ).trim();
            return { value, label };
          })
          .filter((r) => r.value && !EXCLUDED_ROLES.has(r.value.toLowerCase()));
        setRoles(normalized);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  return roles;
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

  const handleAddRow = () => {
    const nextAvailable = roles.find((r) => !usedRoles.has(r.value))?.value || "";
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
          {!disabled && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAddRow}
              className="h-7 px-2.5 text-xs gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Role
            </Button>
          )}
        </div>
      </div>

      {value.length === 0 ? (
        <div className="text-xs text-muted-foreground py-3 text-center border border-dashed border-border rounded-lg">
          No staff role distributions added yet. Click &quot;Add Role&quot; to configure splits.
        </div>
      ) : (
        <div className="space-y-2">
          {value.map((row, idx) => {
            const pct = Number(row.percentage || 0);
            const calcAmt =
              distributableAmount !== undefined && Number.isFinite(distributableAmount)
                ? (Math.max(0, distributableAmount) * pct) / 100
                : null;
            return (
              <div
                key={`${idx}-${row.role}`}
                className="grid grid-cols-10 gap-2 items-center"
              >
                <div className={calcAmt !== null ? "col-span-6" : "col-span-7"}>
                  <Select
                    value={row.role}
                    disabled={disabled}
                    onValueChange={(nextRole) => handleUpdateRow(idx, { role: nextRole })}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue placeholder="Select staff role..." />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((r) => (
                        <SelectItem
                          key={r.value}
                          value={r.value}
                          disabled={r.value !== row.role && usedRoles.has(r.value)}
                        >
                          {r.label}
                        </SelectItem>
                      ))}
                      {row.role && !roles.some((r) => r.value === row.role) && (
                        <SelectItem value={row.role}>
                          {row.role.replace(/_/g, " ")}
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className={calcAmt !== null ? "col-span-3" : "col-span-4"}>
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

                <div className="col-span-1 flex justify-end">
                  {!disabled && (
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
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
