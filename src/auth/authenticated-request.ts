import { Request } from 'express';

export type AuthenticatedUser = {
  id: string;
  name: string | null;
  email: string;
  createdAt: Date;
};

export type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};
