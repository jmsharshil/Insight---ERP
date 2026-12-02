# SchoFee B2B Finance — 3 New Post-OTP Credit Report APIs (v3.1)

> **Document Purpose:** Explains the **3 new Credit Report APIs** introduced in **SchoFee B2B v3.1** that must be executed **immediately after** the Loan Participant OTP Verification step (`{{base_url}}/v1/loan-applications/{{loanApplicationId}}/participants/{{participantId}}/otp-verifications`).  
> **Previous Workflow:** Loan OTP Verification ➔ Instant Student Enrollment  
> **Updated Workflow (v3.1):** Loan OTP Verification ➔ **Credit Report Request ➔ Credit Bureau OTP (Resend / Verify)** ➔ Student Enrollment  

---

## 1. Workflow Transition & Architecture

In the earlier version of the integration, student enrollment was triggered immediately after verifying the participant's loan OTP. In **SchoFee v3.1**, 3 new APIs are introduced between the loan OTP verification and final enrollment to retrieve credit bureau reports and verify credit bureau consent.

### Visual Flow Diagram

```
Step 5: Loan Participant OTP Verification (Existing)
POST {{base_url}}/v1/loan-applications/{{loanApplicationId}}/participants/{{participantId}}/otp-verifications
Returns: { "verified": true }
                            │
                            ▼
════════════════════════════════════════════════════════════════════════════════════════
             3 NEW APIS ADDED RIGHT AFTER LOAN OTP VERIFICATION (v3.1)
════════════════════════════════════════════════════════════════════════════════════════
                            │
                            ├──────────────────────────────────────────────┐
                            ▼                                              │
    NEW API 1: Start Credit Report Request                                 │
    POST {{base_url}}/v1/students/{{studentId}}/credit-report-requests      │
    Returns: HTTP 202 Accepted                                             │
    ├── Status: "OTP_REQUIRED" (otpRequired: true)                         │
    └── Status: "PROCESSING"   (otpRequired: false ── Consent on file)────┤
                            │                                              │
                            ▼ (If OTP_REQUIRED)                            │
    ┌─────────────────────────────────────────────────────────┐            │
    │  NEW API 2: Resend Credit Bureau OTP                    │            │
    │  POST {{base_url}}/v1/students/{{studentId}}/credit-otp-resends         │
    │  (Optional: allowed up to 3 times per request)          │            │
    └─────────────────────────────────────────────────────────┘            │
                            │                                              │
                            ▼                                              │
    NEW API 3: Verify Credit Bureau OTP                                    │
    POST {{base_url}}/v1/students/{{studentId}}/credit-otp-verifications   │
    Returns: HTTP 202 Accepted { "status": "PROCESSING" }                  │
                            │                                              │
════════════════════════════┴──────────────────────────────────────────────┴═══════════
                            │
                            ▼
Final Step: Automatic Student Enrollment
- All participants verified for both Loan Identity AND Credit Consent
- admission.status = "enrolled"
- Official Student master profile created & fees schedule recorded
```

---

## 2. API Endpoint Mapping Summary

| # | Step Name | Upstream SchoFee Endpoint | Insight ERP Backend Endpoint | Method | Required Scope |
| :- | :--- | :--- | :--- | :---: | :--- |
| **Prev** | **Loan OTP Verification** | `/v1/loan-applications/{loanAppId}/participants/{partId}/otp-verifications` | `/api/v1/finance/applications/{id}/participants/{partId}/otp/verify/` | `POST` | `verification:write` |
| **NEW 1** | **Start Credit Report** | `/v1/students/{studentId}/credit-report-requests` | `/api/v1/finance/applications/{id}/participants/{partId}/credit-report/request/` | `POST` | `credit-reports:request`<br>`reports:request` |
| **NEW 2** | **Resend Credit OTP** | `/v1/students/{studentId}/credit-otp-resends` | `/api/v1/finance/applications/{id}/participants/{partId}/credit-report/resend/` | `POST` | `credit-reports:request`<br>`reports:request` |
| **NEW 3** | **Verify Credit OTP** | `/v1/students/{studentId}/credit-otp-verifications` | `/api/v1/finance/applications/{id}/participants/{partId}/credit-report/verify/` | `POST` | `credit-reports:request`<br>`reports:request` |

---

## 3. Detailed Specifications for the 3 New APIs

---

### NEW API 1: Start Participant Credit Report

Initiates a credit bureau report for an active applicant or co-applicant.

