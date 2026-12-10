export function firstNameOnly(fullName: string) {
  return fullName.trim().split(/\s+/)[0] ?? "";
}
