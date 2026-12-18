export const ALLOWED_BRANCHES = ["ECE", "Aerospace", "Mechanical"];

export const BRANCH_OPTIONS = [
  { value: "ECE", label: "Electronics & Communication Engineering (ECE)" },
  { value: "Aerospace", label: "Aerospace Engineering (AE)" },
  { value: "Mechanical", label: "Mechanical Engineering (ME)" },
];

export function isValidBranch(branch) {
  return ALLOWED_BRANCHES.includes(String(branch || "").trim());
}

export function getBranchLabel(branch) {
  const match = BRANCH_OPTIONS.find((opt) => opt.value === branch);
  return match ? match.label : branch || "Not Specified";
}
