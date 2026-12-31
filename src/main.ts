import { bootstrapApplication } from '@angular/platform-browser';
import { isDevMode, inject, provideAppInitializer } from '@angular/core';
import { Router, NavigationEnd, NavigationError, RouteReuseStrategy, provideRouter, withComponentInputBinding, withPreloading, PreloadAllModules } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { filter, of, take } from 'rxjs';
// Ionic
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
// PrimeNG
import { DialogService } from '@openng/optimus-ui/dynamicdialog';
import { provideOptimus } from '@openng/optimus-ui/config';
import { MessageService } from '@openng/optimus-ui/api';
// Third Party
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { provideTranslateService } from '@ngx-translate/core';
import { provideServiceWorker } from '@angular/service-worker';
import { provideMarkdown } from 'ngx-markdown';
import { AngularFireStorage } from '@angular/fire/compat/storage';
// DC Libs
import {
  AGENT_CARDS_STATE_SERVICE,
  DC_CONVERSATION_INTERVENTION,
  DefaultAgentCardsService,
  IAgentCard,
  provideAgentCardService,
  ROLEPLAY_CHAT_CONFIG,
  ROLEPLAY_SCORECARD_LABELS,
  ROLEPLAY_SCORECARD_PRESENTER,
  SIMULATION_EDITOR_LABELS,
  SIMULATION_MINIMAP_LABELS,
} from '@dataclouder/ngx-agent-cards';
import { provideLessonsService, provideNotionService, DefaultLessonsService } from '@dataclouder/ngx-lessons';
import { FirebaseAuthService, localJwtAuthInterceptor, provideLocalJwtAuth } from '@dataclouder/ngx-auth';
import { STORAGE_BACKEND_CONFIG, STORAGE_PROVIDER_TYPE } from '@dataclouder/ngx-cloud-storage';
import { provideDcAnalytics } from '@dataclouder/ngx-analytics';
import { HttpCoreService, provideToastAlert, APP_CONFIG, IAppConfig, DC_ENTITY_ACTION_POLICY, IEntityAction } from '@dataclouder/ngx-core';
import { DC_PRICING_ADMIN_CONFIG } from '@dataclouder/ngx-payment';
import { provideDcTour } from '@dataclouder/ngx-tour';
import { provideMasterState } from '@dataclouder/ngx-knowledge';
import { UserService } from '@dataclouder/ngx-users';
// Local
import { loadStartupConfig } from './app/core/startup-config';
import { BRAND_CONFIG, DEFAULT_BRAND_CONFIG, IBrandConfig, mergeBrandConfig } from './app/core/brand-config';
import { ToastAlertService } from './app/services/toast.service';
import { MyPreset } from './mypreset';
import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';
import { NotionService } from './app/services/notion.service';
import { AppUserService } from './app/services/app-user.service';
import { paywall402Interceptor } from './app/services/paywall-402.interceptor';
import { ROLEPLAY_SCORECARD_LABELS_ES } from './app/services/roleplay-scorecard.labels';
import { SIMULATION_MINIMAP_LABELS_ES } from './app/services/simulation-minimap.labels';
import { SIMULATION_EDITOR_LABELS_ES } from './app/services/simulation-editor.labels';
import { SimulationVerdictPresenter } from './app/pages/simulations/simulation-verdict/simulation-verdict.presenter';

interface TemplateAppConfig extends IAppConfig {
  auth?: {
    provider?: 'local-jwt' | 'firebase';
    googleClientId?: string;
    googleTrustNote?: string;
  };
  analytics?: {
    appId?: string;
    metaPixelId?: string;
    googleTagId?: string;
  };
}

function startupFailed(): void {
  document.getElementById('loading')?.classList.add('failed');
}

