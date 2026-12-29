import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { useDropdown } from "@/hooks/useDropdown";
import { useIndianCities, useIndianStates } from "@/hooks/useIndianStates";
import { useToast } from "@/hooks/useToast";
import { leadActions } from "@/redux/actions";
import { API } from "@/service/api";
import { axiosRequest } from "@/service/axiosRequest";
import { AppDispatch } from "@/store";
import logo from "@/assets/logo.png";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CheckCircle2,
  Building2,
  Phone,
  GraduationCap,
  MapPin,
  Search,
  Loader2,
  Mail,
  User,
  PhoneCall,
  ClipboardList,
  BookOpen,
  Calendar,
  MapPinned,
  School,
  BarChart3,
  Award,
  Megaphone,
  ShieldCheck,
} from "lucide-react";

import { THEME } from "@/config/theme";
import {
  QUALIFICATION_OPTIONS,
  getAllowedCoursesForQualification,
  getCourseLabel,
  getDefaultCourseForQualification,
} from "@/utils/courseQualification";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import { LocationSelectField } from "@/components/forms/LocationSelectField";
import IncentiveAttributionFields, {
  type IncentiveAttributionMeta,
} from "@/components/forms/IncentiveAttributionFields";
import {
  FieldErrors,
  cleanErrors,
  firstError,
  hasErrors,
  sanitizeDecimal,
  sanitizePhone,
  sanitizePincode,
  validateEmail,
  validatePercentage,
  validatePhone,
  validatePincode,
  validateRequired,
} from "@/utils/formValidation";

/* ─── Theme constants ───────────────────────────────────────── */
const T = {
  ...THEME.colors,
  headingFont: THEME.fontFamily.heading,
  bodyFont: THEME.fontFamily.body,
};

/* ─── Reusable section card ─────────────────────────────────── */
function SectionCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-2xl overflow-hidden transition-shadow duration-300 hover:shadow-md"
      style={{
        border: `1px solid ${T.border}`,
        background: T.card,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}
    >
      <div
        className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center gap-2.5"
        style={{ background: T.grayDark }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: "rgba(247,169,0,0.15)" }}
        >
          <Icon className="w-4 h-4" style={{ color: T.primary }} />
        </div>
        <h2
          className="text-base sm:text-lg font-semibold text-white"
          style={{ fontFamily: T.headingFont }}
        >
          {title}
        </h2>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  );
}

/* ─── Sub-section header ────────────────────────────────────── */
function SubSection({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div
        className="w-7 h-7 rounded-md flex items-center justify-center"
        style={{ background: `${T.primary}18` }}
      >
        <Icon className="w-3.5 h-3.5" style={{ color: T.primaryDark }} />
      </div>
      <h3
        className="font-semibold text-sm sm:text-base"
        style={{ color: T.navy, fontFamily: T.headingFont }}
      >
        {title}
      </h3>
    </div>
  );
}

