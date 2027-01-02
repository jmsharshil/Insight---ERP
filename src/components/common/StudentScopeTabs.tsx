import { Award, Users } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type StudentScope = "all" | "toppers";

interface StudentScopeTabsProps {
  value: StudentScope;
  onChange: (value: StudentScope) => void;
}

/**
 * Reusable header switcher to toggle between All Students and Toppers views (Super Admin only).
 */
export default function StudentScopeTabs({ value, onChange }: StudentScopeTabsProps) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as StudentScope)}>
      <TabsList className="h-9 bg-muted/60 border border-border p-0.5">
        <TabsTrigger value="all" className="h-8 px-3 text-xs font-medium gap-1.5 data-[state=active]:bg-white data-[state=active]:shadow-sm">
          <Users className="w-3.5 h-3.5" />
          All Students
        </TabsTrigger>
        <TabsTrigger
          value="toppers"
          className="h-8 px-3 text-xs font-medium gap-1.5 data-[state=active]:bg-amber-50 data-[state=active]:text-amber-800 data-[state=active]:shadow-sm"
        >
          <Award className="w-3.5 h-3.5" />
          Toppers
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
