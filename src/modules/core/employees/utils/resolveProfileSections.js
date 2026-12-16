/**
 * Purpose: Builds the profile's sections from the tenant configuration and one employee's profile:
 * standard fields grouped by stable key (Personal, Contact, Job), then "Additional information" for
 * custom fields and any standard field not in a group, then one section per collection category.
 * Every configured field appears, with its value or nothing (rendered as "Not provided"); nothing
 * is hardcoded beyond the stable standard keys.
 */
import { PROFILE_FIELD_GROUPS, STANDARD_FIELD_KEYS as K } from '../../../../shared/domain/employee/constants/standardEmployeeFields.js'

/** Standard values the profile carries as identity rather than in `values`. */
const IDENTITY_VALUES = {
  [K.firstName]: (profile) => profile.firstName,
  [K.middleName]: (profile) => profile.middleName,
  [K.lastName]: (profile) => profile.lastName,
  [K.employeeCode]: (profile) => profile.code,
  [K.officeEmail]: (profile) => profile.email,
  [K.department]: (profile) => profile.department,
  [K.designation]: (profile) => profile.designation,
  [K.manager]: (profile) => profile.manager,
  [K.photo]: (profile) => (profile.photoUrl ? [{ id: 'photo', name: 'Photo', url: profile.photoUrl }] : undefined), // as the files of a field
}

/** The stored value of one employee field: `values[field.id]` first, then the identity value. */
export function employeeFieldValue(field, profile) {
  if (Object.hasOwn(profile.values, field.id)) return profile.values[field.id]
  const fromIdentity = field.field && IDENTITY_VALUES[field.field]
  return fromIdentity ? fromIdentity(profile) : undefined
}

/**
 * @param {{ employeeFields: object[], collectionCategories: { id: string, label: string, fields: object[] }[] }} configuration
 * @param {{ values: Record<string, unknown>, collections: Record<string, { id: string, revision: string, values: object }[]> }} profile
 * @returns {({ id: string, title: string, type: 'fields', fields: object[] }
 *          | { id: string, categoryId: string, title: string, type: 'collection', fields: object[], records: { id: string, revision: string, values: object }[] })[]}
 */
export function resolveProfileSections(configuration, profile) {
  const standardByKey = new Map(configuration.employeeFields.filter((field) => field.defaultLabel !== null && field.field).map((field) => [field.field, field]))
  const grouped = new Set()

  const sections = PROFILE_FIELD_GROUPS.map((group) => {
    const fields = group.keys.map((key) => standardByKey.get(key)).filter(Boolean)
    fields.forEach((field) => grouped.add(field.id))
    return { id: group.id, title: group.title, type: 'fields', fields }
  }).filter((section) => section.fields.length > 0)

  const additional = configuration.employeeFields.filter((field) => !grouped.has(field.id))
  if (additional.length) sections.push({ id: 'additional', title: 'Additional information', type: 'fields', fields: additional })

  for (const category of configuration.collectionCategories) {
    sections.push({ id: `collection-${category.id}`, categoryId: category.id, title: category.label, type: 'collection', fields: category.fields, records: profile.collections[category.id] ?? [] })
  }
  return sections
}
