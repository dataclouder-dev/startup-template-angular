import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { LocalJwtAuthService } from '@dataclouder/ngx-auth';
import { TOAST_ALERTS_TOKEN } from '@dataclouder/ngx-core';
import { IUser, StateStep, UserService } from '@dataclouder/ngx-users';

const ONBOARDING_STORAGE_PREFIX = 'dc_onboarding_done:';

export function hasCompletedOnboarding(user: IUser | null | undefined): boolean {
  if (!user) return false;
  const introState = user.tourState?.['intro'];
  if (introState === StateStep.Taken || introState === StateStep.Skipped) {
    return true;
  }
  const userId = user.id || user._id || user.email;
  if (userId) {
    try {
      if (localStorage.getItem(`${ONBOARDING_STORAGE_PREFIX}${userId}`) === '1') {
        return true;
      }
    } catch {
      // Ignore private-mode storage errors
    }
  }
  return false;
}

export function markOnboardingCompletedLocal(user: IUser | null | undefined): void {
  const userId = user?.id || user?._id || user?.email;
  if (!userId) return;
  try {
    localStorage.setItem(`${ONBOARDING_STORAGE_PREFIX}${userId}`, '1');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Guard principal para rutas privadas en modo `'local-jwt'` (sin Firebase).
 * Restaura sesión vía cookie HttpOnly si aún no hay Access Token en memoria
 * y asegura que el perfil del usuario esté cargado en `UserService`.
 */
async function requireSession(): Promise<boolean | UrlTree> {
  const authService = inject(LocalJwtAuthService);
  const userService = inject(UserService);
  const router = inject(Router);

  const isAuthenticated = authService.isAuthenticated() || (await authService.restoreSession());
  if (!isAuthenticated) {
    return router.parseUrl(authService.loginRoute);
  }

  // A local profile can belong to an earlier session. Resolve the current one first.
  try {
    await userService.refreshUserFromServer(true);
  } catch {
    return router.parseUrl(authService.loginRoute);
  }
  return userService.user() ? true : router.parseUrl(authService.loginRoute);
}

export const localJwtUserGuard: CanActivateFn = requireSession;

/**
 * Envía al usuario recién registrado una sola vez a `/intro` para completar su bienvenida
 * (nombre, objetivo y activación de código promo). Administradores pasan directo si ya tienen sesión.
 */
export const onboardingGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  const userService = inject(UserService);
  const router = inject(Router);
  // Sibling guards can run concurrently. Decide only after the profile is available.
  const session = await requireSession();
  if (session !== true) return session;

  if (userService.isAdmin() || hasCompletedOnboarding(userService.user())) {
    return true;
  }

  return router.parseUrl('/intro');
};

/**
 * Restringe rutas internas/demo (`admin`, `generics`, `test`, `ai-playground`, `design-system`, `deck`)
 * exclusivamente a usuarios con rol admin para que cualquier app clonada se vea 100 % orientada al cliente final.
 */
export const adminOnlyGuard: CanActivateFn = (): boolean | UrlTree => {
  const userService = inject(UserService);
  const router = inject(Router);
  const toastService = inject(TOAST_ALERTS_TOKEN);
  if (!userService.isAdmin()) {
    toastService.warn({
      title: 'Acceso restringido',
      subtitle: 'Solo un administrador puede acceder a esta sección.',
    });
    return router.parseUrl('/page/home');
  }
  return true;
};
