
export const ROLES = {
  SUPERADMIN: "SUPERADMIN",
  ADMIN: "ADMIN",
  USER: "USER",
  ANONIM: "ANONIM"
} as const;

export type UserRole = typeof ROLES[keyof typeof ROLES];

export interface MenuItem {
  title: string;
  href: string;
  icon: string;
  roles?: (UserRole)[]; 
}
