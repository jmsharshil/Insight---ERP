export type RoleId =
  | "super_admin" | "branch_manager" | "admin_senior_executive" | "admin_executive"
  | "front_desk" | "counsellor" | "tele_caller" | "sales_senior_executive"
  | "sales_executive" | "student" | "parents" | "faculty"
  | "exam_supervisor" | "paper_checker" | "accountant"
  | "security" | "house_keeping" | "head_coordinator" | "senior_tele_caller" 
  | "cmo" | "associate_bdm" /* | "printers" */;

export type ModuleId =
  | "crm" | "sales_calendar" | "students" | "courses_batches" | "timetable" | "attendance" | "fees"
  | "exams" | "results" | "faculty" | "leave" | "chat" 
  | "notifications" | "audit_logs" | "reports" | "payroll" | "incentives" | "dashboard" | "settings" | "users" | "inventory" | "support";

export interface RoleDefinition {
  id: RoleId;
  label: string;
  description: string;
  color: string;  
  textColor: string;
  modules: ModuleId[];
  canDelete: boolean;
  canExport: boolean;
}
