/**
 * Purpose: Core's route objects (Setup, Organization details, Departments, Designations, Employee configuration, Audit log,
 * API tokens, the Employee directory and employee profiles), mounted by the app router inside the protected tenant admin layout.
 */
import { Navigate } from 'react-router'
import { ApiTokensPage } from './api-tokens/ApiTokensPage.jsx'
import { AuditLogPage } from './audit/AuditLogPage.jsx'
import { CollectionFieldsPage } from './employee-configuration/collection-fields/CollectionFieldsPage.jsx'
import { EmployeeConfigurationPage } from './employee-configuration/EmployeeConfigurationPage.jsx'
import { EmployeeFieldsPage } from './employee-configuration/employee-fields/EmployeeFieldsPage.jsx'
import { DepartmentsPage } from './departments/DepartmentsPage.jsx'
import { DesignationsPage } from './designations/DesignationsPage.jsx'
import { EmployeesPage } from './employees/EmployeesPage.jsx'
import { EmployeeProfilePage } from './employees/profile/EmployeeProfilePage.jsx'
import { OrganizationPage } from './organization/OrganizationPage.jsx'
import { CORE_PATHS } from './paths.js'
import { SetupOverviewPage } from './setup/SetupOverviewPage.jsx'

export const coreRoutes = [
  { path: CORE_PATHS.setup, element: <SetupOverviewPage /> },
  { path: CORE_PATHS.organization, element: <OrganizationPage /> },
  { path: CORE_PATHS.departments, element: <DepartmentsPage /> },
  { path: CORE_PATHS.designations, element: <DesignationsPage /> },
  {
    path: CORE_PATHS.employeeConfiguration,
    element: <EmployeeConfigurationPage />,
    children: [
      { index: true, element: <Navigate to={CORE_PATHS.employeeFields} replace /> },
      { path: CORE_PATHS.employeeFields, element: <EmployeeFieldsPage /> },
      { path: CORE_PATHS.collectionFields, element: <CollectionFieldsPage /> },
    ],
  },
  { path: CORE_PATHS.auditLog, element: <AuditLogPage /> },
  { path: CORE_PATHS.apiTokens, element: <ApiTokensPage /> },
  { path: CORE_PATHS.employees, element: <EmployeesPage /> },
  { path: CORE_PATHS.employeeProfile, element: <EmployeeProfilePage /> },
]
