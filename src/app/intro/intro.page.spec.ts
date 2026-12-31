import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { LocalJwtAuthService } from '@dataclouder/ngx-auth';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { TOAST_ALERTS_TOKEN } from '@dataclouder/ngx-core';
import { PromoCodeService } from '@dataclouder/ngx-payment';
import { UserService } from '@dataclouder/ngx-users';
import { BRAND_CONFIG } from '../core/brand-config';
import { AppUserService } from '../services/app-user.service';
import { onboardingGuard } from '../services/local-jwt-user.guard';
import { TourGuideService } from '../services/tour-guide.service';
import { IntroPage } from './intro.page';

describe('Welcome', () => {
  let current: any;
  const id = 'welcome-fixture';
  let save: jasmine.Spy;
  let navigate: jasmine.Spy;
  let refresh: jasmine.Spy;
  const enter = () => TestBed.runInInjectionContext(() => onboardingGuard({} as any, {} as any));

  beforeEach(() => {
    current = null;
    save = jasmine.createSpy('save');
    navigate = jasmine.createSpy('navigate');
    refresh = jasmine.createSpy('refresh');
    const users = { user: () => current, isAdmin: () => false, updatePartialUserServer: save, refreshUserFromServer: refresh };
    TestBed.configureTestingModule({
      providers: [
        { provide: LocalJwtAuthService, useValue: { isAuthenticated: () => true, loginRoute: '/auth/signin' } },
        { provide: Router, useValue: { parseUrl: (url: string) => url, navigateByUrl: navigate } },
        { provide: AppUserService, useValue: users },
        { provide: UserService, useValue: users },
        { provide: DcAnalyticsService, useValue: { track: () => {}, consumePendingPromoCode: () => null } },
        { provide: TOAST_ALERTS_TOKEN, useValue: { warn: () => {} } },
        { provide: BRAND_CONFIG, useValue: {} },
        { provide: TourGuideService, useValue: {} },
        { provide: PromoCodeService, useValue: {} },
      ],
    });
  });

  afterEach(() => localStorage.removeItem('dc_onboarding_done:' + id));

  it('waits for the account before checking the welcome state', async () => {
    refresh.and.callFake(async () => { await Promise.resolve(); current = { id }; });
    expect(await enter() as any).toBe('/intro');
    refresh.and.callFake(async () => { current = { id, tourState: { intro: 'taken' } }; });
    expect(await enter()).toBe(true);
  });

  it('returns to sign in if loading the profile fails', async () => {
    refresh.and.rejectWith(new Error('offline'));
    expect(await enter() as any).toBe('/auth/signin');
  });

  it('does not complete locally on a failed write and allows a retry', async () => {
    current = { id };
    const page = TestBed.runInInjectionContext(() => new IntroPage());
    page.takeTour.set(false);
    save.and.rejectWith(new Error('offline'));
    await page.completeOnboarding();
    expect(page.isSaving()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    expect(localStorage.getItem('dc_onboarding_done:' + id)).toBeNull();
    save.and.resolveTo({});
    await page.completeOnboarding();
    expect(save).toHaveBeenCalledWith(jasmine.objectContaining({ tourState: { intro: 'taken' } }));
    expect(navigate).toHaveBeenCalledWith('/page/home');
  });
});
