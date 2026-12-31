import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '@dataclouder/ngx-core';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { BRAND_CONFIG, DEFAULT_BRAND_CONFIG } from 'src/app/core/brand-config';
import { LandingComponent } from './landing.component';

describe('LandingComponent', () => {
  let trackSpy: jasmine.Spy;

  beforeEach(async () => {
    trackSpy = jasmine.createSpy('track');
    await TestBed.configureTestingModule({
      imports: [LandingComponent],
      providers: [
        provideRouter([]),
        { provide: APP_CONFIG, useValue: { version: '0.0.48', envName: 'TEST' } },
        { provide: BRAND_CONFIG, useValue: DEFAULT_BRAND_CONFIG },
        { provide: DcAnalyticsService, useValue: { track: trackSpy } },
      ],
    }).compileComponents();
  });

  it('shows Dataclouder Template branding, EdTech AI stack, and omits pricing plans', () => {
    const fixture = TestBed.createComponent(LandingComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Dataclouder Template');
    expect(text).not.toContain('Dataclouder Academy');
    expect(text).not.toContain('Planes claros, sin sorpresas');
    expect(el.querySelector('dc-pricing-storefront')).toBeNull();

    expect(text).toContain('EdTech');
    expect(text).toContain('Angular');
    expect(text).toContain('NestJS');
    expect(text).toContain('MongoDB');
    expect(text).toContain('Conversaciones y simulaciones con IA');
    expect(el.querySelectorAll('details.faq-item').length).toBeGreaterThanOrEqual(3);
    expect(trackSpy).toHaveBeenCalledWith('landing_view');
  });
});
