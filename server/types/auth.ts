import { Request } from 'express';
import { User } from '#shared/types';

export interface AuthenticatedRequest extends Request {
  user?: User;
}