#### A. Upstream SchoFee Specification
- **Method & Path:** `POST {{base_url}}/v1/students/{{studentId}}/credit-report-requests`
- **Headers:**
  - `Authorization: Bearer <access_token>`
  - `Content-Type: application/json`
  - `Idempotency-Key: credit-report-001` (1 to 200 characters)
- **Request Body:**
  ```json
  {
    "participantId": "3a91c7f1-82ab-41c9-bc78-0199d3e8749a"
  }
  ```
  *(Note: An empty JSON `{}` is permitted if the student has exactly one active applicant).*

#### B. Upstream SchoFee Responses
- **Case 1: Credit Bureau OTP Required (`HTTP 202 Accepted`):**
  ```json
  {
    "status": true,
    "statusCode": 202,
    "message": "Credit OTP verification is required.",
    "data": {
      "requestId": "20854507-cd3c-4efd-a744-4145db04db07",
      "status": "OTP_REQUIRED",
      "otpRequired": true
    },
    "traceId": "trace-918237498"
  }
  ```
- **Case 2: Existing Consent on File (`HTTP 202 Accepted`):**
  ```json
  {
    "status": true,
    "statusCode": 202,
    "message": "Request accepted for processing.",
    "data": {
      "requestId": "b4e8efff-ac95-4fc8-930b-2c238af3e52c",
      "status": "PROCESSING",
      "otpRequired": false
    },
    "traceId": "trace-918237499"
  }
  ```

#### C. Insight ERP Backend Endpoint
- **URL:** `POST /api/v1/finance/applications/{id}/participants/{participantId}/credit-report/request/`
- **Payload:** `{}`
- **Response:**
  ```json
  {
    "success": true,
    "message": "Credit report request initiated.",
    "data": {
      "request_id": "20854507-cd3c-4efd-a744-4145db04db07",
      "status": "OTP_REQUIRED",
      "otp_required": true,
      "application_status": "CREDIT_OTP_PENDING",
      "is_complete": false
    }
  }
  ```

---

### NEW API 2: Resend Credit Bureau OTP

Resends the credit bureau consent OTP to the participant's mobile number if the previous OTP expired or was not delivered.

#### A. Upstream SchoFee Specification
- **Method & Path:** `POST {{base_url}}/v1/students/{{studentId}}/credit-otp-resends`
- **Headers:**
  - `Authorization: Bearer <access_token>`
  - `Content-Type: application/json`
  - `Idempotency-Key: credit-resend-001`
- **Request Body:**
  ```json
  {
    "requestId": "20854507-cd3c-4efd-a744-4145db04db07"
  }
  ```
- **Rules & Limits:**
  - The service permits up to **3 resend attempts** per request.
  - Challenge expiry is calculated from the original challenge creation time.

#### B. Upstream SchoFee Responses
- **Success (`HTTP 202 Accepted`):**
  ```json
  {
    "status": true,
    "statusCode": 202,
    "message": "Credit OTP verification is required.",
    "data": {
      "requestId": "20854507-cd3c-4efd-a744-4145db04db07",
      "status": "OTP_REQUIRED",
      "otpRequired": true
    },
    "traceId": "trace-918237500"
  }
  ```
- **Limit Exceeded (`HTTP 429 Too Many Requests`):**
  ```json
  {
    "status": false,
    "statusCode": 429,
    "message": "The credit OTP attempt limit has been reached.",
    "data": null,
    "traceId": "trace-918237501",
    "errorCode": "RATE_LIMITED",
    "errors": []
  }
  ```
- **No Active Challenge (`HTTP 409 Conflict`):**
  ```json
  {
    "status": false,
    "statusCode": 409,
    "message": "No active credit OTP request is available.",
    "data": null,
    "traceId": "trace-918237502",
    "errorCode": "STATE_CONFLICT",
    "errors": []
  }
  ```

#### C. Insight ERP Backend Endpoint
- **URL:** `POST /api/v1/finance/applications/{id}/participants/{participantId}/credit-report/resend/`
- **Payload:** `{"request_id": "20854507-cd3c-4efd-a744-4145db04db07"}` *(optional; automatically looks up stored request ID if omitted)*
- **Response:**
  ```json
  {
    "success": true,
    "message": "Credit bureau OTP resent successfully.",
    "data": {
      "request_id": "20854507-cd3c-4efd-a744-4145db04db07",
      "status": "OTP_REQUIRED",
      "otp_required": true
    }
  }
  ```

---

