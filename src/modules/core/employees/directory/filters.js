/**
 * Purpose: The directory's filters as the screen keeps them, and their conversion to the search request
 * (docs/API_CONTRACT.md §9). An employee must match every filter, and any one value within a filter.
 */
import { DATE_MAX, DATE_MIN } from '../../../../shared/domain/fields/utils/fieldFormValues.js'

/** Stands for "Not assigned" among the ids; the API takes null. */
export const NOT_ASSIGNED = 'none'

/** The custom field types the API can filter by. */
export const FILTER_TYPES = Object.freeze(['DROP_DOWN', 'MULTI_SELECT', 'DATE'])

// managers: employee references, so that their names can be shown. custom: { [field id]: option keys, or { from, to } }.
export const NO_FILTERS = Object.freeze({ statuses: [], departmentIds: [], designationIds: [], managers: [], withoutManager: false, custom: {} })

const isEmpty = (value) => (Array.isArray(value) ? value.length === 0 : !value?.from && !value?.to)

/** A custom field's filter set to `value`; an empty one is dropped. */
export function withCustom(filters, fieldId, value) {
  const { [fieldId]: _, ...others } = filters.custom
  return { ...filters, custom: isEmpty(value) ? others : { ...others, [fieldId]: value } }
}

/** What is wrong with a range of dates: { from?, to? }. A range with a problem isn't used. */
export function rangeProblems({ from, to } = {}) {
  const outside = (date) => date && (date < DATE_MIN || date > DATE_MAX)
  const year = 'Enter a year from 1900 to 2100.'
  if (outside(from) || outside(to)) return { ...(outside(from) && { from: year }), ...(outside(to) && { to: year }) }
  return from && to && from > to ? { to: 'Choose a day on or after the first one.' } : {}
}

/** @returns {{ request: object|undefined, count: number }}  request: undefined without filters; count: filters in use */
export function toSearchFilters({ statuses, departmentIds, designationIds, managers, withoutManager, custom }) {
  const ids = (list) => list.map((id) => (id === NOT_ASSIGNED ? null : id))
  const lists = {
    employment_status: statuses,
    department_ids: ids(departmentIds),
    designation_ids: ids(designationIds),
    manager_ids: [...managers.map((person) => person.id), ...(withoutManager ? [null] : [])],
  }
  const fields = Object.entries(custom)
    .filter(([, value]) => Array.isArray(value) || Object.keys(rangeProblems(value)).length === 0)
    .map(([id, value]) => [id, Array.isArray(value) ? { any_of: value } : { from: value.from || null, to: value.to || null }])
  const request = Object.fromEntries(Object.entries(lists).filter(([, list]) => list.length > 0))
  const count = Object.keys(request).length + fields.length
  if (fields.length) request.custom = Object.fromEntries(fields)
  return { request: count ? request : undefined, count }
}
