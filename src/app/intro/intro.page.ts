import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import {
  DcOnboardingFrameComponent,
  DcOnboardingStep,
  TOAST_ALERTS_TOKEN,
  failureMessage,
  isShownByHttpCore,
} from '@dataclouder/ngx-core';
import { PromoBannerComponent, PromoCodeService } from '@dataclouder/ngx-payment';
import { StateStep } from '@dataclouder/ngx-users';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { BRAND_CONFIG } from '../core/brand-config';
import { AppUserService } from '../services/app-user.service';
import { markOnboardingCompletedLocal } from '../services/local-jwt-user.guard';
import { TourGuideService } from '../services/tour-guide.service';

interface LevelChoice {
  value: string;
  badge: string;
  label: string;
  desc: string;
}

const ONBOARDING_STEPS: readonly DcOnboardingStep[] = [
  { n: 1, label: 'Nombre', icon: 'pi pi-user', accentColor: '#7c3aed' },
  { n: 2, label: 'Objetivo', icon: 'pi pi-compass', accentColor: '#0ea5e9' },
  { n: 3, label: 'Listo', icon: 'pi pi-flag', accentColor: '#10b981' },
];

const LEVEL_CHOICES: readonly LevelChoice[] = [
  { value: 'beginner', badge: 'Inicio', label: 'Estoy empezando', desc: 'Quiero construir las bases desde cero paso a paso.' },
  { value: 'intermediate', badge: 'Práctica', label: 'Ya tengo base', desc: 'Busco ganar soltura y practicar situaciones reales.' },
  { value: 'advanced', badge: 'Dominio', label: 'Quiero perfeccionar', desc: 'Necesito retos exigentes y retroalimentación puntual.' },
];

@Component({
  selector: 'app-intro',
  templateUrl: './intro.page.html',
  styleUrls: ['./intro.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, InputTextModule, DcOnboardingFrameComponent, PromoBannerComponent],
})
export class IntroPage implements OnInit {
  private readonly router = inject(Router);
  private readonly userService = inject(AppUserService);
  private readonly analytics = inject(DcAnalyticsService);
  private readonly promoCodeService = inject(PromoCodeService);
  private readonly toastService = inject(TOAST_ALERTS_TOKEN);
  public readonly brand = inject(BRAND_CONFIG);
  public readonly tourGuide = inject(TourGuideService);

  public readonly steps = ONBOARDING_STEPS;
  public readonly levelChoices = LEVEL_CHOICES;
  public readonly currentStep = signal(1);
  public readonly displayName = signal('');
  public readonly selectedLevel = signal('beginner');
  public readonly takeTour = signal(true);
  public readonly isSaving = signal(false);

  public readonly pendingPromoCode = this.analytics.pendingPromoCode;

  public readonly guideName = computed(() => {
    const card = this.tourGuide.guideCard() as Record<string, any> | null;
    return card?.['persona']?.['name'] || card?.['name'] || card?.['title'] || this.brand.brandName;
  });

  public readonly guideAvatarUrl = computed(() => {
    const card = this.tourGuide.guideCard() as Record<string, any> | null;
    return (
      card?.['pngtuber']?.['states']?.[0]?.['idle']?.['url'] ||
      card?.['assets']?.['image']?.['url'] ||
      card?.['assets']?.['avatar']?.['url'] ||
      'icon/logo.svg'
    );
  });

  public readonly canAdvance = computed(() => {
    if (this.currentStep() === 1) {
      return this.displayName().trim().length >= 2;
    }
    if (this.currentStep() === 2) {
      return Boolean(this.selectedLevel());
    }
    return true;
  });

  public ngOnInit(): void {
    const usr = this.userService.user();
    const initialName = usr?.personalData?.emotionalName || usr?.personalData?.firstname || '';
    if (initialName) {
      this.displayName.set(initialName);
    }
    void this.tourGuide.ensureLoaded();
    this.analytics.track('onboarding_step_viewed', { step: 1 });
  }

  public onNameInput(event: Event): void {
    this.displayName.set((event.target as HTMLInputElement | null)?.value ?? '');
  }

  public onTourToggle(event: Event): void {
    this.takeTour.set(Boolean((event.target as HTMLInputElement | null)?.checked));
  }

  public nextStep(): void {
    if (!this.canAdvance() || this.currentStep() >= this.steps.length) return;
    const next = this.currentStep() + 1;
    this.currentStep.set(next);
    this.analytics.track('onboarding_step_viewed', { step: next });
  }

  public prevStep(): void {
    if (this.currentStep() <= 1) return;
    this.currentStep.set(this.currentStep() - 1);
  }

  public goToStep(step: number): void {
    if (step < 1 || step > this.steps.length) return;
    if (step < this.currentStep() || (step === this.currentStep() + 1 && this.canAdvance())) {
      this.currentStep.set(step);
    }
  }

  public async completeOnboarding(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);

    const usr = this.userService.user();
    const trimmedName = this.displayName().trim() || 'Estudiante';

    try {
      await this.userService.updatePartialUserServer({
        personalData: {
          ...(usr?.personalData ?? {}),
          firstname: usr?.personalData?.firstname || trimmedName,
          emotionalName: trimmedName,
        },
        tourState: {
          intro: StateStep.Taken,
        },
      } as any);
    } catch (err) {
      this.isSaving.set(false);
      if (!isShownByHttpCore(err)) {
        this.toastService.warn({
          title: 'No pudimos guardar tu bienvenida',
          subtitle: 'Revisa tu conexión y vuelve a intentarlo.',
        });
      }
      return;
    }

    markOnboardingCompletedLocal(this.userService.user() ?? usr);

    const pendingPromo = this.analytics.consumePendingPromoCode();
    if (pendingPromo) {
      await this.redeemWelcomePromo(pendingPromo);
    }

    this.analytics.track('onboarding_completed', {
      level: this.selectedLevel(),
      takeTour: this.takeTour(),
      hasPromo: Boolean(pendingPromo),
    });

    if (this.takeTour()) {
      try {
        sessionStorage.setItem('dc_start_home_tour', '1');
      } catch {
        // Ignore storage errors
      }
    }

    this.isSaving.set(false);
    await this.router.navigateByUrl('/page/home');
  }

  private async redeemWelcomePromo(code: string): Promise<void> {
    try {
      await this.promoCodeService.redeem(code);
      this.toastService.success({
        title: 'Código promocional activado',
        subtitle: `El código "${code.toUpperCase()}" quedó aplicado en tu cuenta.`,
      });
    } catch (err) {
      if (!isShownByHttpCore(err)) {
        this.toastService.warn({
          title: 'Tu cuenta ya está lista',
          subtitle: failureMessage(err) || 'No se pudo activar el código automático, pero puedes probarlo en Suscripción.',
        });
      }
    }
  }
}
