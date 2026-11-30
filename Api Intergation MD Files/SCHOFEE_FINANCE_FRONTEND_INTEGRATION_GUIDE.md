# SchoFee Education Loan Integration — Frontend Implementation Guide

> **Module Name:** `schofee_finance` (SchoFee B2B Education Loan Integration v3.0)  
> **Base URL:** `/api/v1/finance/`  
> **Target Frontend Components:** `StudentAdmissionForm.tsx`, `EditAdmissionDialog.tsx`, `StudentPayRemainingFeeDialog.tsx`  
> **Target Redux / Store:** `admissionSlice.ts`, `financeSlice.ts` / `financeService.ts`  
> **Document Version:** `1.0.0` (Production Ready)  

---

## 1. Executive Summary & Workflow Overview

When a student, parent, or admissions counsellor selects **"Installment / Finance"** (`payment_type = "finance"`) on the Insight Institute Admission Form, the application initiates an automated, paperless education financing process powered by **SchoFee B2B**.

Instead of treating "Finance" as a passive placeholder requiring manual offline follow-ups, this integration allows the student or parent to:
1. **Configure Loan Terms**: Choose flexible EMI tenures (e.g. 6, 9, 12, 18, 24 months), view estimated monthly EMIs, and optionally enter an upfront down payment.
2. **Provide Borrower / KYC Information**: Specify whether the applicant is the Student or a Parent/Guardian, with optional Co-Applicant details.
3. **Upload KYC Proofs**: Upload required Aadhaar and PAN documents for all borrowers (supports PDF, JPG, PNG up to 20 MiB).
4. **Complete OTP Verification**: Receive an instant SMS OTP on the applicant's registered mobile number and verify it directly inside a modal.
5. **Instant Enrollment**: Once verified, the backend automatically transitions the admission to **`enrolled`**, creates the official Student account, generates login credentials, and records the fee schedule.

---

## 2. End-to-End Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Student / Parent
    participant UI as Admission Form (React)
    participant API as Insight Backend (/api/v1/)
    participant SchoFee as SchoFee B2B Engine

    Note over User, UI: Step 2: Course & Payment Selection
    User->>UI: Selects payment_type = "finance"
    UI->>API: GET /api/v1/finance/courses/
    API-->>UI: Returns active course mappings & max EMI tenures
    UI->>User: Displays EMI Calculator (Tenure, Down payment, Monthly EMI)

    Note over User, UI: Step 3: Documents & KYC
    User->>UI: Inputs PAN, Aadhaar & uploads KYC documents
    
    Note over User, UI: Step 4: Submission & Loan Creation
    User->>UI: Clicks "Submit Admission & Apply for Finance"
    UI->>API: POST /api/v1/onboarding/admissions/ (Creates admission)
    API-->>UI: Returns admission_code (e.g. IIPS-000105)
    
    UI->>API: POST /api/v1/finance/applications/ (multipart/form-data)
    activate API
    API->>SchoFee: 1. POST /v1/students/documents (Upload KYC blobs)
    API->>SchoFee: 2. POST /v1/students (Create Student & Participants)
    API->>SchoFee: 3. POST /v1/loan-applications (Create Loan Application)
    API->>SchoFee: 4. GET /v1/loan-applications/{id}/required-actions
    SchoFee-->>API: Returns required actions (OTP_PENDING) & participant IDs
    API-->>UI: 201 Created (FinanceApplication details + participants)
    deactivate API

    Note over User, UI: Step 5: OTP Verification Modal
    UI->>UI: Opens OTP Verification Modal
    UI->>API: POST /api/v1/finance/applications/{id}/participants/{partId}/otp/send/
    API->>SchoFee: POST /v1/loan-applications/{id}/participants/{partId}/otp-requests
    SchoFee-->>User: Sends 6-digit SMS OTP to Mobile
    
    User->>UI: Enters OTP
    UI->>API: POST /api/v1/finance/applications/{id}/participants/{partId}/otp/verify/
    API->>SchoFee: POST /v1/loan-applications/{id}/participants/{partId}/otp-verifications
    SchoFee-->>API: Verification Success (items: [])
    API->>API: Auto-enroll student: admission.status="enrolled", create User profile
    API-->>UI: 200 OK (is_complete: true, application_status: "VERIFIED")

    Note over User, UI: Step 6: Confirmation
    UI->>User: Shows "Enrollment Confirmed & Loan Approved" Celebration Screen
