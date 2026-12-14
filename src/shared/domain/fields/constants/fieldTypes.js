/**
 * Purpose: The nine configurable field types supported by the approved schema, with their display
 * names. This is schema metadata, not tenant data. Relationship kinds (employee, department,
 * designation, manager) are separate from these types.
 */
export const FIELD_TYPES = Object.freeze({
  TEXT: 'TEXT',
  DATE: 'DATE',
  DATE_TIME: 'DATE_TIME',
  TIME: 'TIME',
  FILE_UPLOAD: 'FILE_UPLOAD',
  DROP_DOWN: 'DROP_DOWN',
  MULTI_SELECT: 'MULTI_SELECT',
  PHONE_NUMBER: 'PHONE_NUMBER',
  EMAIL: 'EMAIL',
})

const LABELS = {
  TEXT: 'Text',
  DATE: 'Date',
  DATE_TIME: 'Date and time',
  TIME: 'Time',
  FILE_UPLOAD: 'File upload',
  DROP_DOWN: 'Single select',
  MULTI_SELECT: 'Multi-select',
  PHONE_NUMBER: 'Phone number',
  EMAIL: 'Email',
}

const RELATIONSHIP_LABELS = {
  EMPLOYEE: 'Employee',
  DEPARTMENT: 'Department',
  DESIGNATION: 'Designation',
}

export const isSupportedFieldType = (type) => Object.hasOwn(LABELS, type)

/** Display name for a field type or relationship kind; unknown values get a safe fallback. */
export function fieldTypeLabel(type, kind) {
  // Capacity entries carry no kind, so an EMPLOYEE slot type is recognized on its own.
  if (kind === 'relationship' || type === 'EMPLOYEE') return RELATIONSHIP_LABELS[type] ?? 'Relationship'
  return LABELS[type] ?? 'Unsupported type'
}
