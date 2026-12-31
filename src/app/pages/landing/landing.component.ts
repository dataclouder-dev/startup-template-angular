import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonImg,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { sparkles } from 'ionicons/icons';
import { AccordionModule } from '@openng/optimus-ui/accordion';
import { APP_CONFIG } from '@dataclouder/ngx-core';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { AppPricing, PricingService, PricingStorefrontComponent } from '@dataclouder/ngx-payment';
import { BRAND_CONFIG } from 'src/app/core/brand-config';
import { RouteNames } from 'src/app/core/enums';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Scope the read-only endpoint to the landing. Billing keeps the authenticated service.
  providers: [{
    provide: PricingService,
    useFactory: () => {
      const pricing = new PricingService();
      pricing.endPoint = 'api/public/pricing';
      return pricing;
    },
  }],
  imports: [
    RouterLink,
    AccordionModule,
    PricingStorefrontComponent,
    IonImg,
    IonText,
    IonIcon,
    IonButton,
    IonTitle,
    IonButtons,
    IonToolbar,
    IonHeader,
    IonContent,
  ],
})
export class LandingComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly config = inject(APP_CONFIG);
  private readonly analytics = inject(DcAnalyticsService);
  public readonly brand = inject(BRAND_CONFIG);

  public readonly version = this.config.version;
  public readonly envName = this.config.envName;
  public readonly currentYear = new Date().getFullYear();

  constructor() {
    addIcons({ sparkles });
  }

  public ngOnInit(): void {
    this.analytics.track('landing_view');
  }

  public goToSignup(source = 'hero'): void {
    this.analytics.track('cta_click', { target: 'signup', source });
    void this.router.navigate([RouteNames.Auth, RouteNames.Signup]);
  }

  public goToSignin(): void {
    this.analytics.track('cta_click', { target: 'signin' });
    void this.router.navigate([RouteNames.Auth, RouteNames.Signin]);
  }

  public onLandingPlanSelected(plan: AppPricing): void {
    this.analytics.track('cta_click', {
      target: 'pricing_plan',
      planId: plan.id || String(plan.months),
      months: plan.months,
    });
    void this.router.navigate([RouteNames.Auth, RouteNames.Signup]);
  }

  public scrollToPricing(): void {
    this.analytics.track('cta_click', { target: 'pricing_section' });
    document.getElementById('pricing-section')?.scrollIntoView({ behavior: 'smooth' });
  }
}