```

---

## 3. Backend API Reference

All finance endpoints are prefixed with `/api/v1/finance/`.

### 3.1. Fetch Mapped Courses & EMI Rules
Populates the finance course catalog, fee structures, and maximum allowable EMI tenures.

- **Method:** `GET`
- **Endpoint:** `/api/v1/finance/courses/`
- **Authentication:** Public (`AllowAny`) or Bearer token

#### Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "schofee_course_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "schofee_course_name": "CS Executive Both Groups",
      "schofee_course_code": "CS-EXEC-BOTH",
      "schofee_course_fees": "65000.00",
      "max_emi_months": 24,
      "local_course_slug": "cs_executive",
      "is_active": true
    },
    {
      "id": 2,
      "schofee_course_id": "8a0cda3c-2a6c-3abc-8acc-1a0c6a2cba5c",
      "schofee_course_name": "CSEET Comprehensive",
      "schofee_course_code": "CSEET-COMP",
      "schofee_course_fees": "25000.00",
      "max_emi_months": 12,
      "local_course_slug": "cseet",
      "is_active": true
    }
  ]
}
```

---

### 3.2. Create / Submit Finance Application
Submits student data, applicant details, loan terms, and KYC files to the SchoFee pipeline.

- **Method:** `POST`
- **Endpoint:** `/api/v1/finance/applications/`
- **Content-Type:** `multipart/form-data` (or `application/json` if documents are already in the admission record)
- **Authentication:** Public (`AllowAny`) or Bearer token

#### Request Fields Breakdown

| Field Group | Field Name | Type | Required | Description / Rules |
| :--- | :--- | :--- | :--- | :--- |
| **Admission** | `admission_id` | Integer / String | **Yes** | Internal numeric ID (e.g. `123`) or admission code (e.g. `"IIPS-000105"`). |
| | `force_recreate` | Boolean | No | Pass `true` to reset any failed or previously initiated draft application. |
| **Loan Terms** | `loan_terms[course_id]` | String (UUID) | No | SchoFee course UUID from `/courses/`. Defaults to mapped admission course. |
| | `loan_terms[number_of_emis]` | Integer | No | Desired tenure in months (e.g. `6`, `9`, `12`, `18`, `24`). Default: `12`. |
| | `loan_terms[number_of_advance_emi]` | Integer | No | Advance EMIs paid upfront. Default: `0`. |
| | `loan_terms[downpayment_amount]` | Decimal | No | Down payment paid by student. Default: `0.00`. |
| | `loan_terms[discount_amount]` | Decimal | No | Lump-sum discount amount. Cannot combine with percentage. |
| | `loan_terms[discount_percentage]` | Decimal | No | Discount % (`0-100`). Cannot combine with amount. |
| **Student Info** | `student_info[fullName]` | String | Auto | Student full name (auto-filled from admission if omitted). |
| | `student_info[email]` | String | Auto | Student email. |
| | `student_info[mobileNumber]` | String | Auto | 10-digit mobile number. |
| | `student_info[pan]` | String | **Yes** | Valid 10-char PAN (`^[A-Z]{5}[0-9]{4}[A-Z]{1}$`). |
| | `student_info[aadhaar]` | String | **Yes** | 12-digit Aadhaar number (must pass Verhoeff checksum). |
| | `student_info[dateOfBirth]` | String | Auto | Format: `YYYY-MM-DD` or `DD/MM/YYYY`. |
| | `student_info[gender]` | String | Auto | Choice: `"M"`, `"F"`, or `"O"`. |
| | `student_info[address]` | String | Auto | Street address. |
| | `student_info[city]` | String | Auto | City (max 63 UTF-8 bytes). |
| | `student_info[state]` | String | Auto | State (max 63 UTF-8 bytes). |
| | `student_info[zipCode]` | String | Auto | 6-digit PIN code. |
| **Applicant** | `applicant_info[...]` | Object | **Yes** | Primary loan borrower details. Same schema as `student_info`. If student is borrower, pass student data. |
| **Co-Applicant** | `co_applicant_info[...]` | Object | Optional | Co-borrower (e.g. Parent/Guardian) if required. |
| **File Uploads** | `file_student_aadhaar` | File | **Yes** | Student Aadhaar (`.pdf`, `.jpg`, `.png`, max 20 MiB). *Alias:* `student_aadhaar_file`. |
| | `file_applicant_pan` | File | **Yes** | Applicant PAN (`.pdf`, `.jpg`, `.png`, max 20 MiB). *Alias:* `applicant_pan_file`. |
| | `file_applicant_aadhaar` | File | **Yes** | Applicant Aadhaar (`.pdf`, `.jpg`, `.png`, max 20 MiB). *Alias:* `applicant_aadhaar_file`. |
| | `file_student_photo` | File | Optional | Student photo (`.jpg`, `.png`). *Alias:* `student_photo_file`. |
| | `file_co_applicant_pan` | File | Optional | Co-applicant PAN file (required if co-applicant provided). |
| | `file_co_applicant_aadhaar`| File | Optional | Co-applicant Aadhaar file (required if co-applicant provided).|

