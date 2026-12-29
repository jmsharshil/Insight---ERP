import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useUI } from "@/hooks/useUI";
import { useAuth } from "@/hooks/useAuth";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";

import ItemsTab from "./tabs/ItemsTab";
import CategoriesTab from "./tabs/CategoriesTab";
import AllocationsTab from "./tabs/AllocationsTab";
import ForecastTab from "./tabs/ForecastTab";

const ALL_TABS = [
  { value: "categories", label: "Categories" },
  { value: "items", label: "Items" },
  { value: "allocations", label: "Allocations" },
  { value: "forecast", label: "Forecast" },
];

const SALES_ROLES = ["cmo", "associate_bdm", "senior_bdm", "deputy_bdm", "sales_executive", "sales_senior_executive", "counsellor", "tele_caller"];
const ADMIN_ROLES = ["super_admin", "branch_manager", "admin_senior_executive", "admin_executive"];

export default function InventoryPage() {
  const { setPageTitle } = useUI();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const urlAllocationId = searchParams.get("allocationId");
  const storageKey = getFilterStorageKey("inventory_page_tab", user?.id);

  useEffect(() => {
    setPageTitle("Inventory Management");
  }, [setPageTitle]);

  const isSalesOnly = useMemo(() => {
    if (!user) return false;
    const additionalRolesList = Array.isArray(user.additional_roles)
      ? user.additional_roles
      : typeof user.additional_roles === "string"
        ? user.additional_roles.split(",").map((s) => s.trim())
        : [];
    const allUserRoles = [user.role, ...additionalRolesList];
    const hasAdmin = allUserRoles.some((r) => ADMIN_ROLES.includes(r));
    if (hasAdmin) return false;

    return allUserRoles.some((r) => SALES_ROLES.includes(r));
  }, [user]);

  const visibleTabs = useMemo(() => {
    if (isSalesOnly) {
      return ALL_TABS.filter((t) => t.value === "allocations");
    }
    return ALL_TABS;
  }, [isSalesOnly]);

  const [activeTab, setActiveTab] = useState(() => {
    if (isSalesOnly) return "allocations";
    if (urlTab && ALL_TABS.some((t) => t.value === urlTab)) return urlTab;
    if (urlAllocationId) return "allocations";
    const saved = loadPersistedFilters(storageKey, { tab: "categories" }).tab;
    return ALL_TABS.some((t) => t.value === saved) ? saved : "categories";
  });

  useEffect(() => {
    if (isSalesOnly) {
      setActiveTab("allocations");
    } else if (urlTab && visibleTabs.some((t) => t.value === urlTab)) {
      setActiveTab(urlTab);
    } else if (urlAllocationId && visibleTabs.some((t) => t.value === "allocations")) {
      setActiveTab("allocations");
    }
  }, [isSalesOnly, urlTab, urlAllocationId, visibleTabs]);

  useEffect(() => {
    if (!isSalesOnly && visibleTabs.some((t) => t.value === activeTab)) {
      savePersistedFilters(storageKey, { tab: activeTab });
    }
  }, [storageKey, activeTab, isSalesOnly, visibleTabs]);

  return (
    <div className="space-y-5">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        {!isSalesOnly && visibleTabs.length > 1 && (
          <TabsList className="flex-wrap gap-1 h-auto p-1">
            {visibleTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="text-sm">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        )}

        {!isSalesOnly && (
          <TabsContent value="categories" className="mt-4">
            <CategoriesTab />
          </TabsContent>
        )}

        {!isSalesOnly && (
          <TabsContent value="items" className="mt-4">
            <ItemsTab />
          </TabsContent>
        )}

        <TabsContent value="allocations" className="mt-4">
          <AllocationsTab />
        </TabsContent>

        {!isSalesOnly && (
          <TabsContent value="forecast" className="mt-4">
            <ForecastTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