/* ─── Component ─────────────────────────────────────────────── */
export default function LeadsInquiryForm() {
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formType, setFormType] = useState<"contact" | "inquiry">("contact");
  const [submittedLeadId, setSubmittedLeadId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<string>>({});
  const [incentiveMeta, setIncentiveMeta] = useState<IncentiveAttributionMeta>({
    requiresSchool: false,
    hasDefaultSchool: false,
  });

  // Fetch branches
  const {
    options: branches,
    loading: branchesLoading,
    fetchOptions: fetchBranches,
  } = useDropdown("branches", false);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const { states: indianStates, loading: statesLoading } = useIndianStates();

  // ── Inquiry state
  const [inquiryData, setInquiryData] = useState({
    course: "cseet",
    group_module: "full",
    batch_attempt: "june",
    first_name: "",
    surname: "",
    father_name: "",
    mother_name: "",
    dob: "",
    category: "gen",
    email: "",
    email_parent: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
    country: "INDIA",
    phone_student: "",
    phone_father: "",
    phone_student_2: "",
    qualification: "appearing_12",
    tenth_board: "gseb",
    tenth_medium: "english",
    tenth_school: "",
    tenth_coaching: "",
    tenth_percentage: "",
    tenth_percentile: "",
    twelfth_board: "gseb",
    twelfth_medium: "english",
    twelfth_school: "",
    twelfth_coaching: "",
    twelfth_percentage: "",
    twelfth_percentile: "",
    reference: "google",
    reference_name: "",
    inquiry_date: new Date().toISOString().split("T")[0],
    incentive_source: "",
    school: "",
    school_name_manual: "",
    tele_caller: "",
    counsellor: "",
    sales_person: "",
    front_desk: "",
    // location: "",
    consent: true,
    branch: "",
  });

  const { cities: indianCities, loading: citiesLoading } = useIndianCities(
    inquiryData.state,
    indianStates
  );
  const [manualState, setManualState] = useState(false);
  const [manualCity, setManualCity] = useState(false);

  // ── Contact state
  const [contactData, setContactData] = useState({
    first_name: "",
    email: "",
    phone_student: "",
    qualification: "appearing_12",
    course: "cseet",
    incentive_source: "",
    school: "",
    school_name_manual: "",
    tele_caller: "",
    counsellor: "",
    sales_person: "",
    front_desk: "",
    consent: true,
    // branch: "",
  });

  const handleInquiryChange = (field: string, value: string | boolean | number) => {
    // Convert string inputs to uppercase except email and enum/dropdown select keys
    let processedValue = value;
    if (typeof value === "string") {
      if (field === "phone_student" || field === "phone_father" || field === "phone_student_2") {
        processedValue = sanitizePhone(value);
      } else if (field === "pincode") {
        processedValue = sanitizePincode(value);
      } else if (
        field === "tenth_percentage" ||
        field === "tenth_percentile" ||
        field === "twelfth_percentage" ||
        field === "twelfth_percentile"
      ) {
        processedValue = sanitizeDecimal(value, 2);
      } else if (field === "email" || field === "email_parent") {
        processedValue = value.toLowerCase();
      } else {
        const preserveCaseFields = [
          "course", "group_module", "batch_attempt", "qualification",
          "tenth_medium", "tenth_board", "twelfth_medium", "twelfth_board", "category", "reference", "branch", "dob", "inquiry_date",
          "incentive_source", "school", "school_name_manual", "tele_caller", "counsellor", "sales_person", "front_desk"
        ];
        if (!preserveCaseFields.includes(field)) {
          processedValue = value.toUpperCase();
        }
      }
    }

    setInquiryData((prev) => {
      const updated = { ...prev, [field]: processedValue };
      if (field === "state" && String(processedValue) !== prev.state) {
        updated.city = "";
      }
      const effectiveCourse =
        field === "qualification"
          ? getDefaultCourseForQualification(String(processedValue))
          : field === "course"
          ? String(processedValue)
          : null;

      if (effectiveCourse) {
        updated.course = effectiveCourse;
        if (effectiveCourse === "cseet") {
          updated.group_module = "full";
          if (!["june", "oct", "feb"].includes(prev.batch_attempt)) {
            updated.batch_attempt = "june";
          }
        } else if (effectiveCourse === "cs_executive" || effectiveCourse === "cs_professional") {
          updated.group_module = "module_1";
          if (!["june", "dec"].includes(prev.batch_attempt)) {
            updated.batch_attempt = "june";
          }
        }
      }
      return updated;
    });

    if (
      fieldErrors[field] ||
      (field === "qualification" && fieldErrors.course) ||
      (field === "state" && fieldErrors.city)
    ) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: undefined,
        ...(field === "qualification" ? { course: undefined } : {}),
        ...(field === "state" ? { city: undefined } : {}),
      }));
    }
  };

  useEffect(() => {
    setInquiryData((prev) => ({
      ...prev,
      group_module:
        prev.course === "cseet" ? "full" : "module_1",
    }));
  }, [inquiryData.course]);

  const handleContactChange = (field: string, value: string | boolean) => {
    let processedValue = value;
    if (typeof value === "string") {
      if (field === "phone_student") {
        processedValue = sanitizePhone(value);
      } else if (field === "email") {
        processedValue = value.toLowerCase();
      } else if (
        ![
          "course",
          "branch",
          "qualification",
          "incentive_source",
          "school",
          "school_name_manual",
          "tele_caller",
          "counsellor",
          "sales_person",
          "front_desk",
        ].includes(field)
      ) {
        processedValue = value.toUpperCase();
      }
    }
    setContactData((prev) => {
      const updated = { ...prev, [field]: processedValue };
      if (field === "qualification") {
        updated.course = getDefaultCourseForQualification(String(processedValue));
      }
      return updated;
    });
    if (
      fieldErrors[field] ||
      (field === "qualification" && fieldErrors.course) ||
      (field === "state" && fieldErrors.city)
    ) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: undefined,
        ...(field === "qualification" ? { course: undefined } : {}),
        ...(field === "state" ? { city: undefined } : {}),
      }));
    }
  };

  /* ──0 Submit ── */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (formType === "contact") {
      const needsSchool =
        incentiveMeta.requiresSchool &&
        !contactData.school &&
        !contactData.school_name_manual.trim();
      const errors = cleanErrors({
        first_name: validateRequired(contactData.first_name, "Full Name"),
        phone_student: validatePhone(contactData.phone_student, true, "Student Phone"),
        qualification: validateRequired(contactData.qualification, "Current Qualification"),
        course: validateRequired(contactData.course, "Level"),
        incentive_source: validateRequired(contactData.incentive_source, "How did you hear about us?"),
        school: needsSchool ? "Please select a partner school or enter a school name." : undefined,
      });
      if (hasErrors(errors)) {
        setFieldErrors(errors);
        toast.error(firstError(errors) || "Please fill in all compulsory fields marked with *");
        return;
      }
      setFieldErrors({});
    } else {
      const todayStr = new Date().toISOString().split("T")[0];
      let dobErr = validateRequired(inquiryData.dob, "Date of Birth");
      if (!dobErr && inquiryData.dob > todayStr) {
        dobErr = "Date of Birth cannot be in the future.";
      }

      // Ensure Student Phone, Father Phone, and Mother Phone are distinct
      const cleanStudent = inquiryData.phone_student.trim().replace(/\D/g, "");
      const cleanFather = inquiryData.phone_father.trim().replace(/\D/g, "");
      const cleanMother = inquiryData.phone_student_2.trim().replace(/\D/g, "");

      let fatherPhoneErr = validatePhone(inquiryData.phone_father, true, "Father's Phone");
      if (!fatherPhoneErr && cleanStudent && cleanFather && cleanStudent.slice(-10) === cleanFather.slice(-10)) {
        fatherPhoneErr = "Father's phone number cannot be the same as Student's phone number.";
      }

      let motherPhoneErr = validatePhone(inquiryData.phone_student_2, false, "Mother's Phone");
      if (!motherPhoneErr && cleanStudent && cleanMother && cleanStudent.slice(-10) === cleanMother.slice(-10)) {
        motherPhoneErr = "Mother's phone number cannot be the same as Student's phone number.";
      } else if (!motherPhoneErr && cleanFather && cleanMother && cleanFather.slice(-10) === cleanMother.slice(-10)) {
        motherPhoneErr = "Father's phone number and Mother's phone number cannot be the same.";
      }

      const errors = cleanErrors({
        course: validateRequired(inquiryData.course, "Course"),
        group_module: validateRequired(inquiryData.group_module, "Group Module"),
        batch_attempt: validateRequired(inquiryData.batch_attempt, "Batch Attempt"),
        first_name: validateRequired(inquiryData.first_name, "First Name"),
        surname: validateRequired(inquiryData.surname, "Surname"),
        father_name: validateRequired(inquiryData.father_name, "Father's Name"),
        mother_name: validateRequired(inquiryData.mother_name, "Mother's Name"),
        dob: dobErr,
        category: validateRequired(inquiryData.category, "Category"),
        phone_student: validatePhone(inquiryData.phone_student, true, "Student Phone"),
        phone_father: fatherPhoneErr,
        phone_student_2: motherPhoneErr,
        email: validateEmail(inquiryData.email, true, "Student Email"),
        email_parent: validateEmail(inquiryData.email_parent, true, "Parent Email"),
        street: validateRequired(inquiryData.street, "Street Address"),
        city: validateRequired(inquiryData.city, "City"),
        state: validateRequired(inquiryData.state, "State"),
        pincode: validatePincode(inquiryData.pincode, true),
        country: validateRequired(inquiryData.country, "Country"),
        qualification: validateRequired(inquiryData.qualification, "Current Qualification"),
        tenth_board: validateRequired(inquiryData.tenth_board, "10th Board"),
        tenth_medium: validateRequired(inquiryData.tenth_medium, "10th Medium"),
        tenth_school: validateRequired(inquiryData.tenth_school, "10th School Name"),
        tenth_coaching: validateRequired(inquiryData.tenth_coaching, "10th Coaching Institute"),
        tenth_percentage: validatePercentage(inquiryData.tenth_percentage, true, "10th Percentage"),
        tenth_percentile: validatePercentage(inquiryData.tenth_percentile, true, "10th Percentile"),
        twelfth_board: validateRequired(inquiryData.twelfth_board, "12th Board"),
        twelfth_medium: validateRequired(inquiryData.twelfth_medium, "12th Medium"),
        twelfth_school: validateRequired(inquiryData.twelfth_school, "12th School Name"),
        twelfth_coaching: validateRequired(inquiryData.twelfth_coaching, "12th Coaching Institute"),
        twelfth_percentage: validatePercentage(inquiryData.twelfth_percentage, false, "12th Percentage"),
        twelfth_percentile: validatePercentage(inquiryData.twelfth_percentile, false, "12th Percentile"),
        inquiry_date: validateRequired(inquiryData.inquiry_date, "Inquiry Date"),
        branch: validateRequired(inquiryData.branch, "Branch"),
        incentive_source: validateRequired(inquiryData.incentive_source, "How did you hear about us?"),
        school:
          incentiveMeta.requiresSchool &&
          !inquiryData.school &&
          !inquiryData.school_name_manual.trim()
            ? "Please select a partner school or enter a school name."
            : undefined,
      });

      if (hasErrors(errors)) {
        setFieldErrors(errors);
        toast.error(firstError(errors) || "Please fix the highlighted fields.");
        return;
      }
      setFieldErrors({});
    }

    let payload: Record<string, unknown>;

    if (formType === "contact") {
      payload = {
        form_type: "contact",
        first_name: contactData.first_name,
        email: contactData.email,
        phone_student: contactData.phone_student,
        qualification: contactData.qualification,
        course: contactData.course,
        consent: contactData.consent,
        ...(contactData.incentive_source ? { incentive_source: contactData.incentive_source } : {}),
        ...(contactData.school ? { school: contactData.school } : {}),
        ...(contactData.school_name_manual.trim()
          ? { school_name_manual: contactData.school_name_manual.trim() }
          : {}),
        ...(contactData.tele_caller ? { tele_caller: contactData.tele_caller } : {}),
        ...(contactData.counsellor ? { counsellor: contactData.counsellor } : {}),
        ...(contactData.sales_person ? { sales_person: contactData.sales_person } : {}),
        ...(contactData.front_desk ? { front_desk: contactData.front_desk } : {}),
        // branch: contactData.branch,
      };
    } else {
      payload = {
        form_type: "inquiry",
        course: inquiryData.course,
        group_module: inquiryData.group_module,
        batch_attempt: inquiryData.batch_attempt,
        first_name: inquiryData.first_name,
        surname: inquiryData.surname,
        father_name: inquiryData.father_name,
        mother_name: inquiryData.mother_name,
        dob: inquiryData.dob,
        category: inquiryData.category,
        email: inquiryData.email,
        email_parent: inquiryData.email_parent,
        street: inquiryData.street,
        city: inquiryData.city,
        state: inquiryData.state,
        pincode: inquiryData.pincode,
        country: inquiryData.country,
        phone_student: inquiryData.phone_student,
        phone_father: inquiryData.phone_father,
        phone_student_2: inquiryData.phone_student_2,
        qualification: inquiryData.qualification,
        tenth_board: inquiryData.tenth_board,
        tenth_medium: inquiryData.tenth_medium,
        tenth_school: inquiryData.tenth_school,
        tenth_coaching: inquiryData.tenth_coaching,
        tenth_percentage: inquiryData.tenth_percentage
          ? parseFloat(inquiryData.tenth_percentage)
          : null,
        tenth_percentile: inquiryData.tenth_percentile
          ? parseFloat(inquiryData.tenth_percentile)
          : null,
        twelfth_board: inquiryData.twelfth_board,
        twelfth_medium: inquiryData.twelfth_medium,
        twelfth_school: inquiryData.twelfth_school,
        twelfth_coaching: inquiryData.twelfth_coaching,
        twelfth_percentage: inquiryData.twelfth_percentage
          ? parseFloat(inquiryData.twelfth_percentage)
          : null,
        twelfth_percentile: inquiryData.twelfth_percentile
          ? parseFloat(inquiryData.twelfth_percentile)
          : null,
        reference: inquiryData.reference,
        reference_name: inquiryData.reference === "other" ? inquiryData.reference_name : "",
        inquiry_date: inquiryData.inquiry_date,
        ...(inquiryData.incentive_source ? { incentive_source: inquiryData.incentive_source } : {}),
        ...(inquiryData.school ? { school: inquiryData.school } : {}),
        ...(inquiryData.school_name_manual.trim()
          ? { school_name_manual: inquiryData.school_name_manual.trim() }
          : {}),
        ...(inquiryData.tele_caller ? { tele_caller: inquiryData.tele_caller } : {}),
        ...(inquiryData.counsellor ? { counsellor: inquiryData.counsellor } : {}),
        ...(inquiryData.sales_person ? { sales_person: inquiryData.sales_person } : {}),
        ...(inquiryData.front_desk ? { front_desk: inquiryData.front_desk } : {}),
        // location: inquiryData.location,
        consent: inquiryData.consent,
        branch: inquiryData.branch,
      };
    }

    setLoading(true);
    dispatch({
      type: leadActions.CREATE_LEAD,
      method: "POST",
      endPoint: API.LEADS.CREATE,
      body: payload,
      auth: false,
      setLoading: (val: boolean) => setLoading(val),
      getResponse: async (res: any) => {
        setIsSubmitted(true);
        const resData = res?.data?.data || res?.data || res;
        const leadId = resData?.lead_id || resData?.id || res?.lead_id || res?.data?.lead_id;
        const returnedAdmissionId = resData?.admission || resData?.admission_id;

        let targetAdmissionId = returnedAdmissionId ? String(returnedAdmissionId) : null;
        const cleanPhone = inquiryData.phone_student.trim().replace(/\D/g, "");
        const clean10 = cleanPhone.slice(-10);

        // If backend did not return admission id directly, query the admission created for this student's phone
        if (!targetAdmissionId && cleanPhone && formType === "inquiry") {
          try {
            const admListRes = await axiosRequest({
              baseURL: import.meta.env.VITE_APP_BASE_URL,
              url: `${API.ADMISSIONS.LIST}?phone_student=${clean10}`,
              method: "GET",
            });
            const listData = admListRes?.data?.data || admListRes?.data || [];
            if (Array.isArray(listData) && listData.length > 0) {
              targetAdmissionId = String(listData[0].id || listData[0].admission_id || "");
            }
          } catch (e) {}
        }

        const effectiveAdmissionId = targetAdmissionId || (leadId ? String(leadId) : null);
        if (effectiveAdmissionId) {
          setSubmittedLeadId(effectiveAdmissionId);
        }

        // Cache inquiry data locally under all keys for instant auto-filling in Admission form
        const snapshot = {
          ...inquiryData,
          id: effectiveAdmissionId,
          lead_id: leadId,
          admission_id: effectiveAdmissionId,
        };
        try {
          localStorage.setItem("latest_inquiry_data", JSON.stringify(snapshot));
          if (effectiveAdmissionId) {
            localStorage.setItem(`inquiry_cache_id_${effectiveAdmissionId}`, JSON.stringify(snapshot));
          }
          if (leadId && String(leadId) !== effectiveAdmissionId) {
            localStorage.setItem(`inquiry_cache_id_${leadId}`, JSON.stringify(snapshot));
          }
          if (cleanPhone) {
            localStorage.setItem(`inquiry_cache_phone_${cleanPhone}`, JSON.stringify(snapshot));
          }
          if (clean10) {
            localStorage.setItem(`inquiry_cache_phone_${clean10}`, JSON.stringify(snapshot));
          }
        } catch (storageErr) {
          console.warn("Could not cache inquiry to localStorage:", storageErr);
        }

        // Immediately enrich backend admission record with extra fields using FormData
        if (effectiveAdmissionId && formType === "inquiry") {
          try {
            const patchFormData = new FormData();
            patchFormData.append("mother_name", inquiryData.mother_name ? inquiryData.mother_name.trim().toUpperCase() : "");
            if (inquiryData.dob) patchFormData.append("dob", inquiryData.dob);
            patchFormData.append("category", inquiryData.category ? String(inquiryData.category).toLowerCase() : "gen");
            patchFormData.append("email_parent", inquiryData.email_parent ? inquiryData.email_parent.trim().toLowerCase() : "");
            patchFormData.append("phone_student_2", inquiryData.phone_student_2 ? inquiryData.phone_student_2.trim() : "");
            patchFormData.append("pincode", inquiryData.pincode ? inquiryData.pincode.trim().toUpperCase() : "");

            await axiosRequest({
              baseURL: import.meta.env.VITE_APP_BASE_URL,
              url: `/api/v1/admissions/${effectiveAdmissionId}/`,
              method: "PATCH",
              data: patchFormData,
            });
          } catch (patchErr) {
            console.warn("Could not immediately patch backend admission with extra fields:", patchErr);
          }
        }

        toast.success("Your form has been submitted successfully!");
      },
      getError: (err: any) => {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to submit. Please try again.";
        toast.error(msg);
      },
    });
  };

  /* ────────────────────────────────────────────────────────────── */
  /*  SUCCESS SCREEN                                               */
  /* ────────────────────────────────────────────────────────────── */
  if (isSubmitted) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{
          background: `linear-gradient(180deg, ${T.surface} 0%, ${T.primaryLight}50 100%)`,
          fontFamily: T.bodyFont,
        }}
      >
        <div
          className="max-w-lg w-full rounded-3xl p-6 sm:p-10 text-center animate-in fade-in zoom-in duration-500"
          style={{ background: T.card, boxShadow: "0 20px 60px rgba(0,33,71,0.12)" }}
        >
          <img src={logo} alt="Insight ERP" className="h-12 sm:h-14 object-contain mx-auto mb-8" />

          <div
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center mx-auto mb-6 sm:mb-8"
            style={{
              background: `linear-gradient(135deg, ${T.success}15 0%, ${T.success}25 100%)`,
            }}
          >
            <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" style={{ color: T.success }} />
          </div>

          <h2
            className="text-2xl sm:text-3xl font-bold mb-3"
            style={{ color: T.navy, fontFamily: T.headingFont }}
          >
            Thank You!
          </h2>
          <p className="text-base sm:text-lg mb-2" style={{ color: T.text }}>
            Your {formType === "contact" ? "contact request" : "inquiry application"} has been
            received.
          </p>
          <p className="text-sm mb-8 max-w-sm mx-auto" style={{ color: T.textMuted }}>
            Our admissions team will review your details and reach out to you within 24 hours. We
            appreciate your interest!
          </p>

          {submittedLeadId && (
            <div
              className="p-4 rounded-2xl mb-6 text-center border"
              style={{
                background: `${T.primary}10`,
                borderColor: `${T.primary}35`,
              }}
            >
              <p className="text-xs uppercase tracking-wider font-bold" style={{ color: T.primaryDark }}>
                Your Admission Reference ID
              </p>
              <p className="text-2xl font-black mt-1" style={{ color: T.navy }}>
                #{submittedLeadId}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Save this ID to auto-load your complete details when completing your admission.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-3 w-full">
            <Button
              className="w-full h-12 text-sm font-semibold text-black transition-all rounded-xl"
              style={{ background: T.primary }}
              onClick={() => {
                setIsSubmitted(false);
                setFormType("contact");
              }}
            >
              <ClipboardList className="w-4 h-4 mr-2 shrink-0" />
              Submit Another Form
            </Button>
          </div>
        </div>
      </div>
    );
  }

  /* ────────────────────────────────────────────────────────────── */
  /*  FORM                                                         */
  /* ────────────────────────────────────────────────────────────── */
  const isInquiry = formType === "inquiry";
  const consentChecked = isInquiry ? inquiryData.consent : contactData.consent;

  const FORM_TABS = [
    { key: "contact" as const, label: "Contact Form", icon: PhoneCall },
    { key: "inquiry" as const, label: "Inquiry Form", icon: ClipboardList },
  ];

  return (
    <div
      className="min-h-screen py-8 sm:py-12 px-3 sm:px-6 lg:px-8"
      style={{
        background: `linear-gradient(180deg, ${T.surface} 0%, ${T.primaryLight}30 100%)`,
        fontFamily: T.bodyFont,
      }}
    >
      <div className="max-w-4xl mx-auto">
        {/* ── Header ── */}
        <div className="text-center mb-8 sm:mb-10">
          <img
            src={logo}
            alt="Insight ERP"
            className="h-16 sm:h-20 object-contain mx-auto mb-5 sm:mb-6"
          />
          {/* <h1
            className="text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: T.navy, fontFamily: T.headingFont }}
          >
            {isInquiry ? "Student Admission Inquiry" : "Get in Touch"}
          </h1> */}
          <p className="mt-2 text-sm sm:text-base max-w-md mx-auto" style={{ color: T.textMuted }}>
            {isInquiry
              ? "Fill in the details below to register your interest in our programmes"
              : "Have a question? Reach out and our team will get back to you shortly"}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5 sm:space-y-6">
          {/* ── Form Type Toggle ── */}
          <div
            className="rounded-2xl p-1.5 sm:p-2 flex gap-1.5 sm:gap-2"
            style={{
              background: T.card,
              border: `1px solid ${T.border}`,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            {FORM_TABS.map(({ key, label, icon: TabIcon }) => {
              const active = formType === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setFormType(key);
                    setFieldErrors({});
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200"
                  style={{
                    background: active ? T.primary : "transparent",
                    color: active ? "#fff" : T.textMuted,
                    boxShadow: active ? "0 2px 8px rgba(247,169,0,0.2)" : "none",
                  }}
                >
                  <TabIcon
                    className="w-4 h-4"
                    style={{ color: active ? T.primary : T.textMuted }}
                  />
                  {label}
                </button>
              );
            })}
          </div>

          {/* ════════════════════════════════════════════════════════ */}
          {/*  CONTACT FORM                                          */}
          {/* ════════════════════════════════════════════════════════ */}
          {!isInquiry && (
            <SectionCard icon={Mail} title="Contact Information">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Full Name <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Input
                    required
                    maxLength={100}
                    value={contactData.first_name}
                    onChange={(e) => handleContactChange("first_name", e.target.value)}
                    className={errorInputClass(Boolean(fieldErrors.first_name), "h-10 sm:h-11 text-sm uppercase")}
                    style={{ textTransform: "uppercase" }}
                    placeholder="e.g. ABC"
                  />
                  <FieldError message={fieldErrors.first_name} />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Student Phone <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={contactData.phone_student}
                    onChange={(e) => handleContactChange("phone_student", e.target.value)}
                    className={errorInputClass(Boolean(fieldErrors.phone_student), "h-10 sm:h-11 text-sm uppercase")}
                    style={{ textTransform: "uppercase" }}
                    placeholder="e.g. 9974545456"
                  />
                  <FieldError message={fieldErrors.phone_student} />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Current Qualification <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Select
                    value={contactData.qualification}
                    onValueChange={(val) => handleContactChange("qualification", val)}
                  >
                    <SelectTrigger className={errorInputClass(Boolean(fieldErrors.qualification), "h-10 sm:h-11 text-sm")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUALIFICATION_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={fieldErrors.qualification} />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Level (Course) <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Select
                    value={contactData.course}
                    onValueChange={(val) => handleContactChange("course", val)}
                  >
                    <SelectTrigger className={errorInputClass(Boolean(fieldErrors.course), "h-10 sm:h-11 text-sm")}>
                      <SelectValue placeholder="Select Level">
                        {getCourseLabel(contactData.course)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {getAllowedCoursesForQualification(contactData.qualification, contactData.course).map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={fieldErrors.course} />
                </div>
              </div>
              <div className="mt-5 pt-5" style={{ borderTop: `1px solid ${T.border}` }}>
                <IncentiveAttributionFields
                  incentiveSource={contactData.incentive_source}
                  school={contactData.school}
                  schoolNameManual={contactData.school_name_manual}
                  teleCaller={contactData.tele_caller}
                  counsellor={contactData.counsellor}
                  salesPerson={contactData.sales_person}
                  frontDesk={contactData.front_desk}
                  onChange={(field, val) => handleContactChange(field, val)}
                  onMetaChange={setIncentiveMeta}
                  errors={{
                    incentive_source: fieldErrors.incentive_source,
                    school: fieldErrors.school,
                    school_name_manual: fieldErrors.school_name_manual,
                  }}
                  accentColor={T.error}
                />
              </div>
            </SectionCard>
          )}

          {/* ════════════════════════════════════════════════════════ */}
          {/*  INQUIRY FORM                                          */}
          {/* ════════════════════════════════════════════════════════ */}
          {isInquiry && (
            <>
              {/* Academic Preferences */}
              <SectionCard icon={GraduationCap} title="Qualification & Level Selection">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Current Qualification <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={inquiryData.qualification}
                      onValueChange={(val) => handleInquiryChange("qualification", val)}
                    >
                      <SelectTrigger className={errorInputClass(Boolean(fieldErrors.qualification), "h-10 sm:h-11 text-sm")}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {QUALIFICATION_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={fieldErrors.qualification} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Level (Course) <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={inquiryData.course}
                      onValueChange={(val) => handleInquiryChange("course", val)}
                    >
                      <SelectTrigger className={errorInputClass(Boolean(fieldErrors.course), "h-10 sm:h-11 text-sm")}>
                        <SelectValue placeholder="Select Level">
                          {getCourseLabel(inquiryData.course)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {getAllowedCoursesForQualification(inquiryData.qualification, inquiryData.course).map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={fieldErrors.course} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Group Module <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={inquiryData.group_module}
                      onValueChange={(val) => handleInquiryChange("group_module", val)}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm">
                        <SelectValue>
                          {inquiryData.group_module === "full"
                            ? "Full Syllabus"
                            : inquiryData.group_module === "both"
                              ? "Both"
                              : inquiryData.group_module === "module_2"
                                ? "Module 2"
                                : "Module 1"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {inquiryData.course === "cseet" ? (
                          <SelectItem value="full">Full Syllabus</SelectItem>
                        ) : (
                          <>
                            <SelectItem value="both">Both</SelectItem>
                            <SelectItem value="module_1">Module 1</SelectItem>
                            <SelectItem value="module_2">Module 2</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Batch Attempt <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={inquiryData.batch_attempt}
                      onValueChange={(val) => handleInquiryChange("batch_attempt", val)}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm">
                        <SelectValue>
                          {inquiryData.batch_attempt === "oct"
                            ? "October"
                            : inquiryData.batch_attempt === "feb"
                              ? "February"
                              : inquiryData.batch_attempt === "dec"
                                ? "December"
                                : "June"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {inquiryData.course === "cseet" ? (
                          <>
                            <SelectItem value="june">June</SelectItem>
                            <SelectItem value="oct">October</SelectItem>
                            <SelectItem value="feb">February</SelectItem>
                          </>
                        ) : (
                          <>
                            <SelectItem value="june">June</SelectItem>
                            <SelectItem value="dec">December</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </SectionCard>

              {/* Personal Information */}
              <SectionCard icon={User} title="Personal Information">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      First Name <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={100}
                      value={inquiryData.first_name}
                      onChange={(e) => handleInquiryChange("first_name", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.first_name), "h-10 sm:h-11 text-sm uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="e.g. TULSI"
                    />
                    <FieldError message={fieldErrors.first_name} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Surname <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={100}
                      value={inquiryData.surname}
                      onChange={(e) => handleInquiryChange("surname", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.surname), "h-10 sm:h-11 text-sm uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="e.g. KERAI"
                    />
                    <FieldError message={fieldErrors.surname} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Father's Name <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={100}
                      value={inquiryData.father_name}
                      onChange={(e) => handleInquiryChange("father_name", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.father_name), "h-10 sm:h-11 text-sm uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="e.g. HARJI"
                    />
                    <FieldError message={fieldErrors.father_name} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Mother's Name <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={100}
                      value={inquiryData.mother_name}
                      onChange={(e) => handleInquiryChange("mother_name", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.mother_name), "h-10 sm:h-11 text-sm uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="e.g. JASHUBEN"
                    />
                    <FieldError message={fieldErrors.mother_name} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Date of Birth <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      type="date"
                      max={new Date().toISOString().split("T")[0]}
                      value={inquiryData.dob}
                      onChange={(e) => handleInquiryChange("dob", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.dob), "h-10 sm:h-11 text-sm uppercase")}
                    />
                    <FieldError message={fieldErrors.dob} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Category <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={inquiryData.category}
                      onValueChange={(val) => handleInquiryChange("category", val)}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gen">General</SelectItem>
                        <SelectItem value="obc">OBC</SelectItem>
                        <SelectItem value="sc_st">SC / ST</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Contact info sub-section */}
                <div className="mt-6 pt-6" style={{ borderTop: `1px solid ${T.border}` }}>
                  <SubSection icon={Phone} title="Contact Details" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Student Phone <span style={{ color: T.error }}>*</span>
                      </Label>
                      <Input
                        required
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={inquiryData.phone_student}
                        onChange={(e) => handleInquiryChange("phone_student", e.target.value)}
                        className={errorInputClass(Boolean(fieldErrors.phone_student), "h-10 sm:h-11 text-sm uppercase")}
                        style={{ textTransform: "uppercase" }}
                        placeholder="e.g. 9974545456"
                      />
                      <FieldError message={fieldErrors.phone_student} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Father's Phone <span style={{ color: T.error }}>*</span>
                      </Label>
                      <Input
                        required
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={inquiryData.phone_father}
                        onChange={(e) => handleInquiryChange("phone_father", e.target.value)}
                        className={errorInputClass(Boolean(fieldErrors.phone_father), "h-10 sm:h-11 text-sm uppercase")}
                        style={{ textTransform: "uppercase" }}
                        placeholder="e.g. 7490021566"
                      />
                      <FieldError message={fieldErrors.phone_father} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Mother's Phone
                      </Label>
                      <Input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={inquiryData.phone_student_2}
                        onChange={(e) => handleInquiryChange("phone_student_2", e.target.value)}
                        className={errorInputClass(Boolean(fieldErrors.phone_student_2), "h-10 sm:h-11 text-sm uppercase")}
                        style={{ textTransform: "uppercase" }}
                        placeholder="e.g. 9825012345"
                      />
                      <FieldError message={fieldErrors.phone_student_2} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Student Email <span style={{ color: T.error }}>*</span>
                      </Label>
                      <Input
                        required
                        type="email"
                        maxLength={150}
                        value={inquiryData.email}
                        onChange={(e) => handleInquiryChange("email", e.target.value)}
                        className={errorInputClass(Boolean(fieldErrors.email), "h-10 sm:h-11 text-sm lowercase")}
                        placeholder="e.g. student@gmail.com"
                      />
                      <FieldError message={fieldErrors.email} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Parent Email <span style={{ color: T.error }}>*</span>
                      </Label>
                      <Input
                        required
                        type="email"
                        maxLength={150}
                        value={inquiryData.email_parent}
                        onChange={(e) => handleInquiryChange("email_parent", e.target.value)}
                        className={errorInputClass(Boolean(fieldErrors.email_parent), "h-10 sm:h-11 text-sm lowercase")}
                        placeholder="e.g. parent@gmail.com"
                      />
                      <FieldError message={fieldErrors.email_parent} />
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* Address */}
              <SectionCard icon={MapPin} title="Address Details">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Street Address <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={250}
                      value={inquiryData.street}
                      onChange={(e) => handleInquiryChange("street", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.street), "h-10 sm:h-11 text-sm uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="e.g. 45, MAIN ROAD"
                    />
                    <FieldError message={fieldErrors.street} />
                  </div>
                  <LocationSelectField
                    label="State"
                    value={inquiryData.state}
                    options={indianStates}
                    loading={statesLoading}
                    isManual={manualState}
                    onManualChange={(manual) => {
                      setManualState(manual);
                      setManualCity(false);
                    }}
                    onChange={(val) => handleInquiryChange("state", val)}
                    error={fieldErrors.state}
                    placeholder="Select State"
                    loadingPlaceholder="Loading states..."
                    manualPlaceholder="e.g. GUJARAT"
                  />
                  <LocationSelectField
                    label="City"
                    value={inquiryData.city}
                    options={indianCities}
                    loading={citiesLoading}
                    disabled={!inquiryData.state}
                    isManual={manualCity}
                    onManualChange={setManualCity}
                    onChange={(val) => handleInquiryChange("city", val)}
                    error={fieldErrors.city}
                    placeholder={!inquiryData.state ? "Select State first" : "Select City"}
                    loadingPlaceholder="Loading cities..."
                    manualPlaceholder="e.g. BHUJ"
                  />
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Pincode <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={inquiryData.pincode}
                      onChange={(e) => handleInquiryChange("pincode", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.pincode), "h-10 sm:h-11 text-sm uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="e.g. 370001"
                    />
                    <FieldError message={fieldErrors.pincode} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Country <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={100}
                      value={inquiryData.country}
                      onChange={(e) => handleInquiryChange("country", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.country), "h-10 sm:h-11 text-sm uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="e.g. INDIA"
                    />
                    <FieldError message={fieldErrors.country} />
                  </div>
                </div>
              </SectionCard>

              {/* Academic Background */}
              <SectionCard icon={Building2} title="Past Academic Background">
                <div className="space-y-6 sm:space-y-8">
                  {/* 10th */}
                  <div>
                    <SubSection icon={School} title="10th Standard Details" />
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-5 rounded-xl"
                      style={{ background: `${T.primaryLight}50`, border: `1px solid ${T.border}` }}
                    >
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Board <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Select
                          value={inquiryData.tenth_board}
                          onValueChange={(val) => handleInquiryChange("tenth_board", val)}
                        >
                          <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gseb">GSEB</SelectItem>
                            <SelectItem value="cbse">CBSE</SelectItem>
                            <SelectItem value="icse">ICSE</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Medium <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Select
                          value={inquiryData.tenth_medium}
                          onValueChange={(val) => handleInquiryChange("tenth_medium", val)}
                        >
                          <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="english">English Medium</SelectItem>
                            <SelectItem value="gujarati">Gujarati Medium</SelectItem>
                            <SelectItem value="hindi">Hindi Medium</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          School Name <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Input
                          required
                          maxLength={150}
                          value={inquiryData.tenth_school}
                          onChange={(e) => handleInquiryChange("tenth_school", e.target.value)}
                          className={errorInputClass(Boolean(fieldErrors.tenth_school), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          style={{ textTransform: "uppercase" }}
                          placeholder="School name"
                        />
                        <FieldError message={fieldErrors.tenth_school} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Coaching Institute <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Input
                          required
                          maxLength={150}
                          value={inquiryData.tenth_coaching}
                          onChange={(e) => handleInquiryChange("tenth_coaching", e.target.value)}
                          className={errorInputClass(Boolean(fieldErrors.tenth_coaching), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          style={{ textTransform: "uppercase" }}
                          placeholder="Coaching name"
                        />
                        <FieldError message={fieldErrors.tenth_coaching} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Percentage (%) <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Input
                          required
                          type="text"
                          inputMode="decimal"
                          maxLength={6}
                          value={inquiryData.tenth_percentage}
                          onChange={(e) => handleInquiryChange("tenth_percentage", e.target.value)}
                          className={errorInputClass(Boolean(fieldErrors.tenth_percentage), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          placeholder="e.g. 86.16"
                        />
                        <FieldError message={fieldErrors.tenth_percentage} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Percentile <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Input
                          required
                          type="text"
                          inputMode="decimal"
                          maxLength={6}
                          value={inquiryData.tenth_percentile}
                          onChange={(e) => handleInquiryChange("tenth_percentile", e.target.value)}
                          className={errorInputClass(Boolean(fieldErrors.tenth_percentile), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          placeholder="e.g. 97.16"
                        />
                        <FieldError message={fieldErrors.tenth_percentile} />
                      </div>
                    </div>
                  </div>

                  {/* 12th */}
                  <div>
                    <SubSection icon={Award} title="12th Standard Details" />
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-5 rounded-xl"
                      style={{ background: `${T.primaryLight}50`, border: `1px solid ${T.border}` }}
                    >
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Board <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Select
                          value={inquiryData.twelfth_board}
                          onValueChange={(val) => handleInquiryChange("twelfth_board", val)}
                        >
                          <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gseb">GSEB</SelectItem>
                            <SelectItem value="cbse">CBSE</SelectItem>
                            <SelectItem value="icse">ICSE</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Medium <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Select
                          value={inquiryData.twelfth_medium}
                          onValueChange={(val) => handleInquiryChange("twelfth_medium", val)}
                        >
                          <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="english">English Medium</SelectItem>
                            <SelectItem value="gujarati">Gujarati Medium</SelectItem>
                            <SelectItem value="hindi">Hindi Medium</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          School Name <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Input
                          required
                          maxLength={150}
                          value={inquiryData.twelfth_school}
                          onChange={(e) => handleInquiryChange("twelfth_school", e.target.value)}
                          className={errorInputClass(Boolean(fieldErrors.twelfth_school), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          style={{ textTransform: "uppercase" }}
                          placeholder="School name"
                        />
                        <FieldError message={fieldErrors.twelfth_school} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Coaching Institute <span style={{ color: T.error }}>*</span>
                        </Label>
                        <Input
                          required
                          maxLength={150}
                          value={inquiryData.twelfth_coaching}
                          onChange={(e) => handleInquiryChange("twelfth_coaching", e.target.value)}
                          className={errorInputClass(Boolean(fieldErrors.twelfth_coaching), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          style={{ textTransform: "uppercase" }}
                          placeholder="Coaching name"
                        />
                        <FieldError message={fieldErrors.twelfth_coaching} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Percentage (%)
                        </Label>
                        <Input
                          type="text"
                          inputMode="decimal"
                          maxLength={6}
                          value={inquiryData.twelfth_percentage}
                          onChange={(e) =>
                            handleInquiryChange("twelfth_percentage", e.target.value)
                          }
                          className={errorInputClass(Boolean(fieldErrors.twelfth_percentage), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          placeholder="e.g. 80.16"
                        />
                        <FieldError message={fieldErrors.twelfth_percentage} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Percentile
                        </Label>
                        <Input
                          type="text"
                          inputMode="decimal"
                          maxLength={6}
                          value={inquiryData.twelfth_percentile}
                          onChange={(e) =>
                            handleInquiryChange("twelfth_percentile", e.target.value)
                          }
                          className={errorInputClass(Boolean(fieldErrors.twelfth_percentile), "h-10 sm:h-11 text-sm bg-white uppercase")}
                          placeholder="e.g. 95.42"
                        />
                        <FieldError message={fieldErrors.twelfth_percentile} />
                      </div>
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* Other Details */}
              <SectionCard icon={Megaphone} title="Other Details">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Inquiry Date <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      type="date"
                      value={inquiryData.inquiry_date}
                      onChange={(e) => handleInquiryChange("inquiry_date", e.target.value)}
                      className={errorInputClass(Boolean(fieldErrors.inquiry_date), "h-10 sm:h-11 text-sm uppercase")}
                    />
                    <FieldError message={fieldErrors.inquiry_date} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Branch <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={inquiryData.branch}
                      onValueChange={(val) => handleInquiryChange("branch", val)}
                      disabled={branchesLoading}
                    >
                      <SelectTrigger className={errorInputClass(Boolean(fieldErrors.branch), "h-10 sm:h-11 text-sm bg-white")}>
                        <SelectValue placeholder={branchesLoading ? "Loading branches..." : "Select Branch"} />
                      </SelectTrigger>
                      <SelectContent>
                        {branches.map((b) => (
                          <SelectItem key={b.value} value={String(b.value)}>
                            {b.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={fieldErrors.branch} />
                  </div>
                </div>
                <div className="mt-5 pt-5" style={{ borderTop: `1px solid ${T.border}` }}>
                  <IncentiveAttributionFields
                    branchId={inquiryData.branch || undefined}
                    incentiveSource={inquiryData.incentive_source}
                    school={inquiryData.school}
                    schoolNameManual={inquiryData.school_name_manual}
                    teleCaller={inquiryData.tele_caller}
                    counsellor={inquiryData.counsellor}
                    salesPerson={inquiryData.sales_person}
                    frontDesk={inquiryData.front_desk}
                    onChange={(field, val) => handleInquiryChange(field, val)}
                    onMetaChange={setIncentiveMeta}
                    errors={{
                      incentive_source: fieldErrors.incentive_source,
                      school: fieldErrors.school,
                      school_name_manual: fieldErrors.school_name_manual,
                    }}
                    accentColor={T.error}
                  />
                </div>
              </SectionCard>
            </>
          )}

          {/* ── Consent & Submit ── */}
          <div
            className="rounded-2xl p-4 sm:p-6"
            style={{
              background: T.card,
              border: `1px solid ${T.border}`,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div
              className="flex items-start sm:items-center gap-3 mb-6 sm:mb-8 p-3 sm:p-4 rounded-xl"
              style={{ background: T.primaryLight, border: `1px solid ${T.primary}30` }}
            >
              <Checkbox
                id="consent"
                checked={consentChecked}
                onCheckedChange={(checked) =>
                  isInquiry
                    ? handleInquiryChange("consent", checked as boolean)
                    : handleContactChange("consent", checked as boolean)
                }
                className="w-5 h-5 mt-0.5 sm:mt-0 flex-shrink-0"
              />
              <label
                htmlFor="consent"
                className="text-xs sm:text-sm font-medium leading-snug cursor-pointer"
                style={{ color: T.text }}
              >
                I agree to be contacted by the institute and receive updates regarding admission and
                related programmes.
              </label>
            </div>

            <Button
              type="submit"
              className="w-full h-12 sm:h-14 text-sm sm:text-base font-semibold text-black transition-all duration-200"
              style={{
                background: consentChecked && !loading ? T.primary : T.textMuted,
                boxShadow: consentChecked && !loading ? "0 4px 14px rgba(247,169,0,0.25)" : "none",
              }}
              disabled={loading || !consentChecked}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5 mr-2" />
                  {isInquiry ? "Submit Inquiry Application" : "Submit Contact Request"}
                </>
              )}
            </Button>
          </div>
        </form>

        {/* ── Footer ── */}
        <p className="text-center mt-6 sm:mt-8 text-xs" style={{ color: T.textMuted }}>
          Your data is secure and will only be used for admission-related communication.
        </p>
      </div>
    </div>
  );
}
