import { useEffect, useMemo, useState } from "react";
import { Building2, Megaphone, Users } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import { incentiveService } from "@/service/incentiveService";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import { useAuth } from "@/hooks/useAuth";
import { getNormalizedAdditionalRoles } from "@/pages/crm/utils/leadAssigneeFilter";
import type { PublicIncentiveSchool, PublicIncentiveSource } from "@/types/incentives";

export type IncentiveAttributionFieldName =
  | "incentive_source"
  | "school"
  | "school_name_manual"
  | "tele_caller"
  | "counsellor"
  | "sales_person"
  | "front_desk";

interface StaffOption {
  id: string;
  full_name?: string;
  name?: string;
  email?: string;
  role?: string;
  additional_roles?: unknown;
}

export interface IncentiveAttributionMeta {
  requiresSchool: boolean;
  hasDefaultSchool: boolean;
}

interface IncentiveAttributionFieldsProps {
  branchId?: string;
  incentiveSource: string;
  school: string;
  schoolNameManual: string;
  teleCaller: string;
  counsellor: string;
  salesPerson: string;
  frontDesk: string;
  onChange: (field: IncentiveAttributionFieldName, value: string) => void;
  onMetaChange?: (meta: IncentiveAttributionMeta) => void;
  errors?: Partial<Record<"incentive_source" | "school" | "school_name_manual", string>>;
  disabled?: boolean;
  showStaffAttribution?: boolean;
  accentColor?: string;
}

const ROLE_SETS = {
  tele_caller: new Set(["tele_caller", "telecaller", "senior_tele_caller"]),
  counsellor: new Set(["counsellor"]),
  sales_person: new Set([
    "sales_executive",
    "sales_senior_executive",
    "associate_bdm",
    "senior_bdm",
    "deputy_bdm",
    "cmo",
  ]),
  front_desk: new Set(["front_desk"]),
};

const STAFF_SELECT_CONFIG: {
  key: "tele_caller" | "counsellor" | "sales_person" | "front_desk";
  label: string;
}[] = [
  { key: "tele_caller", label: "Tele Caller" },
  { key: "counsellor", label: "Counsellor" },
  { key: "sales_person", label: "Sales Person" },
  { key: "front_desk", label: "Front Desk" },
];

