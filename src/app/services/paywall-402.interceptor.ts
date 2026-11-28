import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { DcPaywallService } from '@dataclouder/ngx-payment';
import { catchError, throwError } from 'rxjs';
import { BRAND_CONFIG } from '../core/brand-config';

/**
 * Interceptor global que escucha HTTP 402 (`plan_limit_reached`, p. ej. de `RoleplayQuotaService`)
 * y abre el modal de paywall `<dc-paywall-dialog>` registrando `paywall_view` en analítica.
 */
export const paywall402Interceptor: HttpInterceptorFn = (req, next) => {
  const paywall = inject(DcPaywallService);
  const analytics = inject(DcAnalyticsService);
  const brand = inject(BRAND_CONFIG);

  return next(req).pipe(
    catchError(err => {
      if (
        paywall.handleHttpError(err, {
          currency: brand.chargeCurrency,
          initialPromoCode: analytics.getPendingPromoCode(),
        })
      ) {
        analytics.track('paywall_view', { path: req.url });
      }
      return throwError(() => err);
    }),
  );
};
