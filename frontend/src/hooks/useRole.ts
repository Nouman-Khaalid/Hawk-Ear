import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  type UserRole,
  type Permission,
  type NavItemId,
  normalizeRole,
  hasPermission,
  canAccessNavItem,
  getDefaultRoute,
} from '../utils/rolePermissions';

export function useRole() {
  const { user } = useAuth();

  const role: UserRole = useMemo(
    () => normalizeRole(user?.role),
    [user?.role]
  );

  const defaultRoute = getDefaultRoute(role);

  const isAdmin = () => role === 'admin';
  const isSupervisor = () => role === 'security_supervisor';
  const isAnalyst = () => role === 'security_analyst';
  const isViewer = () => role === 'viewer';

  const can = (permission: Permission) => hasPermission(role, permission);
  const canAccessNav = (navItemId: NavItemId) => canAccessNavItem(role, navItemId);

  return {
    role,
    defaultRoute,
    isAdmin,
    isSupervisor,
    isAnalyst,
    isViewer,
    can,
    canAccessNav,
  };
}
