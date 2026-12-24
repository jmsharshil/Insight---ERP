import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarRange,
  LayoutDashboard,
  ListChecks,
  Settings2,
  Wallet,
} from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useUI } from "@/hooks/useUI";

import IncentiveDashboardTab from "./tabs/IncentiveDashboardTab";
import IncentiveEntriesTab from "./tabs/IncentiveEntriesTab";
import SchoolPayoutsTab from "./tabs/SchoolPayoutsTab";
import IncentiveSourcesTab from "./tabs/IncentiveSourcesTab";
import IncentiveBreakdownsTab from "./tabs/IncentiveBreakdownsTab";

export default function IncentivesPage() {
  const { user } = useAuth();
  const { setPageTitle } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();
  const [refreshTick, setRefreshTick] = useState(0);

  const isSuperAdmin = (user?.role || "").toLowerCase() === "super_admin";

  useEffect(() => {
    setPageTitle("Incentives");
  }, [setPageTitle]);

  const activeTab = searchParams.get("tab") || "dashboard";

  const handleTabChange = (val: string) => {
    setSearchParams({ tab: val });
  };

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Incentives & Payouts"
        subtitle="Configure incentive sources, partner schools, review earned entries, and settle 13th-month & school payouts"
      />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-5">
        <TabsList className="inline-flex flex-wrap h-auto w-fit max-w-full justify-start gap-1 p-1">
          <TabsTrigger value="dashboard" className="gap-1.5 text-xs">
            <LayoutDashboard className="w-3.5 h-3.5" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="entries" className="gap-1.5 text-xs">
            <ListChecks className="w-3.5 h-3.5" />
            Entries & Review
          </TabsTrigger>
          <TabsTrigger value="school-payouts" className="gap-1.5 text-xs">
            <Wallet className="w-3.5 h-3.5" />
            Reference Payouts
          </TabsTrigger>
          <TabsTrigger value="breakdowns" className="gap-1.5 text-xs">
            <CalendarRange className="w-3.5 h-3.5" />
            Yearly Breakdown
          </TabsTrigger>
          <TabsTrigger value="sources" className="gap-1.5 text-xs">
            <Settings2 className="w-3.5 h-3.5" />
            Sources & Rules
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" key={`dash-${refreshTick}`}>
          <IncentiveDashboardTab
            isSuperAdmin={isSuperAdmin}
            onDataChanged={() => setRefreshTick((t) => t + 1)}
          />
        </TabsContent>
        <TabsContent value="entries" key={`entries-${refreshTick}`}>
          <IncentiveEntriesTab
            isSuperAdmin={isSuperAdmin}
            onDataChanged={() => setRefreshTick((t) => t + 1)}
          />
        </TabsContent>
        <TabsContent value="school-payouts" key={`sp-${refreshTick}`}>
          <SchoolPayoutsTab
            isSuperAdmin={isSuperAdmin}
            onDataChanged={() => setRefreshTick((t) => t + 1)}
          />
        </TabsContent>
        <TabsContent value="breakdowns" key={`bd-${refreshTick}`}>
          <IncentiveBreakdownsTab
            isSuperAdmin={isSuperAdmin}
            onDataChanged={() => setRefreshTick((t) => t + 1)}
          />
        </TabsContent>
        <TabsContent value="sources" key={`src-${refreshTick}`}>
          <IncentiveSourcesTab
            isSuperAdmin={isSuperAdmin}
            onDataChanged={() => setRefreshTick((t) => t + 1)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
