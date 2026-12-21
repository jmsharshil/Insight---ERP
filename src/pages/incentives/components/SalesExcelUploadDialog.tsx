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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { incentiveService } from "@/service/incentiveService";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import type { ExcelUploadResult, PublicIncentiveSource } from "@/types/incentives";
import { extractApiError } from "./incentiveUtils";

interface SalesExcelUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (result: ExcelUploadResult) => void;
}

interface BranchOption {
  id: string;
  name: string;
}

interface UserOption {
  id: string;
  name?: string;
  full_name?: string;
  role?: string;
  email?: string;
}

const SALES_ROLES = new Set([
  "sales_executive",
  "sales_senior_executive",
  "associate_bdm",
  "senior_bdm",
  "deputy_bdm",
  "cmo",
]);

export default function SalesExcelUploadDialog({
  open,
  onOpenChange,
  onSuccess,
}: SalesExcelUploadDialogProps) {
  const { user } = useAuth();
  const toast = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [defaultSourceId, setDefaultSourceId] = useState<string>("none");
  const [branchId, setBranchId] = useState<string>(user?.branch || "none");
  const [salesPersonId, setSalesPersonId] = useState<string>(user?.id || "none");

  const [sources, setSources] = useState<PublicIncentiveSource[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [salesUsers, setSalesUsers] = useState<UserOption[]>([]);

  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ExcelUploadResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setResult(null);
    setBranchId(user?.branch || "none");
    setSalesPersonId(user?.id || "none");

    const loadDropdowns = async () => {
      try {
        const raw = localStorage.getItem("Insight_Login_Data");
        const token = raw ? JSON.parse(raw)?.access : "";
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const baseURL = import.meta.env.VITE_APP_BASE_URL || "";

        const [srcRes, branchRes, usersRes] = await Promise.all([
          incentiveService.getPublicSources(),
          axiosRequest({
            baseURL,
            method: "GET",
            url: API.DROPDOWNS.AUTH({ type: "branches" }),
            headers,
          }),
          axiosRequest({
            baseURL,
            method: "GET",
            url: API.USERS.LIST,
            headers,
          }),
        ]);

        setSources(srcRes?.data || []);

        const bData = branchRes.data?.branches || branchRes.data?.data || branchRes.data || [];
        setBranches(Array.isArray(bData) ? bData : []);

        const uRaw = usersRes.data?.results || usersRes.data?.data || usersRes.data || [];
        const uList: UserOption[] = Array.isArray(uRaw) ? uRaw : [];
        setSalesUsers(
          uList.filter((u) => !u.role || SALES_ROLES.has(u.role.toLowerCase()) || u.id === user?.id)
        );
      } catch {
        // Non-blocking fallback: upload still works without optional defaults
      }
    };

    loadDropdowns();
  }, [open, user?.branch, user?.id]);

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    try {
      const blob = await incentiveService.downloadLeadExcelTemplate();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sales_leads_template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Template downloaded.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to download Excel template."));
    } finally {
      setDownloading(false);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please choose an .xlsx, .xls, or .csv file to upload.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (defaultSourceId !== "none") formData.append("incentive_source", defaultSourceId);
    if (branchId !== "none") formData.append("branch", branchId);
    if (salesPersonId !== "none") formData.append("sales_person", salesPersonId);

    setUploading(true);
    try {
      const res = await incentiveService.uploadLeadsExcel(formData);
      setResult(res.data);
      toast.success(res.message || "Leads uploaded successfully.");
      onSuccess?.(res.data);
    } catch (err) {
      toast.error(extractApiError(err, "Excel upload failed."));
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
            Bulk Lead Upload (Excel / CSV)
          </DialogTitle>
          <DialogDescription>
            Download the formatted template, map incentive sources and schools, and upload leads in bulk.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Template download */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-muted/40 border border-border">
            <div className="text-xs space-y-0.5 pr-3">
              <p className="font-semibold text-foreground">Need the expected column headers?</p>
              <p className="text-muted-foreground">
                Columns: first_name, surname, phone_student, email, course, group_module, batch_attempt, location, source_name, source_type, school_name, note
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

          {/* File picker */}
          <div className="space-y-1.5">
            <Label>
              Upload File (.xlsx, .xls, .csv) <span className="text-destructive">*</span>
            </Label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setResult(null);
              }}
              className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary/15 file:text-foreground hover:file:bg-primary/25 border border-border rounded-lg p-1.5 cursor-pointer"
            />
          </div>

          {/* Optional default mapping */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Default Incentive Source (Optional)</Label>
              <Select value={defaultSourceId} onValueChange={setDefaultSourceId}>
                <SelectTrigger>
                  <SelectValue placeholder="Use row source_name" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Use row source_name</SelectItem>
                  {sources.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.source_type_display})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Branch (Optional)</Label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger>
                  <SelectValue placeholder="Default branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Uploader's Branch</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">Sales Person Attribution (Optional)</Label>
              <Select value={salesPersonId} onValueChange={setSalesPersonId}>
                <SelectTrigger>
                  <SelectValue placeholder="Default to logged-in uploader" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Logged-in Uploader</SelectItem>
                  {salesUsers.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.full_name || u.name || u.email || u.id}
                      {u.role ? ` (${u.role.replace(/_/g, " ")})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Upload Summary Result */}
          {result && (
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Created: {result.created_count} / {result.total_rows}
                </span>
                {result.error_count > 0 && (
                  <span className="flex items-center gap-1.5 text-destructive">
                    <AlertTriangle className="w-4 h-4" />
                    Failed: {result.error_count}
                  </span>
                )}
              </div>

              {result.created_leads?.length > 0 && (
                <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
                  {result.created_leads.map((item) => (
                    <div
                      key={`${item.row}-${item.lead_id}`}
                      className="flex items-center justify-between px-2.5 py-1 rounded bg-emerald-50/70 text-emerald-900"
                    >
                      <span>
                        Row {item.row}: <strong>{item.name}</strong>
                      </span>
                      <span className="text-emerald-700">
                        {[item.source, item.school].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}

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
            Upload Leads
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