Promise.all([
  loadStartupConfig<TemplateAppConfig>('/config.json'),
  loadStartupConfig<Partial<IBrandConfig>>('/brand.config.json').catch(() => DEFAULT_BRAND_CONFIG),
]).then(([config, rawBrand]) => {
  // Empty means the backend is served from the same origin as the app (see nginx.conf).
  config.backendNodeUrl ||= window.location.origin;
  const brand = mergeBrandConfig(rawBrand, config.projectName);

  return bootstrapApplication(AppComponent, {
    providers: [
      { provide: APP_CONFIG, useValue: config },
      { provide: BRAND_CONFIG, useValue: brand },

      { provide: UserService, useExisting: AppUserService },
      {
        provide: DC_PRICING_ADMIN_CONFIG,
        useValue: {
          chargeCurrency: brand.chargeCurrency,
          draftDefaults: { months: 1, priceMXN: 199, priceUSD: 10 },
        },
      },
        {
          provide: DC_ENTITY_ACTION_POLICY,
          useFactory: () => {
            const userService = inject(UserService);
            return (action: IEntityAction) =>
              action.id === 'create' || action.id === 'edit' || action.id === 'delete'
                ? userService.isAdmin()
                : true;
          },
        },

        provideMasterState<IAgentCard>(AGENT_CARDS_STATE_SERVICE, {
          pathTable: 'agent-cards',
          sourceCoreEndPoint: 'api/agent-cards/query',
          userStateEndPoint: 'api/knowledge/learning-experience',
        }),

        provideTranslateService({
          loader: provideTranslateHttpLoader({
            prefix: '/i18n/',
            suffix: '.json',
          }),
          fallbackLang: 'en',
          lang: 'en',
        }),

        provideAppInitializer(() => {
          const httpCore = inject(HttpCoreService);
          httpCore.setConfig({
            primaryUrl: config.backendNodeUrl,
            secondaryUrl: config.backendPythonUrl,
          });
        }),

        // This app has no Firebase: files go through its own backend, which picks where they are stored.
        { provide: STORAGE_PROVIDER_TYPE, useValue: 'BACKEND' },
        { provide: STORAGE_BACKEND_CONFIG, useValue: { path: '/storage', serverPicksProvider: true } },
        // Shared screens still inject these two even without Firebase: they get an empty, signed-out one.
        { provide: AngularFireStorage, useValue: {} },
        { provide: FirebaseAuthService, useValue: { authState$: of(null), tokenId$: of(null) } },

        provideLessonsService(DefaultLessonsService),

        provideAnimationsAsync(),
        provideOptimus({
          theme: {
            preset: MyPreset,
            options: {
              darkModeSelector: '.dark',
            },
          },
        }),
        provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
        provideDcTour({
          voiceStorageKey: 'template.tour.voice',
          voiceByDefault: false,
          silent2dCharacter: true,
          labels: {
            next: 'Siguiente',
            prev: 'Anterior',
            done: 'Terminar',
            skip: 'Saltar',
            progress: '{{current}} de {{total}}',
            sectionTour: 'Recorrido de esta sección',
            thisSection: 'esta sección',
            tabOf: section => `Pestaña de ${section}`,
            generalWithOthers: others => `Recorrido general (también: ${others.join(', ')})`,
          },
        }),
        provideHttpClient(withInterceptors([localJwtAuthInterceptor, paywall402Interceptor])),
        ...provideLocalJwtAuth({
          apiBaseUrl: config.backendNodeUrl,
          googleClientId: config.auth?.googleClientId || '',
          googleTrustNote: config.auth?.googleTrustNote || 'Acceso seguro con tu cuenta Dataclouder',
          loginRoute: '/auth/signin',
          afterLoginRoute: '/page/home',
          withCredentials: true,
        }),
        provideDcAnalytics({
          apiBaseUrl: config.backendNodeUrl,
          appId: config.analytics?.appId || 'startup-template',
          metaPixelId: config.analytics?.metaPixelId,
          googleTagId: config.analytics?.googleTagId,
          autoPageViews: true,
          trackErrors: true,
        }),
        { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
        provideIonicAngular(),
        provideMarkdown(),
        DialogService,
        MessageService,

        provideToastAlert(ToastAlertService),
        provideNotionService(NotionService),
        provideAgentCardService(DefaultAgentCardsService),
        { provide: ROLEPLAY_CHAT_CONFIG, useValue: { enabled: true, judge: true, scorecardLanguage: () => 'español' } },
        { provide: ROLEPLAY_SCORECARD_LABELS, useValue: ROLEPLAY_SCORECARD_LABELS_ES },
        { provide: ROLEPLAY_SCORECARD_PRESENTER, useExisting: SimulationVerdictPresenter },
        { provide: SIMULATION_MINIMAP_LABELS, useValue: SIMULATION_MINIMAP_LABELS_ES },
        { provide: SIMULATION_EDITOR_LABELS, useValue: SIMULATION_EDITOR_LABELS_ES },
        { provide: DC_CONVERSATION_INTERVENTION, useValue: { enabled: false } },

        provideServiceWorker('ngsw-worker.js', {
          enabled: !isDevMode(),
          registrationStrategy: 'registerWhenStable:30000',
        }),
      ],
  });
}).then(app => {
  const router = app.injector.get(Router);
  const ready = () => document.getElementById('loading')?.remove();
  if (router.lastSuccessfulNavigation()) {
    ready();
    return;
  }
  router.events.pipe(
    filter(event => event instanceof NavigationEnd || event instanceof NavigationError),
    take(1),
  ).subscribe(event => event instanceof NavigationEnd ? ready() : startupFailed());
}).catch(() => {
  console.error('Application startup failed. Check runtime configuration and connectivity.');
  startupFailed();
});
