import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Loader2 } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useUI } from "@/hooks/useUI";
import { incentiveService } from "@/service/incentiveService";
import type { IncentiveSource } from "@/types/incentives";
import IncentiveSchoolsTab from "./tabs/IncentiveSchoolsTab";

export default function SeminarSchoolsPage() {
  const { sourceId } = useParams<{ sourceId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setPageTitle } = useUI();

  const isSuperAdmin = (user?.role || "").toLowerCase() === "super_admin";
  const [source, setSource] = useState<IncentiveSource | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPageTitle("Seminar Schools");
  }, [setPageTitle]);

  useEffect(() => {
    if (!sourceId) {
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    incentiveService
      .listSources({ page_size: 100 })
      .then((res) => {
        if (!mounted) return;
        const found = (res.data || []).find((s) => s.id === sourceId) || null;
        setSource(found);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [sourceId]);

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title={source ? `${source.name} — Schools / Institutes` : "Seminar Schools"}
        subtitle="Manage partner schools, agents, tiered commission slabs, priority bonus %, and bulk Excel uploads linked to this Seminar source"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/incentives?tab=sources")}
            className="gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sources
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading source details...
        </div>
      ) : (
        <>
          {source && (
            <div className="flex flex-wrap items-center gap-2.5 p-3.5 rounded-xl bg-muted/30 border border-border text-xs">
              <Building2 className="w-4 h-4 text-primary shrink-0" />
              <span className="font-semibold text-foreground">{source.name}</span>
              <Badge variant="outline">
                {source.source_type_display || source.source_type}
              </Badge>
              <span className="text-muted-foreground">
                · {source.branch_name || "All Branches"}
              </span>
              <Badge
                variant="outline"
                className={
                  source.is_active
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 ml-auto"
                    : "bg-slate-100 text-slate-600 ml-auto"
                }
              >
                {source.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          )}

          <IncentiveSchoolsTab isSuperAdmin={isSuperAdmin} sourceId={sourceId} />
        </>
      )}
    </div>
  );
}
