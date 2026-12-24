import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { incentiveService } from "@/service/incentiveService";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import { useToast } from "@/hooks/useToast";
import type { IncentiveSource, SchoolExcelUploadResult } from "@/types/incentives";
import { extractApiError } from "./incentiveUtils";

interface SchoolExcelUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSourceId?: string;
  onSuccess?: (result: SchoolExcelUploadResult) => void;
}

export default function SchoolExcelUploadDialog({
  open,
  onOpenChange,
  defaultSourceId,
  onSuccess,
}: SchoolExcelUploadDialogProps) {
  const toast = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [branchId, setBranchId] = useState("none");
  const [sourceId, setSourceId] = useState("none");
  const [updateExisting, setUpdateExisting] = useState(false);

  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [seminarSources, setSeminarSources] = useState<IncentiveSource[]>([]);

  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<SchoolExcelUploadResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setResult(null);
    setUpdateExisting(false);
    setSourceId(defaultSourceId || "none");

    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const baseURL = import.meta.env.VITE_APP_BASE_URL || "";

    Promise.all([
      axiosRequest({ baseURL, method: "GET", url: API.DROPDOWNS.AUTH({ type: "branches" }), headers }),
      incentiveService.listSources({ requires_school: true, is_active: true, page_size: 100 }),
    ])
      .then(([brRes, srcRes]) => {
        const list = brRes.data?.branches || brRes.data?.data || brRes.data || [];
        setBranches(Array.isArray(list) ? list : []);
        setSeminarSources(srcRes.data || []);
      })
      .catch(() => {});
  }, [open, defaultSourceId]);

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    try {
      const blob = await incentiveService.downloadSchoolExcelTemplate();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "schools_bulk_upload_template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Schools template downloaded.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to download schools template."));
    } finally {
      setDownloading(false);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select an .xlsx or .csv file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (branchId !== "none") formData.append("branch", branchId);
    if (sourceId !== "none") formData.append("source_id", sourceId);
    formData.append("update_existing", String(updateExisting));

    setUploading(true);
    try {
      const res = await incentiveService.uploadSchoolsExcel(formData);
      setResult(res.data);
      toast.success(res.message || "Schools uploaded successfully.");
      onSuccess?.(res.data);
    } catch (err) {
      toast.error(extractApiError(err, "School Excel upload failed."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            Bulk Upload Schools (Excel / CSV)
          </DialogTitle>
          <DialogDescription>
            Upload partner schools with agent details, tiered commission slabs, and priority bonus percentages.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-muted/40 border border-border">
            <div className="text-xs space-y-0.5 pr-3">
              <p className="font-semibold text-foreground">Fixed Excel Template (26 Columns)</p>
              <p className="text-muted-foreground">
                Includes google_map_link, contact_person_1–3, payout_to, agent details, seminar_taken_by, seminar_reference_by, commission slabs, and priority bonus % (incl. 12th 80–90%).
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              disabled={downloading}
              className="shrink-0 gap-1.5"
            >
              {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Template
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label>
              Upload File (.xlsx, .csv) <span className="text-destructive">*</span>
            </Label>
            <input
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setResult(null);
              }}
              className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary/15 file:text-foreground hover:file:bg-primary/25 border border-border rounded-lg p-1.5 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Assign Branch (Optional)</Label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger>
                  <SelectValue placeholder="All / Default" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None / Default</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Auto-Link to Seminar Source (Optional)</Label>
              <Select value={sourceId} onValueChange={setSourceId}>
                <SelectTrigger>
                  <SelectValue placeholder="Do not link" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Do not link</SelectItem>
                  {seminarSources.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border">
            <div>
              <p className="text-xs font-medium text-foreground">Update existing schools matched by name</p>
              <p className="text-[11px] text-muted-foreground">
                When enabled, matching schools are updated instead of skipped/errored.
              </p>
            </div>
            <Switch checked={updateExisting} onCheckedChange={setUpdateExisting} />
          </div>

          {result && (
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span className="flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Created: {result.created_count}
                </span>
                <span className="text-blue-700">Updated: {result.updated_count}</span>
                {result.error_count > 0 && (
                  <span className="flex items-center gap-1 text-destructive">
                    <AlertTriangle className="w-4 h-4" />
                    Failed: {result.error_count}
                  </span>
                )}
              </div>

              {result.errors?.length > 0 && (
                <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
                  {result.errors.map((errItem, idx) => (
                    <div
                      key={idx}
                      className="px-2.5 py-1 rounded bg-red-50 text-red-800 border border-red-200"
                    >
                      <strong>Row {errItem.row}:</strong>{" "}
                      {errItem.error ||
                        (typeof errItem.errors === "string"
                          ? errItem.errors
                          : JSON.stringify(errItem.errors))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" onClick={handleUpload} disabled={uploading || !file} className="gap-1.5">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Upload Schools
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
