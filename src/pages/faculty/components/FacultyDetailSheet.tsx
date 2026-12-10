import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { facultyAction } from "@/redux/actions";
import {
  setFaculty,
  setSelectedFaculty,
  setSelectedFacultyLoading,
  updateFacultyInList,
} from "@/redux/slices/facultySlice";
import { RootState, AppDispatch } from "@/store";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Save, Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import WeeklyScheduleEditor from "@/components/schedule/WeeklyScheduleEditor";
import type { WeeklySchedule } from "@/types/schedule";
import {
  normalizeWeeklySchedule,
  createDefaultWeeklySchedule,
} from "@/utils/schedule";
import {
  type FieldErrors,
  sanitizePhone,
  sanitizePan,
  sanitizeIfsc,
  sanitizeDigits,
  validateRequired,
  validateEmail,
  validatePhone,
  validatePan,
  validateIfsc,
  validateNonNegativeNumber,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { FieldError, errorInputClass } from "@/components/common/FieldError";

const FACULTY_LEVELS = [
  { value: "executive", label: "Executive" },
  { value: "professional", label: "Professional" },
];

const EMPLOYMENT_TYPES = [
  { value: "full_time", label: "Full Time" },
  { value: "part_time", label: "Part Time" },
  { value: "visiting", label: "Visiting" },
];

interface FacultyDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  facultyId: string | null;
}