export default function IncentiveAttributionFields({
  branchId,
  incentiveSource,
  school,
  schoolNameManual,
  teleCaller,
  counsellor,
  salesPerson,
  frontDesk,
  onChange,
  onMetaChange,
  errors = {},
  disabled = false,
  showStaffAttribution,
  accentColor = "#EA4E43",
}: IncentiveAttributionFieldsProps) {
  const { isAuthenticated, user } = useAuth();
  const canShowStaff =
    showStaffAttribution !== undefined
      ? showStaffAttribution
      : Boolean(isAuthenticated && user && !["student", "parents", "parent"].includes(user.role || ""));

  const [sources, setSources] = useState<PublicIncentiveSource[]>([]);
  const [schools, setSchools] = useState<PublicIncentiveSchool[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffOption[]>([]);
  const [manualSchoolSelected, setManualSchoolSelected] = useState(false);

  // Load public incentive sources (AllowAny)
  useEffect(() => {
    let mounted = true;
    const params = branchId ? { branch_id: branchId } : undefined;
    incentiveService
      .getPublicSources(params)
      .then((srcRes) => {
        if (!mounted) return;
        setSources(srcRes?.data || []);
      })
      .catch(() => {
        // Ignore non-blocking load errors on public form
      });
    return () => {
      mounted = false;
    };
  }, [branchId]);

  // Load public schools filtered by source_id (when chosen) and/or branch_id
  useEffect(() => {
    let mounted = true;
    const params: { branch_id?: string; source_id?: string } = {};
    if (branchId) params.branch_id = branchId;
    if (incentiveSource) params.source_id = incentiveSource;
    incentiveService
      .getPublicSchools(Object.keys(params).length > 0 ? params : undefined)
      .then((schRes) => {
        if (!mounted) return;
        setSchools(Array.isArray(schRes) ? schRes : []);
      })
      .catch(() => {
        // Ignore non-blocking load errors on public form
      });
    return () => {
      mounted = false;
    };
  }, [branchId, incentiveSource]);

  // Load staff options only when logged-in staff/admin views the form
  useEffect(() => {
    if (!canShowStaff) return;
    let mounted = true;
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    if (!token) return;

    axiosRequest({
      baseURL: import.meta.env.VITE_APP_BASE_URL || "",
      method: "GET",
      url: API.USERS.LIST,
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!mounted) return;
        const list = res.data?.results || res.data?.data || res.data || [];
        setStaffUsers(Array.isArray(list) ? list : []);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [canShowStaff]);

  const selectedSourceObj = useMemo(
    () => sources.find((s) => s.id === incentiveSource) || null,
    [sources, incentiveSource]
  );

  const requiresSchool = Boolean(selectedSourceObj?.requires_school);
  const hasDefaultSchool = Boolean(selectedSourceObj?.school);

  useEffect(() => {
    onMetaChange?.({ requiresSchool, hasDefaultSchool });
  }, [requiresSchool, hasDefaultSchool, onMetaChange]);

  useEffect(() => {
    if (schoolNameManual && !school) {
      setManualSchoolSelected(true);
    }
  }, [schoolNameManual, school]);

  const handleSourceChange = (val: string) => {
    const nextId = val === "none" ? "" : val;
    onChange("incentive_source", nextId);
    const nextSrc = sources.find((s) => s.id === nextId);
    if (!nextSrc || !nextSrc.requires_school) {
      setManualSchoolSelected(false);
      onChange("school", "");
      onChange("school_name_manual", "");
    } else if (nextSrc.school && !school) {
      setManualSchoolSelected(false);
      onChange("school", nextSrc.school);
      onChange("school_name_manual", "");
    }
  };

  const handleSchoolSelectChange = (val: string) => {
    if (val === "__manual__") {
      setManualSchoolSelected(true);
      onChange("school", "");
    } else if (val === "none") {
      setManualSchoolSelected(false);
      onChange("school", "");
      onChange("school_name_manual", "");
    } else {
      setManualSchoolSelected(false);
      onChange("school", val);
      onChange("school_name_manual", "");
    }
  };

  const getUsersForRole = (
    roleKey: "tele_caller" | "counsellor" | "sales_person" | "front_desk",
    currentSelectedId: string
  ): StaffOption[] => {
    const allowed = ROLE_SETS[roleKey];
    const matched = staffUsers.filter((u) => {
      if (u.id === currentSelectedId) return true;
      const primary = (u.role || "").trim().toLowerCase();
      if (allowed.has(primary)) return true;
      if (roleKey === "counsellor") {
        const extra = getNormalizedAdditionalRoles(u.additional_roles as any);
        return extra.includes("counsellor");
      }
      return false;
    });
    return matched;
  };

  const staffValues: Record<"tele_caller" | "counsellor" | "sales_person" | "front_desk", string> = {
    tele_caller: teleCaller,
    counsellor,
    sales_person: salesPerson,
    front_desk: frontDesk,
  };

  const schoolSelectValue = manualSchoolSelected ? "__manual__" : school || "none";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {/* Incentive Source */}
        <div className="space-y-1.5">
          <Label className="text-xs sm:text-sm font-medium flex items-center gap-1.5">
            <Megaphone className="w-3.5 h-3.5 text-muted-foreground" />
            How did you hear about us? <span style={{ color: accentColor }}>*</span>
          </Label>
          <Select
            value={incentiveSource || "none"}
            onValueChange={handleSourceChange}
            disabled={disabled}
          >
            <SelectTrigger className={errorInputClass(Boolean(errors.incentive_source), "h-10 sm:h-11 text-sm")}>
              <SelectValue placeholder="Select Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select Source</SelectItem>
              {sources.map((src) => (
                <SelectItem key={src.id} value={src.id}>
                  {src.name} ({src.source_type_display})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.incentive_source} />
        </div>

        {/* School Attribution (when required by source) */}
        {requiresSchool && (
          <div className="space-y-1.5">
            <Label className="text-xs sm:text-sm font-medium flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
              Partner School <span style={{ color: accentColor }}>*</span>
            </Label>
            <Select
              value={schoolSelectValue}
              onValueChange={handleSchoolSelectChange}
              disabled={disabled}
            >
              <SelectTrigger className={errorInputClass(Boolean(errors.school), "h-10 sm:h-11 text-sm")}>
                <SelectValue placeholder="Select School" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  {selectedSourceObj?.school_name
                    ? `Use Source Default (${selectedSourceObj.school_name})`
                    : "Select School"}
                </SelectItem>
                {schools.map((sch) => (
                  <SelectItem key={sch.id} value={sch.id}>
                    {sch.name}
                    {sch.city ? ` (${sch.city})` : ""}
                    {sch.payout_to === "agent" && sch.agent_name
                      ? ` · Agent: ${sch.agent_name}`
                      : ""}
                  </SelectItem>
                ))}
                <SelectItem value="__manual__">Other / Enter School Manually</SelectItem>
              </SelectContent>
            </Select>
            <FieldError message={errors.school} />
          </div>
        )}

        {/* Manual School Input */}
        {requiresSchool && (manualSchoolSelected || Boolean(schoolNameManual)) && (
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs sm:text-sm font-medium">
              School Name (Manual Entry) <span style={{ color: accentColor }}>*</span>
            </Label>
            <Input
              value={schoolNameManual}
              onChange={(e) => onChange("school_name_manual", e.target.value)}
              disabled={disabled}
              placeholder="e.g. New Horizon School"
              className={errorInputClass(Boolean(errors.school_name_manual), "h-10 sm:h-11 text-sm")}
            />
            <FieldError message={errors.school_name_manual} />
          </div>
        )}
      </div>
    </div>
  );
}