> [!TIP]
> **Smart Backend Fallback:** If the user already uploaded `doc_id_card`, `doc_pan_card`, or `doc_photo` in Step 3 of the Admission Form, the backend automatically attaches them to SchoFee if new files are not passed in this request.

#### Response (`201 Created`)
```json
{
  "success": true,
  "message": "Finance application created/updated successfully.",
  "data": {
    "id": 14,
    "admission_id": 105,
    "admission_code": "IIPS-000105",
    "admission_name": "Aarav Patel",
    "external_student_ref": "INSIGHT-STU-105",
    "external_application_ref": "INSIGHT-LOAN-105",
    "status": "OTP_PENDING",
    "schofee_loan_app_id": "app_9f81a7b0-c6d5-4e3f-912a-4bc89f0a213e",
    "number_of_emis": 12,
    "number_of_advance_emi": 0,
    "downpayment_amount": "0.00",
    "estimated_emi_amount": "5416.67",
    "last_error_code": null,
    "last_error_message": null,
    "participants": [
      {
        "id": 22,
        "schofee_participant_id": "part_3a91c7f1-82ab-41c9-bc78-0199d3e8749a",
        "role": "APPLICANT",
        "participant_user_type": "PRIMARY",
        "full_name": "Aarav Patel",
        "mobile_number": "9825012345",
        "is_verified": false,
        "verified_at": null
      }
    ],
    "created_at": "2026-11-25T10:45:00Z",
    "updated_at": "2026-11-25T10:45:15Z"
  }
}
```

---

### 3.3. Fetch Application Detail & Live Status
Polls or fetches the current status of the loan application and participant verification flags.

- **Method:** `GET`
- **Endpoint:** `/api/v1/finance/applications/<id>/`
- **Parameters:** `id` (FinanceApplication ID)
- **Response:** Same structure as `data` in section 3.2.

---

### 3.4. Trigger Participant OTP
Sends an SMS OTP from SchoFee to the applicant or co-applicant's mobile number.