export default function FacultyDetailSheet({
  open,
  onOpenChange,
  facultyId,
}: FacultyDetailSheetProps) {
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();

  const { selectedFaculty, selectedFacultyLoading } = useSelector(
    (state: RootState) => state.faculty,
  );

  const [isEditing, setIsEditing] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const [editForm, setEditForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    qualification: "",
    // specialization: "",
    // subject_expertise: "",
    level: "",
    employment_type: "",
    salary: 0,
    hourly_rate: 0,
    session_hours: 0,
    bank_account: "",
    ifsc_code: "",
    pan_number: "",
    is_active: true,
    branch_id: "",
    work_start_time: "",
    work_end_time: "",
    weekly_schedule: createDefaultWeeklySchedule() as WeeklySchedule,
    salary_retention_percentage: "0",
  });

  // Fetch faculty details when sheet opens with a facultyId
  useEffect(() => {
    if (open && facultyId) {
      dispatch(setSelectedFacultyLoading(true));
      dispatch({
        type: facultyAction.GET_FACULTY_DETAILS,
        method: "GET",
        endPoint: `/api/v1/faculty/${facultyId}/`,
        auth: true,
        setLoading: (val: boolean) => dispatch(setSelectedFacultyLoading(val)),
        getResponse: (res: any) => {
          const data = res?.data || res;
          if (data?.id) {
            dispatch(setSelectedFaculty(data));
          }
        },
        getError: (err: any) => {
          toast.error("Failed to load faculty details");
        },
      } as any);
    }
    if (!open) {
      setIsEditing(false);
      setFieldErrors({});
      dispatch(setSelectedFaculty(null));
    }
  }, [open, facultyId]);

  // Sync edit form with selectedFaculty
  useEffect(() => {
    if (selectedFaculty) {
      setEditForm({
        full_name: selectedFaculty.full_name || "",
        email: selectedFaculty.email || "",
        phone: selectedFaculty.phone || "",
        qualification: selectedFaculty.qualification || "",
        // specialization: selectedFaculty.specialization || "",
        // subject_expertise: selectedFaculty.subject_expertise || "",
        level: selectedFaculty.level || "",
        employment_type: selectedFaculty.employment_type || "",
        salary: selectedFaculty.salary ? parseFloat(selectedFaculty.salary.toString()) : 0,
        hourly_rate: selectedFaculty.hourly_rate
          ? parseFloat(selectedFaculty.hourly_rate.toString())
          : 0,
        session_hours: selectedFaculty.session_hours
          ? parseFloat(selectedFaculty.session_hours.toString())
          : 0,
        bank_account: selectedFaculty.bank_account || "",
        ifsc_code: selectedFaculty.ifsc_code || "",
        pan_number: selectedFaculty.pan_number || "",
        is_active: selectedFaculty.is_active ?? true,
        branch_id: selectedFaculty.branch || "",
        work_start_time: selectedFaculty.work_start_time || "",
        work_end_time: selectedFaculty.work_end_time || "",
        weekly_schedule: normalizeWeeklySchedule(
          selectedFaculty.weekly_schedule,
          selectedFaculty.work_start_time,
          selectedFaculty.work_end_time
        ),
        salary_retention_percentage: selectedFaculty.salary_retention_percentage !== undefined ? String(Number(selectedFaculty.salary_retention_percentage)) : "0",
      });
    }
  }, [selectedFaculty]);

  const handleUpdate = () => {
    if (!selectedFaculty) return;
    const bankAcc = editForm.bank_account.trim();
    const errors = cleanErrors({
      full_name: validateRequired(editForm.full_name, "Full name"),
      email: validateEmail(editForm.email, true, "Email"),
      phone: validatePhone(editForm.phone, true, "Phone number"),
      salary:
        editForm.employment_type === "full_time"
          ? validateNonNegativeNumber(editForm.salary, false, "Salary")
          : undefined,
      hourly_rate:
        editForm.employment_type === "part_time" || editForm.employment_type === "visiting"
          ? validateNonNegativeNumber(editForm.hourly_rate, false, "Hourly rate")
          : undefined,
      session_hours:
        editForm.employment_type === "part_time" || editForm.employment_type === "visiting"
          ? validateNonNegativeNumber(editForm.session_hours, false, "Session hours")
          : undefined,
      bank_account:
        bankAcc && !/^\d{9,20}$/.test(bankAcc)
          ? "Bank account number must be 9 to 20 digits."
          : undefined,
      ifsc_code: validateIfsc(editForm.ifsc_code, false),
      pan_number: validatePan(editForm.pan_number, false),
    });
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the highlighted errors.");
      return;
    }
    setFieldErrors({});
    setUpdateLoading(true);
    dispatch({
      type: facultyAction.UPDATE_FACULTY,
      method: "PATCH",
      endPoint: `/api/v1/faculty/${selectedFaculty.id}/`,
      body: editForm,
      auth: true,
      setLoading: (val: boolean) => setUpdateLoading(val),
      getResponse: (res: any) => {
        const data = res?.data || res;
        toast.success("Faculty updated successfully");
        dispatch(setSelectedFaculty(data));
        dispatch(updateFacultyInList(data));
        setIsEditing(false);
        // Refresh faculty list
        dispatch({
          type: facultyAction.GET_FACULTY,
          method: "GET",
          endPoint: "/api/v1/faculty/",
          auth: true,
          setLoading: () => {},
          getResponse: (listRes: any) => {
            if (listRes.data) dispatch(setFaculty(listRes.data));
          },
          getError: () => {},
        } as any);
      },
      getError: (err: any) => {
        toast.error("Failed to update faculty");
      },
    } as any);
  };

  // Detail row helper
  const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex justify-between py-2.5 border-b border-border/50 last:border-0">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="text-sm font-medium text-right max-w-[60%] truncate">{value || "—"}</span>
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="flex flex-row items-center justify-between mt-2">
          <SheetTitle>
            {selectedFacultyLoading
              ? "Loading..."
              : isEditing
                ? "Edit Faculty"
                : selectedFaculty?.full_name || "Faculty Details"}
          </SheetTitle>
          {selectedFaculty && !isEditing && !selectedFacultyLoading && (
            <Button variant="outline" size="sm" onClick={() => { setFieldErrors({}); setIsEditing(true); }}>
              <Pencil className="w-4 h-4 mr-2" /> Edit
            </Button>
          )}
        </SheetHeader>

        {selectedFacultyLoading ? (
          <div className="py-16 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground mt-2">Loading faculty details...</p>
          </div>
        ) : selectedFaculty ? (
          <div className="mt-6">
            {isEditing ? (
              /* ── Edit Mode ── */
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Full Name</Label>
                    <Input
                      maxLength={100}
                      value={editForm.full_name}
                      onChange={(e) => {
                        setEditForm((f) => ({ ...f, full_name: e.target.value }));
                        setFieldErrors((err) => ({ ...err, full_name: undefined }));
                      }}
                      className={errorInputClass(Boolean(fieldErrors.full_name))}
                    />
                    <FieldError message={fieldErrors.full_name} />
                  </div>
                  <div className="space-y-1">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      maxLength={150}
                      value={editForm.email}
                      onChange={(e) => {
                        setEditForm((f) => ({ ...f, email: e.target.value }));
                        setFieldErrors((err) => ({ ...err, email: undefined }));
                      }}
                      className={errorInputClass(Boolean(fieldErrors.email))}
                    />
                    <FieldError message={fieldErrors.email} />
                  </div>
                  <div className="space-y-1">
                    <Label>Phone</Label>
                    <Input
                      maxLength={10}
                      value={editForm.phone}
                      onChange={(e) => {
                        setEditForm((f) => ({ ...f, phone: sanitizePhone(e.target.value) }));
                        setFieldErrors((err) => ({ ...err, phone: undefined }));
                      }}
                      className={errorInputClass(Boolean(fieldErrors.phone))}
                    />
                    <FieldError message={fieldErrors.phone} />
                  </div>
                  <div className="space-y-1">
                    <Label>Status</Label>
                    <div className="flex items-center space-x-2 pt-2">
                      <Switch
                        checked={editForm.is_active}
                        onCheckedChange={(c) => setEditForm((f) => ({ ...f, is_active: c }))}
                      />
                      <Label>{editForm.is_active ? "Active" : "Inactive"}</Label>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>Level</Label>
                    <Select
                      value={editForm.level}
                      onValueChange={(v) => setEditForm((f) => ({ ...f, level: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                      <SelectContent>
                        {FACULTY_LEVELS.map((l) => (
                          <SelectItem key={l.value} value={l.value}>
                            {l.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Employment Type</Label>
                    <Select
                      value={editForm.employment_type}
                      onValueChange={(v) => setEditForm((f) => ({ ...f, employment_type: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {EMPLOYMENT_TYPES.map((l) => (
                          <SelectItem key={l.value} value={l.value}>
                            {l.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {editForm.employment_type === "full_time" && (
                    <div className="space-y-1 col-span-2">
                      <Label>Salary</Label>
                      <Input
                        type="number" min="0"
                        value={editForm.salary}
                        onChange={(e) => {
                          setEditForm((f) => ({
                            ...f,
                            salary: parseFloat(e.target.value) || 0,
                          }));
                          setFieldErrors((err) => ({ ...err, salary: undefined }));
                        }}
                        className={errorInputClass(Boolean(fieldErrors.salary))}
                      />
                      <FieldError message={fieldErrors.salary} />
                    </div>
                  )}
                  {(editForm.employment_type === "part_time" ||
                    editForm.employment_type === "visiting") && (
                    <>
                      <div className="space-y-1">
                        <Label>Hourly Rate</Label>
                        <Input
                          type="number" min="0"
                          value={editForm.hourly_rate}
                          onChange={(e) => {
                            setEditForm((f) => ({
                              ...f,
                              hourly_rate: parseFloat(e.target.value) || 0,
                            }));
                            setFieldErrors((err) => ({ ...err, hourly_rate: undefined }));
                          }}
                          className={errorInputClass(Boolean(fieldErrors.hourly_rate))}
                        />
                        <FieldError message={fieldErrors.hourly_rate} />
                      </div>
                      <div className="space-y-1">
                        <Label>Session Hours</Label>
                        <Input
                          type="number" min="0"
                          value={editForm.session_hours}
                          onChange={(e) => {
                            setEditForm((f) => ({
                              ...f,
                              session_hours: parseFloat(e.target.value) || 0,
                            }));
                            setFieldErrors((err) => ({ ...err, session_hours: undefined }));
                          }}
                          className={errorInputClass(Boolean(fieldErrors.session_hours))}
                        />
                        <FieldError message={fieldErrors.session_hours} />
                      </div>
                    </>
                  )}
                  {["full_time", "part_time"].includes(editForm.employment_type) && (
                    <div className="col-span-2 pt-2">
                      <WeeklyScheduleEditor
                        value={editForm.weekly_schedule}
                        isEditing={true}
                        onChange={(newSchedule) => {
                          setEditForm((f) => ({
                            ...f,
                            weekly_schedule: newSchedule,
                            work_start_time: newSchedule.monday?.start_time || f.work_start_time,
                            work_end_time: newSchedule.monday?.end_time || f.work_end_time,
                          }));
                        }}
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label>Salary Retention Percentage</Label>
                    <Select
                      value={editForm.salary_retention_percentage}
                      onValueChange={(v) => setEditForm((f) => ({ ...f, salary_retention_percentage: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select percentage" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="10">10%</SelectItem>
                        <SelectItem value="15">15%</SelectItem>
                        <SelectItem value="20">20%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1 col-span-2 md:col-span-1">
                    <Label>Qualification</Label>
                    <Input
                      maxLength={120}
                      value={editForm.qualification}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, qualification: e.target.value }))
                      }
                    />
                  </div>
                  {/* <div className="space-y-1 col-span-2">
                    <Label>Specialization</Label>
                    <Input
                      value={editForm.specialization}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, specialization: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <Label>Subject Expertise</Label>
                    <Input
                      value={editForm.subject_expertise}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, subject_expertise: e.target.value }))
                      }
                    />
                  </div> */}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border">
                  <div className="space-y-1">
                    <Label>Bank Account</Label>
                    <Input
                      maxLength={20}
                      value={editForm.bank_account}
                      onChange={(e) => {
                        setEditForm((f) => ({ ...f, bank_account: sanitizeDigits(e.target.value, 20) }));
                        setFieldErrors((err) => ({ ...err, bank_account: undefined }));
                      }}
                      className={errorInputClass(Boolean(fieldErrors.bank_account))}
                    />
                    <FieldError message={fieldErrors.bank_account} />
                  </div>
                  <div className="space-y-1">
                    <Label>IFSC Code</Label>
                    <Input
                      maxLength={11}
                      value={editForm.ifsc_code}
                      onChange={(e) => {
                        setEditForm((f) => ({ ...f, ifsc_code: sanitizeIfsc(e.target.value) }));
                        setFieldErrors((err) => ({ ...err, ifsc_code: undefined }));
                      }}
                      className={errorInputClass(Boolean(fieldErrors.ifsc_code))}
                    />
                    <FieldError message={fieldErrors.ifsc_code} />
                  </div>
                  <div className="space-y-1">
                    <Label>PAN Number</Label>
                    <Input
                      maxLength={10}
                      value={editForm.pan_number}
                      onChange={(e) => {
                        setEditForm((f) => ({ ...f, pan_number: sanitizePan(e.target.value) }));
                        setFieldErrors((err) => ({ ...err, pan_number: undefined }));
                      }}
                      className={errorInputClass(Boolean(fieldErrors.pan_number))}
                    />
                    <FieldError message={fieldErrors.pan_number} />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => { setIsEditing(false); setFieldErrors({}); }}>
                    Cancel
                  </Button>
                  <Button onClick={handleUpdate} disabled={updateLoading}>
                    {updateLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    <Save className="w-4 h-4 mr-2" /> Save Changes
                  </Button>
                </div>
              </div>
            ) : (
              /* ── View Mode ── */
              <div className="space-y-5">
                {/* Header with avatar */}
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-border">
                  <div className="flex items-center gap-4">
                    {selectedFaculty.photo_url ? (
                      <img
                        src={selectedFaculty.photo_url}
                        alt={selectedFaculty.full_name}
                        className="w-16 h-16 rounded-full object-cover border-2 border-border"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl">
                        {selectedFaculty.full_name
                          .split(" ")
                          .map((n: string) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                    )}
                    <div>
                      <div className="text-base font-semibold">{selectedFaculty.full_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {selectedFaculty.employee_id}
                      </div>
                      <div className="flex gap-2 mt-1">
                        <Badge
                          className={
                            selectedFaculty.is_active
                              ? "bg-success/20 text-success"
                              : "bg-destructive/20 text-destructive"
                          }
                        >
                          {selectedFaculty.is_active ? "Active" : "Inactive"}
                        </Badge>
                        <Badge variant="secondary" className="capitalize">
                          {selectedFaculty.employment_type_display}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                {/* QR Code Scan Card */}
                {(selectedFaculty.qr_code_url || selectedFaculty.qr_code) && (
                  <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border border-primary/25 p-5 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="bg-white rounded-lg p-3 border border-border shadow-md">
                      <img
                        src={selectedFaculty.qr_code_url || selectedFaculty.qr_code || ""}
                        alt="QR Code"
                        className="w-48 h-48 object-contain"
                      />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-foreground">
                        Digital QR Identity Card
                      </h4>
                      <p className="text-xs text-muted-foreground max-w-[280px]">
                        Scan this QR code with the attendance reader terminal or mobile app to log
                        sessions.
                      </p>
                    </div>
                  </div>
                )}

                {/* Personal Information */}
                <div>
                  <h4 className="text-sm font-semibold mb-1 text-muted-foreground uppercase tracking-wider">
                    Personal Information
                  </h4>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <DetailRow label="Email" value={selectedFaculty.email} />
                    <DetailRow label="Phone" value={selectedFaculty.phone} />
                    <DetailRow label="Joining Date" value={selectedFaculty.joining_date} />
                    <DetailRow label="Created At" value={selectedFaculty.created_at} />
                  </div>
                </div>

                {/* Professional Details */}
                <div>
                  <h4 className="text-sm font-semibold mb-1 text-muted-foreground uppercase tracking-wider">
                    Professional Details
                  </h4>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <DetailRow label="Level" value={selectedFaculty.level_display} />
                    <DetailRow
                      label="Employment Type"
                      value={selectedFaculty.employment_type_display}
                    />
                    {["full_time", "part_time"].includes(selectedFaculty.employment_type) && (
                      <div className="py-2.5 border-b border-border/50 last:border-0">
                        <span className="text-muted-foreground text-sm block mb-2">Weekly Schedule & Shifts</span>
                        <WeeklyScheduleEditor
                          value={selectedFaculty.weekly_schedule}
                          isEditing={false}
                        />
                      </div>
                    )}
                    <DetailRow label="Qualification" value={selectedFaculty.qualification} />
                    {/* <DetailRow label="Specialization" value={selectedFaculty.specialization} /> */}
                    <div className="flex justify-between items-start py-2.5 border-b border-border/50 last:border-0 gap-4">
                      <span className="text-muted-foreground text-sm whitespace-nowrap mt-0.5">
                        Subject Expertise
                      </span>
                      <div className="flex flex-wrap gap-1.5 justify-end">
                        {selectedFaculty.subject_name ? (
                          selectedFaculty.subject_name
                            .split(",")
                            .map((subject: string, idx: number) => (
                              <Badge key={idx} variant="secondary" className="font-medium text-xs">
                                {subject.trim()}
                              </Badge>
                            ))
                        ) : (
                          <span className="text-sm font-medium">—</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Financial Details */}
                <div>
                  <h4 className="text-sm font-semibold mb-1 text-muted-foreground uppercase tracking-wider">
                    Financial Details
                  </h4>
                  <div className="rounded-lg border border-border bg-card p-3">
                    {selectedFaculty.employment_type === "full_time" && (
                      <DetailRow
                        label="Salary"
                        value={
                          selectedFaculty.salary
                            ? `₹${parseFloat(selectedFaculty.salary).toLocaleString()}`
                            : "—"
                        }
                      />
                    )}
                    {(selectedFaculty.employment_type === "part_time" ||
                      selectedFaculty.employment_type === "visiting") && (
                      <>
                        <DetailRow
                          label="Hourly Rate"
                          value={
                            selectedFaculty.hourly_rate
                              ? `₹${parseFloat(selectedFaculty.hourly_rate).toLocaleString()}`
                              : "—"
                          }
                        />
                        <DetailRow
                          label="Session Hours"
                          value={selectedFaculty.session_hours || "0"}
                        />
                      </>
                    )}
                    <DetailRow label="Salary Retention Percentage" value={selectedFaculty.salary_retention_percentage !== undefined ? `${Number(selectedFaculty.salary_retention_percentage)}%` : "0%"} />
                    <DetailRow label="Bank Account" value={selectedFaculty.bank_account} />
                    <DetailRow label="IFSC Code" value={selectedFaculty.ifsc_code} />
                    <DetailRow label="PAN Number" value={selectedFaculty.pan_number} />
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-16 text-center text-muted-foreground">No faculty selected</div>
        )}
      </SheetContent>
    </Sheet>
  );
}
