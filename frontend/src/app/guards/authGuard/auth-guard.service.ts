import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../services/authService/auth-service.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isAuthenticated = await authService.isLoggedIn();
  if (isAuthenticated) {
    return true;
  }

  return router.createUrlTree(['/admin/login']);
};

export const loginGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isAuthenticated = await authService.isLoggedIn();

  if (isAuthenticated) {
    return router.createUrlTree(['/admin/products']);
  }

  return true;
};