- **Method:** `POST`
- **Endpoint:** `/api/v1/finance/applications/<id>/participants/<participant_id>/otp/send/`
- **URL Parameters:**
  - `id`: FinanceApplication ID (e.g. `14`)
  - `participant_id`: SchoFee Participant ID (e.g. `"part_3a91c7f1-82ab-41c9-bc78-0199d3e8749a"`)

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "OTP sent successfully to participant.",
  "data": {
    "verification_id": "verif_7c2b09a1",
    "status": "SENT"
  }
}
```

---

### 3.5. Verify Participant OTP
Submits the OTP received by the participant. When all participants are verified, triggers student enrollment automatically.

- **Method:** `POST`
- **Endpoint:** `/api/v1/finance/applications/<id>/participants/<participant_id>/otp/verify/`
- **Content-Type:** `application/json`

#### Request Body
```json
{
  "otp": "459128",
  "verification_id": "verif_7c2b09a1"
}
```

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "OTP verified successfully.",
  "data": {
    "verified": true,
    "application_status": "VERIFIED",
    "required_actions_remaining": 0,
    "is_complete": true
  }
}
```

> [!IMPORTANT]
> When `is_complete` is `true`:
> - Backend triggers `enroll_student_from_finance()`.
> - `Admission.status` moves to `"enrolled"`.
> - Student account and login credentials are generated and emailed.
> - The frontend should immediately show the enrollment celebration modal/card.

---

## 4. Frontend Component Integration Blueprint

### 4.1. Modification in `StudentAdmissionForm.tsx`

The admission form has 4 steps:
- **Step 1:** Personal & Contact Details
- **Step 2:** Academic & Course Details (Course, Attempt, ICSI Fees, **Payment Type**)
- **Step 3:** Document Uploads
- **Step 4:** Review & Submit / Payment Confirmation

#### Step 2 Changes: Payment Type Selection
When `formData.payment_type === "finance"`, render the **Finance Plan Selector Card**:

```tsx
{formData.payment_type === "finance" && (
  <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
    <FinanceLoanConfigCard
      totalCourseFees={calculatedTotalFees}
      selectedTenure={financeTenure}
      onTenureChange={setFinanceTenure}
      downPayment={financeDownPayment}
      onDownPaymentChange={setFinanceDownPayment}
      borrowerType={borrowerType}
      onBorrowerTypeChange={setBorrowerType}
      hasCoApplicant={hasCoApplicant}
      onHasCoApplicantChange={setHasCoApplicant}
    />
  </div>
)}
```

#### Step 3 Changes: Dynamic KYC Fields
When `formData.payment_type === "finance"`, display additional KYC fields required by SchoFee:
1. **Student Aadhaar Number** (12 digits) & **Aadhaar File**.
2. **Applicant PAN Number** (10 chars) & **PAN File**.
3. **Applicant Aadhaar Number** & **Aadhaar File** (if borrower is Parent/Guardian).
4. If `hasCoApplicant === true`:
   - Co-Applicant Name, Mobile, Email, PAN & Aadhaar file inputs.

#### Step 4 Changes: Submission & OTP Flow
When user clicks **"Submit Admission"**:
1. Save the admission via `POST /api/v1/onboarding/admissions/` with `payment_type: "finance"`.
2. Extract the returned `admission.id` or `admission.admission_code`.
3. Construct `FormData` and call `financeService.createApplication(payload)`.
4. On success (`status === "OTP_PENDING"`), launch the `<FinanceOTPModal />`.
5. Inside the modal, trigger `sendOTP` for the primary participant.
6. Once verified, transition to the success confirmation screen!

---

## 5. TypeScript Interfaces & Types

Create or update `@/types/finance.ts`:

