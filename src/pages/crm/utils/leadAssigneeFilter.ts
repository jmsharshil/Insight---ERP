export type AdditionalRoleItem = string | { id?: string; value?: string; role?: string };

export interface LeadAssigneeUserOption {
  id: string;
  full_name?: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: string;
  role_display?: string;
  additional_roles?: AdditionalRoleItem[] | string;
  branch?: any;
}

const PRIMARY_LEAD_ROLES = new Set(["tele_caller", "telecaller", "counsellor"]);
const ADDITIONAL_LEAD_ROLES = new Set(["counsellor"]);

/**
 * Normalizes a user's additional_roles into lowercase role identifiers.
 */
export function getNormalizedAdditionalRoles(
  additionalRoles: LeadAssigneeUserOption["additional_roles"]
): string[] {
  if (Array.isArray(additionalRoles)) {
    return additionalRoles
      .map((item) => {
        if (typeof item === "string") return item.trim().toLowerCase();
        if (item && typeof item === "object") {
          return String(item.id || item.value || item.role || "").trim().toLowerCase();
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof additionalRoles === "string") {
    return additionalRoles
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  return [];
}

/**
 * Checks whether a user can be assigned/transferred leads:
 * primary role is telecaller or counsellor, OR additional_roles includes counsellor.
 */
export function isEligibleLeadAssignee(user: LeadAssigneeUserOption): boolean {
  const primaryRole = user.role?.trim().toLowerCase() ?? "";
  if (PRIMARY_LEAD_ROLES.has(primaryRole)) {
    return true;
  }
  const additional = getNormalizedAdditionalRoles(user.additional_roles);
  return additional.some((role) => ADDITIONAL_LEAD_ROLES.has(role));
}

/**
 * Builds a concise role badge string indicating primary or additional counsellor role.
 */
export function getLeadAssigneeRoleBadge(user: LeadAssigneeUserOption): string | null {
  const primaryRole = user.role?.trim().toLowerCase() ?? "";
  const additional = getNormalizedAdditionalRoles(user.additional_roles);
  const hasAdditionalCounsellor = additional.some((r) => ADDITIONAL_LEAD_ROLES.has(r));

  if (!PRIMARY_LEAD_ROLES.has(primaryRole) && hasAdditionalCounsellor) {
    return user.role ? `${user.role} (+counsellor)` : "counsellor";
  }
  return user.role || (hasAdditionalCounsellor ? "counsellor" : null);
}

/**
 * Filters users by lead-assignee role eligibility, optional extra predicates, and search text.
 */
export function filterLeadAssignees<T extends LeadAssigneeUserOption>(
  users: T[],
  search: string,
  extraPredicate?: (user: T) => boolean
): T[] {
  const q = search.trim().toLowerCase();
  return users.filter((u) => {
    if (!isEligibleLeadAssignee(u)) {
      return false;
    }
    if (extraPredicate && !extraPredicate(u)) {
      return false;
    }
    if (!q) {
      return true;
    }
    const displayName = u.name || u.full_name || u.first_name || "Unknown User";
    const additional = getNormalizedAdditionalRoles(u.additional_roles);
    return (
      displayName.toLowerCase().includes(q) ||
      Boolean(u.email?.toLowerCase().includes(q)) ||
      Boolean(u.role?.toLowerCase().includes(q)) ||
      additional.some((r) => r.includes(q))
    );
  });
}
