/**
 * Purpose: The list of active business modules whose routes and navigation the app assembles.
 * Only Core is registered; Onboarding stays unregistered until it is approved and implemented.
 */
import { coreNavigation } from '../../modules/core/navigation.js'
import { coreRoutes } from '../../modules/core/routes.jsx'

export const MODULES = Object.freeze([{ id: 'core', routes: coreRoutes, navigation: coreNavigation }])