```typescript
export interface SchoFeeCourse {
  id: number;
  schofee_course_id: string;
  schofee_course_name: string;
  schofee_course_code: string;
  schofee_course_fees: string;
  max_emi_months: number;
  local_course_slug: string;
  is_active: boolean;
}

export interface FinanceParticipant {
  id: number;
  schofee_participant_id: string;
  role: "APPLICANT" | "CO_APPLICANT";
  participant_user_type: string;
  full_name: string;
  mobile_number: string;
  is_verified: boolean;
  verified_at: string | null;
}

export interface FinanceApplication {
  id: number;
  admission_id: number;
  admission_code: string;
  admission_name: string;
  external_student_ref: string;
  external_application_ref: string;
  status: "INITIATED" | "DOCUMENTS_UPLOADED" | "STUDENT_CREATED" | "LOAN_CREATED" | "OTP_PENDING" | "VERIFIED" | "FAILED";
  schofee_loan_app_id: string;
  number_of_emis: number;
  number_of_advance_emi: number;
  downpayment_amount: string;
  estimated_emi_amount: string;
  last_error_code: string | null;
  last_error_message: string | null;
  participants: FinanceParticipant[];
  created_at: string;
  updated_at: string;
}

export interface FinanceLoanTermsPayload {
  course_id?: string;
  number_of_emis: number;
  number_of_advance_emi: number;
  downpayment_amount: number;
  discount_amount?: number | null;
  discount_percentage?: number | null;
}

export interface ParticipantInfoPayload {
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  mobileNumber: string;
  pan: string;
  aadhaar: string;
  dateOfBirth: string; // YYYY-MM-DD
  gender: "M" | "F" | "O";
  address: string;
  city: string;
  state: string;
  zipCode: string;
}
```

---

## 6. Frontend Service Layer (`financeService.ts`)

Create `src/service/financeService.ts`:

```typescript
import axios from "axios";
import { FinanceApplication, SchoFeeCourse } from "@/types/finance";

const BASE_URL = "/api/v1/finance";

export const financeService = {
  /**
   * Fetch active course mappings and maximum EMI tenures.
   */
  async getCourses(): Promise<SchoFeeCourse[]> {
    const response = await axios.get<{ success: boolean; data: SchoFeeCourse[] }>(`${BASE_URL}/courses/`);
    return response.data.data;
  },

  /**
   * Create or resume a SchoFee finance application with multipart KYC files.
   */
  async createApplication(formData: FormData): Promise<FinanceApplication> {
    const response = await axios.post<{ success: boolean; data: FinanceApplication }>(
      `${BASE_URL}/applications/`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return response.data.data;
  },

  /**
   * Fetch live application detail and participant statuses.
   */
  async getApplication(id: number | string): Promise<FinanceApplication> {
    const response = await axios.get<{ success: boolean; data: FinanceApplication }>(
      `${BASE_URL}/applications/${id}/`
    );
    return response.data.data;
  },

  /**
   * Send SMS OTP to an applicant or co-applicant.
   */
  async sendParticipantOTP(appId: number | string, participantId: string): Promise<{ verification_id: string; status: string }> {
    const response = await axios.post<{ success: boolean; data: { verification_id: string; status: string } }>(
      `${BASE_URL}/applications/${appId}/participants/${participantId}/otp/send/`
    );
    return response.data.data;
  },

  /**
   * Verify participant OTP.
   */
  async verifyParticipantOTP(
    appId: number | string,
    participantId: string,
    otp: string,
    verificationId?: string
  ): Promise<{ verified: boolean; application_status: string; is_complete: boolean }> {
    const response = await axios.post<{
      success: boolean;
      data: { verified: boolean; application_status: string; is_complete: boolean };
    }>(`${BASE_URL}/applications/${appId}/participants/${participantId}/otp/verify/`, {
      otp,
      verification_id: verificationId,
    });
    return response.data.data;
  },
};
```

---

## 7. Reusable UI Components

### 7.1. EMI Calculator Card (`FinanceLoanConfigCard.tsx`)

