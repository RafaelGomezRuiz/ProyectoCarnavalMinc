export function canAccessMobileAdmin(user: any): boolean {
  if (!user) return false

  const role = String(user?.role || "").toLowerCase()
  const email = String(user?.email || "").toLowerCase()

  if (role === "admin" || role === "supervisor") return true
  return email === "kaking.choi@cultura.gob.do"
}

export function canAccessMobileReports(user: any): boolean {
  if (!user) return false
  if (canAccessMobileAdmin(user)) return true
  return !!user?.is_president
}
