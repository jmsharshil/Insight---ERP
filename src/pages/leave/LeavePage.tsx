import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useUI } from "@/hooks/useUI";
import { useAuth } from "@/hooks/useAuth";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PageHeader from "@/components/layout/PageHeader";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";

import ApplicationsTab from "./tabs/ApplicationsTab";
import PoliciesTab     from "./tabs/PoliciesTab";
import HolidaysTab     from "./tabs/HolidaysTab";
import BalancesTab     from "./tabs/BalancesTab";
import LateEntriesTab  from "./tabs/LateEntriesTab";
import AnalyticsTab    from "./tabs/AnalyticsTab";

// ── Role-based tab config ────────────────────────────────────────────────────
const TAB_CONFIG = [
  {
    value: "my_leaves",
    label: "My Leaves",
    roles: [
      "branch_manager",
      "cmo",
      "head_coordinator",
      "admin_senior_executive",
      "admin_executive",
      "faculty",
      "front_desk",
      "counsellor",
      "student",
      "parents",
      "accountant",
      "sales_executive",
      "sales_senior_executive",
      "tele_caller",
      "exam_supervisor",
    ],
  },
  {
    value: "applications",
    label: "Staff Leaves",
    roles: ["super_admin", "branch_manager", "cmo", "head_coordinator"],
  },
  {
    value: "student_leaves",
    label: "Student Leaves",
    roles: ["super_admin", "branch_manager", "parents", "parent"],
  },
  {
    value: "policies",
    label: "Policies",
    roles: ["super_admin", "branch_manager", "cmo", "head_coordinator"],
  },
  {
    value: "analytics",
    label: "Analytics",
    roles: ["super_admin", "branch_manager", "admin_senior_executive", "cmo", "head_coordinator"],
  },
  {
    value: "holidays",
    label: "Public Holidays",
    roles: ["super_admin", "branch_manager", "admin_senior_executive", "admin_executive",  "faculty", "front_desk", "counsellor", "accountant", "sales_executive", "sales_senior_executive", "tele_caller", "cmo", "head_coordinator"],
  },
  {
    value: "balances",
    label: "Leave Balance",
    roles: ["super_admin", "branch_manager", "admin_senior_executive", "admin_executive",  "faculty", "front_desk", "counsellor", "accountant", "sales_executive", "sales_senior_executive", "tele_caller", "cmo", "head_coordinator"],
  },
  {
    value: "late_entries",
    label: "Late Entries",
    roles: ["super_admin", "branch_manager", "admin_senior_executive", "faculty", "front_desk", "counsellor", "admin_executive",  "faculty", "front_desk", "counsellor", "accountant", "sales_executive", "sales_senior_executive", "tele_caller"],
  },
];

const getVisibleTabs = (role: string) =>
  TAB_CONFIG.filter(t => t.roles.includes(role));

export default function LeavePage() {
  const { setPageTitle } = useUI();
  const { user }         = useAuth();
  const [searchParams]   = useSearchParams();

  const role        = user?.role ?? "faculty";
  const visibleTabs = getVisibleTabs(role);
  const defaultTab  = visibleTabs[0]?.value ?? "my_leaves";
  const urlTab      = searchParams.get("tab");
  const storageKey  = getFilterStorageKey("leave_page_tab", user?.id);

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (urlTab && visibleTabs.some((t) => t.value === urlTab)) return urlTab;
    const saved = loadPersistedFilters(storageKey, { tab: defaultTab }).tab;
    return visibleTabs.some((t) => t.value === saved) ? saved : defaultTab;
  });

  useEffect(() => {
    if (urlTab && visibleTabs.some((t) => t.value === urlTab)) {
      setActiveTab(urlTab);
    } else if (!visibleTabs.some((t) => t.value === activeTab)) {
      setActiveTab(defaultTab);
    }
  }, [urlTab, visibleTabs, activeTab, defaultTab]);

  useEffect(() => {
    if (visibleTabs.some((t) => t.value === activeTab)) {
      savePersistedFilters(storageKey, { tab: activeTab });
    }
  }, [storageKey, activeTab, visibleTabs]);

  useEffect(() => {
    setPageTitle("Leave Management");
  }, [setPageTitle]);

  return (
    <div className="space-y-5">
      {/* <PageHeader title="Leave Management" subtitle="Manage leave applications, policies, holidays, and attendance." /> */}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className=" flex-wrap gap-1 h-auto p-1">
          {visibleTabs.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value} className="text-sm">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* My Leaves */}
        <TabsContent value="my_leaves" className="mt-4">
          <ApplicationsTab mode="my_leaves" />
        </TabsContent>

        {/* Staff Leaves */}
        <TabsContent value="applications" className="mt-4">
          <ApplicationsTab mode="staff_leaves" />
        </TabsContent>

        {/* Student Leaves */}
        <TabsContent value="student_leaves" className="mt-4">
          <ApplicationsTab mode="student_leaves" />
        </TabsContent>

        {/* Policies — super_admin / branch_manager only */}
        <TabsContent value="policies" className="mt-4">
          <PoliciesTab />
        </TabsContent>

        {/* Holidays — super_admin / branch_manager only */}
        <TabsContent value="holidays" className="mt-4">
          <HolidaysTab />
        </TabsContent>

        {/* Balances */}
        <TabsContent value="balances" className="mt-4">
          <BalancesTab />
        </TabsContent>

        {/* Late Entries */}
        <TabsContent value="late_entries" className="mt-4">
          <LateEntriesTab />
        </TabsContent>

        {/* Analytics */}
        <TabsContent value="analytics" className="mt-4">
          <AnalyticsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