```tsx
import React, { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Landmark, Calculator, ShieldCheck, Zap } from "lucide-react";

interface Props {
  totalCourseFees: number;
  selectedTenure: number;
  onTenureChange: (tenure: number) => void;
  downPayment: number;
  onDownPaymentChange: (amount: number) => void;
  borrowerType: "student" | "parent";
  onBorrowerTypeChange: (type: "student" | "parent") => void;
  hasCoApplicant: boolean;
  onHasCoApplicantChange: (hasCo: boolean) => void;
}

export const FinanceLoanConfigCard: React.FC<Props> = ({
  totalCourseFees,
  selectedTenure,
  onTenureChange,
  downPayment,
  onDownPaymentChange,
  borrowerType,
  onBorrowerTypeChange,
  hasCoApplicant,
  onHasCoApplicantChange,
}) => {
  const loanPrincipal = Math.max(0, totalCourseFees - downPayment);
  const estimatedEMI = useMemo(() => {
    if (selectedTenure <= 0) return 0;
    return Math.round(loanPrincipal / selectedTenure);
  }, [loanPrincipal, selectedTenure]);

  return (
    <div className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-900 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/40 dark:from-slate-900 dark:to-indigo-950/20 p-5 shadow-sm space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100 dark:border-indigo-900/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-foreground">SchoFee 0% Interest Education Loan</h3>
              <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] tracking-wide uppercase">
                Instant Approval
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Study now, pay in hassle-free monthly installments. Zero hidden charges.
            </p>
          </div>
        </div>
      </div>

      {/* EMI Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-100 dark:border-indigo-900 shadow-xs">
          <span className="text-[11px] font-medium text-muted-foreground block">Total Course Fee</span>
          <span className="text-lg font-black text-foreground">₹{totalCourseFees.toLocaleString("en-IN")}</span>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-100 dark:border-indigo-900 shadow-xs">
          <span className="text-[11px] font-medium text-muted-foreground block">Loan Principal</span>
          <span className="text-lg font-black text-indigo-700 dark:text-indigo-400">
            ₹{loanPrincipal.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-600 text-white shadow-md">
          <span className="text-[11px] font-medium text-indigo-100 block flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-300" />
            Estimated Monthly EMI
          </span>
          <span className="text-2xl font-black tracking-tight">₹{estimatedEMI.toLocaleString("en-IN")}</span>
          <span className="text-[10px] text-indigo-200 block">/ month for {selectedTenure} months</span>
        </div>
      </div>

      {/* Form Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        {/* Tenure Selection */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Select Loan Tenure (Months) *</Label>
          <Select value={String(selectedTenure)} onValueChange={(val) => onTenureChange(Number(val))}>
            <SelectTrigger className="h-10 text-sm bg-white dark:bg-slate-950">
              <SelectValue placeholder="Choose tenure" />
            </SelectTrigger>
            <SelectContent>
              {[6, 9, 12, 18, 24].map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {m} Months ({Math.round(loanPrincipal / m).toLocaleString("en-IN")}/mo)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Down Payment Input */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Optional Down Payment (₹)</Label>
          <Input
            type="number"
            min={0}
            max={totalCourseFees - 1000}
            value={downPayment || ""}
            onChange={(e) => onDownPaymentChange(Number(e.target.value) || 0)}
            placeholder="0"
            className="h-10 text-sm bg-white dark:bg-slate-950 font-mono"
          />
        </div>
      </div>

      {/* Primary Borrower Toggle */}
      <div className="space-y-2 pt-2 border-t border-indigo-100/80 dark:border-indigo-900/40">
        <Label className="text-xs font-semibold text-foreground">Who is the Primary Borrower / Applicant?</Label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onBorrowerTypeChange("student")}
            className={`p-3 rounded-xl border text-left transition-all ${
              borrowerType === "student"
                ? "border-indigo-600 bg-indigo-50/80 text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-200 font-semibold shadow-xs"
                : "border-border bg-white dark:bg-slate-950 text-muted-foreground hover:border-slate-300"
            }`}
          >
            <div className="text-xs font-bold">Student</div>
            <div className="text-[11px] opacity-80 mt-0.5">Loan issued in student's name</div>
          </button>

          <button
            type="button"
            onClick={() => onBorrowerTypeChange("parent")}
            className={`p-3 rounded-xl border text-left transition-all ${
              borrowerType === "parent"
                ? "border-indigo-600 bg-indigo-50/80 text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-200 font-semibold shadow-xs"
                : "border-border bg-white dark:bg-slate-950 text-muted-foreground hover:border-slate-300"
            }`}
          >
            <div className="text-xs font-bold">Parent / Guardian</div>
            <div className="text-[11px] opacity-80 mt-0.5">Loan issued in parent's name</div>
          </button>
        </div>
      </div>

      {/* Co-Applicant Option */}
      <div className="flex items-center space-x-2 pt-1">
        <Checkbox
          id="co_applicant_toggle"
          checked={hasCoApplicant}
          onCheckedChange={(checked) => onHasCoApplicantChange(Boolean(checked))}
        />
        <label
          htmlFor="co_applicant_toggle"
          className="text-xs font-medium text-foreground cursor-pointer select-none"
        >
          Add a Co-Borrower / Co-Applicant (Recommended if primary applicant is a student without credit score)
        </label>
      </div>
    </div>
  );
};
```

