import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { dropdownActions } from "@/redux/actions";
import { AppDispatch } from "@/store";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { SheetSkeleton } from "@/components/common/Skeletons";

interface SessionDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string | null;
}

export default function SessionDetailSheet({
  open,
  onOpenChange,
  sessionId,
}: SessionDetailSheetProps) {
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && sessionId) {
      setLoading(true);
      dispatch({
        type: dropdownActions.GET_DROPDOWN,
        method: "GET",
        endPoint: `/api/v1/faculty/sessions/${sessionId}/`,
        auth: true,
        getResponse: (res: any) => {
          const data = res?.data || res;
          if (data) {
            setSession(data);
          }
          setLoading(false);
        },
        getError: () => {
          toast.error("Failed to load session details");
          setLoading(false);
        },
      } as any);
    }
    if (!open) {
      setSession(null);
    }
  }, [open, sessionId, dispatch, toast]);

  const formatTime = (time?: string | null) => {
    if (!time) return "—";
    return String(time).split(".")[0];
  };

  const formatHours = (hours?: number | string | null) => {
    if (hours === null || hours === undefined || hours === "") return "—";
    const num = Number(hours);
    return Number.isNaN(num) ? String(hours) : `${num} hrs`;
  };

  const DetailRow = ({ label, value, className = "" }: { label: string; value: React.ReactNode; className?: string }) => (
    <div className={`flex justify-between py-2.5 border-b border-border/50 last:border-0 gap-4 ${className}`}>
      <span className="text-muted-foreground text-sm shrink-0 mt-0.5">{label}</span>
      <div className="text-sm font-medium text-right max-w-[70%] break-all">
        {value === null || value === undefined || value === "" ? "—" : value}
      </div>
    </div>
  );

  const renderChapterProgress = (progress: any) => {
    if (!Array.isArray(progress) || progress.length === 0) {
      return <p className="text-xs text-muted-foreground">No chapter progress recorded.</p>;
    }
    return (
      <div className="space-y-2">
        {progress.map((item: any, idx: number) => {
          if (typeof item !== "object" || item === null) {
            return (
              <div key={idx} className="text-xs border-b border-border/40 last:border-0 pb-2 last:pb-0">
                {String(item)}
              </div>
            );
          }
          const title = item.chapter_name || item.name || item.title || `Chapter ${idx + 1}`;
          const pct = item.completion_percentage ?? item.progress_percentage ?? item.percentage;
          return (
            <div key={item.id || idx} className="rounded-md border border-border/60 bg-muted/20 p-2.5 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{title}</span>
                {pct != null && (
                  <Badge variant="outline" className="text-[10px]">
                    {pct}%
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                {item.status && <span className="capitalize">Status: {String(item.status).replace(/_/g, " ")}</span>}
                {item.planned_duration_hours != null && <span>Planned: {item.planned_duration_hours} hrs</span>}
                {item.completed_duration_hours != null && <span>Completed: {item.completed_duration_hours} hrs</span>}
                {item.delay_hours != null && <span>Delay: {item.delay_hours} hrs</span>}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderTopics = (topics: any) => {
    if (!topics) return null;
    
    let topicsList: string[] = [];
    if (Array.isArray(topics)) {
      topicsList = topics.map(t => typeof t === 'string' ? t : t?.name || t?.title || String(t));
    } else if (typeof topics === 'string') {
      topicsList = topics.split(/[,;\n]+/).map(t => t.trim()).filter(Boolean);
    }

    if (topicsList.length > 0) {
      return (
        <div className="flex flex-wrap gap-1.5 justify-end">
          {topicsList.map((topic, idx) => (
            <Badge key={idx} variant="secondary" className="font-normal bg-secondary/60 text-xs">
              {topic}
            </Badge>
          ))}
        </div>
      );
    }
    
    return String(topics);
  };

  const isCompleted = String(session?.status || "").toLowerCase() === "completed";
  const isDelayed = Boolean(session?.is_delayed);
  const pyqDiscussed = Boolean(session?.pyq_discussed);
  const pyqLabel = session?.pyq_discussed_display || (session?.pyq_discussed == null ? "—" : pyqDiscussed ? "Yes" : "No");
  const chapterIds: string[] = Array.isArray(session?.chapter_ids) ? session.chapter_ids : [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="flex flex-row items-center justify-between mt-2">
          <SheetTitle>
            {loading ? "Loading..." : "Session Details"}
          </SheetTitle>
        </SheetHeader>

        {loading ? (
          <SheetSkeleton />
        ) : session ? (
          <div className="mt-6 space-y-5 pb-6">
            <div className="pb-4 border-b border-border space-y-2">
              <div className="text-base font-semibold">{session.subject_name || "—"}</div>
              <div className="text-xs text-muted-foreground">{session.batch_name || "—"}</div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge
                  variant={isCompleted ? "default" : "secondary"}
                  className={isCompleted ? "bg-emerald-600 hover:bg-emerald-600 text-white capitalize" : "capitalize"}
                >
                  {session.status_display || session.status || "—"}
                </Badge>
                {session.completion_percentage != null && (
                  <Badge variant="outline">
                    {session.completion_percentage}% Completed
                  </Badge>
                )}
                <Badge
                  variant="outline"
                  className={
                    isDelayed
                      ? "bg-red-50 text-red-700 border-red-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }
                >
                  {isDelayed ? "Delayed" : "On Time"}
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    pyqDiscussed
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : "bg-muted/50 text-muted-foreground"
                  }
                >
                  PYQ Discussed: {pyqLabel}
                </Badge>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wider">
                Session Information
              </h4>
              <div className="rounded-lg border border-border bg-card p-3">
                <DetailRow label="Faculty" value={session.faculty_name} />
                <DetailRow label="Batch" value={session.batch_name} />
                <DetailRow label="Subject" value={session.subject_name} />
                <DetailRow label="Session Date" value={session.session_date} />
                <DetailRow label="Start Time" value={formatTime(session.start_time)} />
                <DetailRow label="End Time" value={formatTime(session.end_time)} />
                <DetailRow label="Status" value={session.status_display || session.status} />
                <DetailRow label="PYQ Discussed" value={pyqLabel} />
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wider">
                Duration & Delay Summary
              </h4>
              <div className="rounded-lg border border-border bg-card p-3">
                <DetailRow
                  label="Duration (Minutes)"
                  value={session.duration_minutes != null ? `${session.duration_minutes} mins` : "—"}
                />
                <DetailRow label="Duration (Hours)" value={formatHours(session.duration_hours)} />
                <DetailRow
                  label="Chapter Planned Duration"
                  value={formatHours(session.chapter_planned_duration_hours)}
                />
                <DetailRow
                  label="Chapter Completion Duration"
                  value={formatHours(session.chapter_completion_duration_hours)}
                />
                <DetailRow
                  label="Completion Delay"
                  value={
                    <span className={Number(session.chapter_completion_delay_hours) > 0 ? "text-red-600 font-semibold" : ""}>
                      {formatHours(session.chapter_completion_delay_hours)}
                    </span>
                  }
                />
                <DetailRow
                  label="Delayed"
                  value={
                    <Badge
                      variant="outline"
                      className={
                        isDelayed
                          ? "bg-red-50 text-red-700 border-red-200 text-xs"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200 text-xs"
                      }
                    >
                      {isDelayed ? "Yes" : "No"}
                    </Badge>
                  }
                />
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wider">
                Content Covered
              </h4>
              <div className="rounded-lg border border-border bg-card p-3">
                <DetailRow label="Chapter Covered" value={session.chapter_covered} />
                <DetailRow
                  label="Chapter IDs"
                  value={
                    chapterIds.length > 0 ? (
                      <div className="flex flex-wrap gap-1 justify-end">
                        {chapterIds.map((cid, idx) => (
                          <Badge key={idx} variant="outline" className="font-mono text-[10px]">
                            {cid}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      "—"
                    )
                  }
                />
                {session.topics_covered && (
                  <DetailRow
                    label="Topics"
                    value={renderTopics(session.topics_covered)}
                    className="items-start"
                  />
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wider">
                Chapter Progress
              </h4>
              <div className="rounded-lg border border-border bg-card p-3">
                {renderChapterProgress(session.chapter_progress)}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wider">
                Notes
              </h4>
              <div className="rounded-lg border border-border bg-card p-3 text-sm text-foreground">
                {session.notes ? session.notes : <span className="text-muted-foreground text-xs">No notes provided.</span>}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wider">
                System Info
              </h4>
              <div className="rounded-lg border border-border bg-card p-3">
                <DetailRow label="Created At" value={session.created_at} />
                <DetailRow label="Updated At" value={session.updated_at} />
              </div>
            </div>

          </div>
        ) : (
          <div className="py-16 text-center text-muted-foreground">
            No session selected
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
