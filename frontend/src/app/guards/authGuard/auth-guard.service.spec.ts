import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthService } from '../../services/authService/auth-service.service';

import { authGuard, loginGuard } from './auth-guard.service';

describe('authentication guards', () => {
  let isLoggedIn: jasmine.Spy<() => Promise<boolean>>;

  beforeEach(() => {
    isLoggedIn = jasmine.createSpy().and.resolveTo(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn } },
      ],
    });
  });

  it('allows authenticated users to access protected routes', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot
      )
    );

    expect(result).toBeTrue();
  });

  it('waits for the restored session before redirecting from login', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      loginGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot
      )
    );

    expect(result).toEqual(jasmine.any(UrlTree));
    expect(isLoggedIn).toHaveBeenCalled();
  });
});
