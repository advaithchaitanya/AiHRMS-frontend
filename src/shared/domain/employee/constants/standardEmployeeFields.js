/**
 * Purpose: Stable keys of the standard employee fields (schema metadata, not tenant data), their
 * default labels used only when the tenant configuration can't supply one, the default profile
 * grouping by field key, and a helper that resolves a tenant-configured label.
 */
export const STANDARD_FIELD_KEYS = Object.freeze({
  firstName: 'first_name',
  middleName: 'middle_name',
  lastName: 'last_name',
  employeeCode: 'employee_code',
  officeEmail: 'office_email',
  primaryPhone: 'primary_phone_number',
  alternativePhone: 'alternative_phone_number',
  dateOfBirth: 'date_of_birth',
  maritalStatus: 'marital_status',
  gender: 'gender',
  photo: 'photo',
  designation: 'designation',
  department: 'department',
  manager: 'manager',
})

const K = STANDARD_FIELD_KEYS

export const DEFAULT_STANDARD_LABELS = Object.freeze({
  [K.firstName]: 'First name',
  [K.middleName]: 'Middle name',
  [K.lastName]: 'Last name',
  [K.employeeCode]: 'Employee code',
  [K.officeEmail]: 'Office email',
  [K.primaryPhone]: 'Primary phone number',
  [K.alternativePhone]: 'Alternative phone number',
  [K.dateOfBirth]: 'Date of birth',
  [K.maritalStatus]: 'Marital status',
  [K.gender]: 'Gender',
  [K.photo]: 'Photo',
  [K.designation]: 'Designation',
  [K.department]: 'Department',
  [K.manager]: 'Manager',
})

/** Default presentation grouping of standard fields on the profile (by stable key, not label). */
export const PROFILE_FIELD_GROUPS = Object.freeze([
  { id: 'personal', title: 'Personal', keys: [K.firstName, K.middleName, K.lastName, K.dateOfBirth, K.gender, K.maritalStatus, K.photo] },
  { id: 'contact', title: 'Contact', keys: [K.officeEmail, K.primaryPhone, K.alternativePhone] },
  { id: 'job', title: 'Job', keys: [K.employeeCode, K.designation, K.department, K.manager] },
])

/**
 * Tenant-configured label for a standard field, falling back to the default label.
 * @param {{ field: string|null, label: string, defaultLabel: string|null }[] | undefined} employeeFields
 */
export function standardFieldLabel(employeeFields, key) {
  const configured = employeeFields?.find((field) => field.field === key && field.defaultLabel !== null)
  return configured?.label || DEFAULT_STANDARD_LABELS[key] || key
}
