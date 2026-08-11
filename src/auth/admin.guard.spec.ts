import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  const buildContext = (role: UserRole) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            role,
          },
        }),
      }),
    }) as ExecutionContext;

  it('allows administrators', () => {
    const guard = new AdminGuard();

    expect(guard.canActivate(buildContext(UserRole.ADMIN))).toBe(true);
  });

  it('rejects regular users', () => {
    const guard = new AdminGuard();

    expect(() => guard.canActivate(buildContext(UserRole.USER))).toThrow(
      ForbiddenException,
    );
  });
});