### NEW API 3: Verify Credit Bureau OTP

Submits the credit bureau consent OTP provided by the applicant. When verified, report retrieval enters the `PROCESSING` state.

#### A. Upstream SchoFee Specification
- **Method & Path:** `POST {{base_url}}/v1/students/{{studentId}}/credit-otp-verifications`
- **Headers:**
  - `Authorization: Bearer <access_token>`
  - `Content-Type: application/json`
  - `Idempotency-Key: credit-verify-001`
- **Request Body:**
  ```json
  {
    "requestId": "20854507-cd3c-4efd-a744-4145db04db07",
    "otp": "012345"
  }
  ```
- **Rules & Limits:**
  - `otp` must be a string of **1 to 12 ASCII digits** (leading zeroes must be preserved, e.g. `"012345"`).
  - The service permits up to **5 verification attempts** per request.

#### B. Upstream SchoFee Responses
- **Success (`HTTP 202 Accepted`):**
  ```json
  {
    "status": true,
    "statusCode": 202,
    "message": "Request accepted for processing.",
    "data": {
      "requestId": "20854507-cd3c-4efd-a744-4145db04db07",
      "status": "PROCESSING"
    },
    "traceId": "trace-918237503"
  }
  ```
- **Invalid / Expired OTP (`HTTP 400 Bad Request`):**
  ```json
  {
    "status": false,
    "statusCode": 400,
    "message": "The credit OTP is invalid or expired.",
    "data": null,
    "traceId": "trace-918237504",
    "errorCode": "VALIDATION_ERROR",
    "errors": []
  }
  ```
- **Attempts Exceeded (`HTTP 429 Too Many Requests`):**
  ```json
  {
    "status": false,
    "statusCode": 429,
    "message": "The credit OTP attempt limit has been reached.",
    "data": null,
    "traceId": "trace-918237505",
    "errorCode": "RATE_LIMITED",
    "errors": []
  }
  ```

#### C. Insight ERP Backend Endpoint
- **URL:** `POST /api/v1/finance/applications/{id}/participants/{participantId}/credit-report/verify/`
- **Payload:**
  ```json
  {
    "otp": "012345",
    "request_id": "20854507-cd3c-4efd-a744-4145db04db07"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Credit bureau OTP verified successfully. Report processing started.",
    "data": {
      "verified": true,
      "request_id": "20854507-cd3c-4efd-a744-4145db04db07",
      "credit_report_status": "PROCESSING",
      "application_status": "VERIFIED",
      "is_complete": true
    }
  }
  ```

---

## 4. Seamless Auto-Initiation Feature

To simplify frontend integration, **`POST .../otp/verify/`** (the loan identity OTP endpoint) now automatically triggers **NEW API 1** internally:

```json
// POST /api/v1/finance/applications/14/participants/part_abc/otp/verify/
{
  "success": true,
  "message": "OTP verified successfully.",
  "data": {
    "verified": true,
    "application_status": "CREDIT_OTP_PENDING",
    "required_actions_remaining": 0,
    "credit_report": {
      "request_id": "20854507-cd3c-4efd-a744-4145db04db07",
      "status": "OTP_REQUIRED",
      "otp_required": true
    },
    "credit_otp_required": true,
    "credit_request_id": "20854507-cd3c-4efd-a744-4145db04db07",
    "is_complete": false
  }
}
```

### What this means for the Frontend UI:
1. When the user enters the **Loan Identity OTP**, the frontend calls `otp/verify/`.
2. The response immediately returns `credit_otp_required: true` and `credit_request_id`.
3. The UI seamlessly transitions the modal to:
   > *"Step 2: Enter Credit Bureau Consent OTP sent to your mobile"*.
4. When the user enters the second OTP, the frontend calls **NEW API 3** (`credit-report/verify/`).
5. Upon verification, `is_complete: true` is returned, and the student is officially enrolled!

---

## 5. Webhook Outcomes (Section 8.6)

After credit report processing begins (`PROCESSING`), SchoFee delivers final report events via signed webhooks (`X-SchoFee-Signature` HMAC-SHA256):

| Event Type | `data.status` | Description |
| :--- | :--- | :--- |
| `credit-report.ready` | `READY` | Credit report was retrieved successfully. |
| `credit-report.ready` | `NO_HIT` | No existing credit bureau record exists for this participant. |
| `credit-report.failed` | `FAILED` | Bureau check failed (`errorCode: CREDIT_REPORT_FAILED`). |
