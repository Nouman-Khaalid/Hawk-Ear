// ─── Role-Based Access Control (RBAC) Permissions Map ─────────────────────────
// Defines what each role can see and do across the application.

export type UserRole = 'admin' | 'security_supervisor' | 'security_analyst' | 'viewer';

// Sidebar navigation item IDs (must match Layout navigationItems[].id)
export type NavItemId =
  | 'dashboard'
  | 'supervisor-dashboard'
  | 'analyst-dashboard'
  | 'viewer-dashboard'
  | 'live-dashboard'
  | 'transcription'
  | 'diarization'
  | 'user-management'
  | 'alerts'
  | 'streams'
  | 'keywords'
  | 'settings'
  | 'logs';

// Granular action permissions
export type Permission =
  | 'canAssignAlert'
  | 'canEditUser'
  | 'canDeleteUser'
  | 'canViewReports'
  | 'canExportReports'
  | 'canManageStreams'
  | 'canManageKeywords'
  | 'canEditSettings'
  | 'canViewLogs'
  | 'canValidateIncident'
  | 'canViewTeamPerformance'
  | 'canSearchTranscripts'
  | 'canFilterLogs'
  | 'canGenerateReport';

export interface RoleConfig {
  label: string;
  defaultRoute: string;
  allowedNavItems: NavItemId[];
  permissions: Permission[];
}

export const rolePermissions: Record<UserRole, RoleConfig> = {
  admin: {
    label: 'Administrator',
    defaultRoute: '/dashboard',
    allowedNavItems: [
      'dashboard',
      'live-dashboard',
      'transcription',
      'diarization',
      'user-management',
      'alerts',
      'streams',
      'keywords',
      'settings',
      'logs',
    ],
    permissions: [
      'canAssignAlert',
      'canEditUser',
      'canDeleteUser',
      'canViewReports',
      'canExportReports',
      'canManageStreams',
      'canManageKeywords',
      'canEditSettings',
      'canViewLogs',
      'canValidateIncident',
      'canViewTeamPerformance',
      'canSearchTranscripts',
      'canFilterLogs',
      'canGenerateReport',
    ],
  },

  security_supervisor: {
    label: 'Security Supervisor',
    defaultRoute: '/supervisor-dashboard',
    allowedNavItems: [
      'supervisor-dashboard',
      'live-dashboard',
      'alerts',
      'diarization',
      'logs',
    ],
    permissions: [
      'canAssignAlert',
      'canViewReports',
      'canExportReports',
      'canViewLogs',
      'canValidateIncident',
      'canViewTeamPerformance',
      'canFilterLogs',
    ],
  },

  security_analyst: {
    label: 'Security Analyst',
    defaultRoute: '/analyst-dashboard',
    allowedNavItems: [
      'analyst-dashboard',
      'transcription',
      'diarization',
      'alerts',
      'logs',
    ],
    permissions: [
      'canViewReports',
      'canExportReports',
      'canViewLogs',
      'canSearchTranscripts',
      'canFilterLogs',
      'canGenerateReport',
    ],
  },

  viewer: {
    label: 'Viewer',
    defaultRoute: '/viewer-dashboard',
    allowedNavItems: [
      'viewer-dashboard',
    ],
    permissions: [
      'canViewReports',
    ],
  },
};

/** Normalise role strings from the backend into our UserRole type */
export function normalizeRole(raw: string | undefined | null): UserRole {
  if (!raw) return 'viewer';
  const lower = raw.toLowerCase().replace(/[\s-]/g, '_');
  if (lower === 'admin' || lower === 'administrator') return 'admin';
  if (lower === 'security_supervisor' || lower === 'supervisor') return 'security_supervisor';
  if (lower === 'security_analyst' || lower === 'analyst') return 'security_analyst';
  if (lower === 'viewer') return 'viewer';
  return 'viewer'; // safe default
}

/** Check if a role has a specific permission */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  return rolePermissions[role].permissions.includes(permission);
}

/** Check if a role can see a specific nav item */
export function canAccessNavItem(role: UserRole, navItemId: NavItemId): boolean {
  return rolePermissions[role].allowedNavItems.includes(navItemId);
}

/** Get the default route for a role */
export function getDefaultRoute(role: UserRole): string {
  return rolePermissions[role].defaultRoute;
}