---

### 7.2. Participant OTP Verification Modal (`FinanceOTPModal.tsx`)

```tsx
import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { financeService } from "@/service/financeService";
import { FinanceApplication, FinanceParticipant } from "@/types/finance";
import { ShieldCheck, Smartphone, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  application: FinanceApplication;
  onVerificationComplete: () => void;
}

export const FinanceOTPModal: React.FC<Props> = ({
  isOpen,
  onClose,
  application,
  onVerificationComplete,
}) => {
  const [participants, setParticipants] = useState<FinanceParticipant[]>(application.participants || []);
  const [activeParticipantIndex, setActiveParticipantIndex] = useState(0);
  const [otp, setOtp] = useState("");
  const [verificationId, setVerificationId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(60);

  const currentParticipant = participants[activeParticipantIndex];

  // Auto-send OTP when opening or switching participants
  useEffect(() => {
    if (isOpen && currentParticipant && !currentParticipant.is_verified) {
      handleSendOTP();
    }
  }, [isOpen, activeParticipantIndex]);

  // Countdown timer
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((t) => t - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handleSendOTP = async () => {
    if (!currentParticipant) return;
    setIsSendingOtp(true);
    setError(null);
    try {
      const res = await financeService.sendParticipantOTP(
        application.id,
        currentParticipant.schofee_participant_id
      );
      setVerificationId(res.verification_id);
      setResendTimer(60);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to dispatch OTP. Please check mobile number.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!currentParticipant || otp.trim().length < 4) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await financeService.verifyParticipantOTP(
        application.id,
        currentParticipant.schofee_participant_id,
        otp.trim(),
        verificationId
      );

      // Update local state
      const updated = [...participants];
      updated[activeParticipantIndex].is_verified = true;
      setParticipants(updated);
      setOtp("");

      if (res.is_complete || updated.every((p) => p.is_verified)) {
        onVerificationComplete();
      } else {
        // Move to next pending participant (e.g. Co-Applicant)
        const nextIdx = updated.findIndex((p) => !p.is_verified);
        if (nextIdx !== -1) {
          setActiveParticipantIndex(nextIdx);
        }
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid OTP code. Please enter the correct code.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentParticipant) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-6 rounded-2xl">
        <DialogHeader className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mx-auto flex items-center justify-center">
            <Smartphone className="w-6 h-6" />
          </div>
          <DialogTitle className="text-lg font-bold text-foreground">
            SchoFee OTP Verification
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Enter the 6-digit verification code sent to the borrower's registered mobile number to confirm loan approval.
          </DialogDescription>
        </DialogHeader>

        {/* Participant Indicator Card */}
        <div className="p-3.5 rounded-xl bg-muted/50 border border-border/60 flex items-center justify-between text-xs my-2">
          <div>
            <span className="font-bold text-foreground block">{currentParticipant.full_name}</span>
            <span className="text-muted-foreground text-[11px]">
              +91 {currentParticipant.mobile_number} ({currentParticipant.role})
            </span>
          </div>
          <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">
            Step {activeParticipantIndex + 1} of {participants.length}
          </Badge>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* OTP Input Field */}
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block text-center">Enter 6-Digit OTP</label>
            <Input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              className="text-center font-mono text-2xl tracking-widest h-12 font-bold"
              autoFocus
            />
          </div>

          <Button
            onClick={handleVerifyOTP}
            disabled={isLoading || otp.length < 4}
            className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
            Verify & Confirm Loan
          </Button>

          <div className="text-center">
            {resendTimer > 0 ? (
              <span className="text-xs text-muted-foreground">
                Resend OTP in <strong className="text-foreground">{resendTimer}s</strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleSendOTP}
                disabled={isSendingOtp}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
              >
                {isSendingOtp ? "Sending..." : "Didn't receive code? Resend OTP"}
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
```

