// Department choices for signup, edit profile and the admin Users page.
// Values match the backend service (src/services/departments.ts).
export const DEPARTMENTS = [
  "CSE",
  "EE",
  "ECE",
  "EIE",
  "CE",
  "ME",
  "CHE",
  "MBA",
  "OTHER",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export const DEPARTMENT_LABELS: Record<Department, string> = {
  CSE: "Computer Science and Engineering",
  EE: "Electrical Engineering",
  ECE: "Electronics and Communication Engineering",
  EIE: "Electronics and Instrumentation Engineering",
  CE: "Civil Engineering",
  ME: "Mechanical Engineering",
  CHE: "Chemical Engineering",
  MBA: "Management (MBA)",
  OTHER: "Other department",
};
