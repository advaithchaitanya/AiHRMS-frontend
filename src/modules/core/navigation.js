/**
 * Purpose: Navigation that Core contributes to the shell: its primary sidebar entries, the Setup
 * secondary sidebar (grouped as in V4.1) and the header context label for each area.
 */
import { BriefcaseBusiness, Building2, IdCard, KeySquare, LayoutDashboard, Layers, Network, ScrollText, Settings, Users } from 'lucide-react'
import { CORE_PATHS } from './paths.js'

export const coreNavigation = Object.freeze({
  primary: [
    { id: 'setup', label: 'Setup', to: CORE_PATHS.setup, icon: Settings, context: 'Organization setup', hasSecondary: true },
    { id: 'employees', label: 'Employees', to: CORE_PATHS.employees, icon: Users, context: 'Employees' },
  ],
  secondary: {
    setup: {
      title: 'Setup',
      description: 'Configure your organization',
      groups: [
        { label: 'Workspace', items: [{ label: 'Setup overview', to: CORE_PATHS.setup, icon: LayoutDashboard, end: true }] },
        {
          label: 'Organization',
          items: [
            { label: 'Organization details', to: CORE_PATHS.organization, icon: Building2 },
            { label: 'Departments', to: CORE_PATHS.departments, icon: Network },
            { label: 'Designations', to: CORE_PATHS.designations, icon: BriefcaseBusiness },
          ],
        },
        {
          label: 'Configuration',
          items: [
            { label: 'Employee fields', to: CORE_PATHS.employeeFields, icon: IdCard },
            { label: 'Collection fields', to: CORE_PATHS.collectionFields, icon: Layers },
          ],
        },
        {
          label: 'Security',
          items: [
            { label: 'Audit log', to: CORE_PATHS.auditLog, icon: ScrollText },
            { label: 'API tokens', to: CORE_PATHS.apiTokens, icon: KeySquare },
          ],
        },
      ],
    },
  },
})