---

## 8. Validation Rules & Data Formatting Standards

Ensure frontend inputs strictly adhere to these validations before dispatching payloads:

| Field | Validation Rule | Error Message to Display |
| :--- | :--- | :--- |
| **PAN Card** | Regular Expression: `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` | *"Invalid PAN format. Must be 10 characters (e.g. ABCPD1234E)."* |
| **Aadhaar** | Exactly 12 numeric digits (`^\d{12}$`). Verhoeff checksum algorithm applied by backend. | *"Aadhaar must be exactly 12 digits."* |
| **Mobile Number** | Exactly 10 digits (`^[6-9]\d{9}$`). | *"Please enter a valid 10-digit Indian mobile number."* |
| **Date of Birth** | Format: `YYYY-MM-DD` or `DD/MM/YYYY`. Must be at least 16 years old. | *"Invalid date of birth."* |
| **File Formats** | Photo: `.jpg`, `.jpeg`, `.png`. Documents: `.jpg`, `.jpeg`, `.png`, `.pdf`. | *"Only PDF, JPG, and PNG files are supported."* |
| **File Size** | Max 20 MiB (`20 * 1024 * 1024` bytes) per file. | *"File size exceeds 20 MiB limit."* |
| **Discount** | Mutual Exclusivity: Provide `discount_amount` **OR** `discount_percentage`, never both. | *"Provide either discount amount or percentage, not both."* |

---

## 9. Handling Errors & Edge Cases

The backend maps all typed SchoFee exceptions into standard JSON error responses:

```json
{
  "success": false,
  "message": "Missing required KYC documents: applicant_pan_file (Applicant PAN).",
  "error_code": "MISSING_DOCUMENTS",
  "required_files": ["student_aadhaar_file", "applicant_pan_file", "applicant_aadhaar_file"]
}
```

### Common Error Codes & Recommended Frontend Actions:

| `error_code` | Cause | Recommended UI Action |
| :--- | :--- | :--- |
| `MISSING_DOCUMENTS` | Required KYC file was omitted. | Highlight the missing file input in red and prompt the user to upload. |
| `VALIDATION_ERROR` | Malformed PAN, Aadhaar, or invalid DOB format. | Display specific field errors next to the relevant form inputs. |
| `DOWNPAYMENT_REQUIRED`| Lender mandates a minimum upfront down payment. | Prompt user to increase the `downpayment_amount` input. |
| `RATE_LIMIT_EXCEEDED` | Too many requests to SchoFee API. | Display `Retry-After` banner and prevent re-submission for 30s. |
| `DUPLICATE_RESOURCE` | Stale application already registered. | Prompt user: *"Application already exists"*, or pass `force_recreate=true` to reset. |

---

## 10. Summary Checklist for Frontend Dev

- [ ] Add `payment_type === "finance"` conditional block in `StudentAdmissionForm.tsx`.
- [ ] Connect `financeService.getCourses()` to populate maximum EMI tenures.
- [ ] Render `FinanceLoanConfigCard` in Step 2 with real-time EMI calculation.
- [ ] In Step 3, show KYC upload inputs for Student Aadhaar, Applicant PAN & Aadhaar.
- [ ] Submit `POST /api/v1/onboarding/admissions/` and then `POST /api/v1/finance/applications/`.
- [ ] Launch `FinanceOTPModal` on `status === "OTP_PENDING"`.
- [ ] On completion (`is_complete === true`), show enrollment celebration and student ID!
