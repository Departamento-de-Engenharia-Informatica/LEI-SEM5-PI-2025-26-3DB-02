export interface UserDto {
  id: string;
  username: string | null;
  email: string;
  roles: string[];
  isActive: boolean;
  activatedAtUtc?: string | null;
  deactivatedAtUtc?: string | null;
  deactivationReason?: string | null;
}

export interface CreateUserDto {
  email?: string | null;
  username?: string | null;
  roles?: string[] | null;
  deactivationReason?: string | null;
}

export interface ReplaceRolesDto { roles?: string[] | null; }
export interface SingleRoleDto { role: string; }
