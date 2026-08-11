import { Request } from 'express';
import { UserRole } from '@prisma/client';

export type AuthenticatedUser = {
  id: string;
  name: string | null;
  email: string;
  role: UserRole;
  createdAt: Date;
};

export type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};
