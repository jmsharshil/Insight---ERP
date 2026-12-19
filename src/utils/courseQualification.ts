export interface SelectOption {
  value: string;
  label: string;
}

export const QUALIFICATION_OPTIONS: SelectOption[] = [
  { value: "appearing_12", label: "Appearing 12th" },
  { value: "pass_12", label: "Passed 12th" },
  { value: "cseet_pass", label: "CSEET Pass" },
  { value: "cs_executive_pass", label: "CS Executive Pass" },
  { value: "graduate", label: "Graduate" },
  { value: "post_graduate", label: "Post Graduate" },
];

export const COURSE_LEVEL_OPTIONS: SelectOption[] = [
  { value: "cseet", label: "CSEET" },
  { value: "cs_executive", label: "CS Executive" },
  { value: "cs_professional", label: "CS Professional" },
];

/**
 * Returns the default CS course level slug for a student's current qualification.
 */
export function getDefaultCourseForQualification(qualification: string): string {
  if (qualification === "appearing_12" || qualification === "pass_12") {
    return "cseet";
  }
  if (
    qualification === "cseet_pass" ||
    qualification === "graduate" ||
    qualification === "post_graduate"
  ) {
    return "cs_executive";
  }
  if (qualification === "cs_executive_pass") {
    return "cs_professional";
  }
  return "cseet";
}

export function getCourseLabel(course: string): string | undefined {
  return COURSE_LEVEL_OPTIONS.find((opt) => opt.value === course)?.label;
}

export function getQualificationLabel(qualification: string): string | undefined {
  return QUALIFICATION_OPTIONS.find((opt) => opt.value === qualification)?.label;
}

/**
 * Returns the allowed CS course level options for a given qualification,
 * preserving `currentCourse` if an existing record holds an override value.
 */
export function getAllowedCoursesForQualification(
  qualification: string,
  currentCourse?: string
): SelectOption[] {
  const defaultCourse = getDefaultCourseForQualification(qualification);
  const allowed = COURSE_LEVEL_OPTIONS.filter(
    (opt) => opt.value === defaultCourse || opt.value === currentCourse
  );
  return allowed.length > 0 ? allowed : COURSE_LEVEL_OPTIONS;
}
