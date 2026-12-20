import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  ActionSheetController,
  IonApp,
  IonAvatar,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonMenuToggle,
  IonNote,
  IonRouterLink,
  IonSplitPane,
  IonTabBar,
  IonTabButton,
  IonTitle,
  IonToolbar,
  MenuController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  bookOutline,
  bookSharp,
  cardOutline,
  cardSharp,
  chatbubbleEllipses,
  chatbubbleEllipsesOutline,
  chatbubbleEllipsesSharp,
  close,
  codeWorkingOutline,
  codeWorkingSharp,
  colorPaletteOutline,
  colorPaletteSharp,
  compassOutline,
  flaskOutline,
  flaskSharp,
  gitNetworkOutline,
  gitNetworkSharp,
  gameController,
  gameControllerOutline,
  gameControllerSharp,
  home,
  homeOutline,
  homeSharp,
  imagesOutline,
  imagesSharp,
  menu,
  menuOutline,
  peopleOutline,
  peopleSharp,
  personOutline,
  personSharp,
  pricetagOutline,
  pricetagSharp,
  receiptOutline,
  receiptSharp,
  sparklesOutline,
  sparklesSharp,
} from 'ionicons/icons';
import { ToggleButtonModule } from '@openng/optimus-ui/togglebutton';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { LocalJwtAuthService, PlanIconPipe } from '@dataclouder/ngx-auth';
import { APP_CONFIG } from '@dataclouder/ngx-core';
import { AppPricing, PaywallDialogComponent } from '@dataclouder/ngx-payment';
import { SectionTourService, TourStageComponent } from '@dataclouder/ngx-tour';
import { BRAND_CONFIG } from 'src/app/core/brand-config';
import { AppUserService } from 'src/app/services/app-user.service';
import { TourGuideService } from 'src/app/services/tour-guide.service';
import { PwaInstallComponent } from '../components/pwa-install/pwa-install.component';

@Component({
  selector: 'app-ionic-layout',
  templateUrl: './ionic-layout.component.html',
  styleUrl: './ionic-layout.component.css',
  standalone: true,
  imports: [
    IonAvatar,
    IonFooter,
    IonButton,
    IonTabButton,
    IonTabBar,
    RouterOutlet,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonHeader,
    RouterLink,
    RouterLinkActive,
    IonApp,
    IonSplitPane,
    IonMenu,
    IonContent,
    IonList,
    IonListHeader,
    IonNote,
    IonMenuToggle,
    IonItem,
    IonIcon,
    IonLabel,
    IonRouterLink,
    ToggleButtonModule,
    FormsModule,
    PwaInstallComponent,
    PaywallDialogComponent,
    TourStageComponent,
    ToggleSwitchModule,
    PlanIconPipe,
  ],
})
export class IonicLayoutComponent implements OnInit {
  private readonly localJwtAuthService = inject(LocalJwtAuthService);
  private readonly router = inject(Router);
  private readonly actionSheetController = inject(ActionSheetController);
  private readonly menuController = inject(MenuController);
  private readonly config = inject(APP_CONFIG);
  private readonly tourGuide = inject(TourGuideService);
  public readonly sectionTour = inject(SectionTourService);
  public readonly analytics = inject(DcAnalyticsService);
  public readonly brand = inject(BRAND_CONFIG);
  public readonly userService = inject(AppUserService);

  public readonly envName = this.config.envName;
  public readonly projectName = this.brand.brandName;
  public readonly version = this.config.version;
  public menuVisible = true;

  public readonly appPages = [
    { title: 'Inicio', url: '/page/home', icon: 'home' },
    { title: 'Lecciones', url: '/page/lessons', icon: 'book' },
    { title: 'Simulaciones', url: '/page/simulations', icon: 'game-controller' },
    { title: 'Práctica IA', url: '/page/agents', icon: 'chatbubble-ellipses' },
    { title: 'Conocimiento', url: '/page/knowledge', icon: 'git-network' },
    { title: 'Suscripción', url: '/page/billing', icon: 'card' },
    { title: 'Perfil', url: '/page/stack/profile', icon: 'person' },
  ];

  public readonly adminPages = [
    { title: 'Planes y Precios', url: '/page/admin/pricing', icon: 'pricetag' },
    { title: 'Embudo y Campañas', url: '/page/admin/analytics', icon: 'sparkles' },
    { title: 'Escenarios', url: '/page/scene-cards', icon: 'images' },
    { title: 'Usuarios', url: '/page/admin/users', icon: 'people' },
    { title: 'Reglas de Agentes', url: '/page/admin/agent-rules', icon: 'receipt' },
    { title: 'Generics', url: '/page/generics', icon: 'code-working' },
    { title: 'Test', url: '/page/test', icon: 'flask' },
    { title: 'AI Playground', url: '/page/ai-playground', icon: 'sparkles' },
    { title: 'Design System', url: '/design-system', icon: 'color-palette' },
  ];

  public isDarkMode = false;

  constructor() {
    addIcons({
      home,
      homeOutline,
      homeSharp,
      bookOutline,
      bookSharp,
      chatbubbleEllipses,
      chatbubbleEllipsesOutline,
      chatbubbleEllipsesSharp,
      cardOutline,
      cardSharp,
      personOutline,
      personSharp,
      pricetagOutline,
      pricetagSharp,
      peopleOutline,
      peopleSharp,
      receiptOutline,
      receiptSharp,
      codeWorkingOutline,
      codeWorkingSharp,
      flaskOutline,
      flaskSharp,
      gitNetworkOutline,
      gitNetworkSharp,
      gameController,
      gameControllerOutline,
      gameControllerSharp,
      imagesOutline,
      imagesSharp,
      sparklesOutline,
      sparklesSharp,
      colorPaletteOutline,
      colorPaletteSharp,
      compassOutline,
      menu,
      menuOutline,
      close,
    });

    this.isDarkMode = localStorage.getItem('darkMode') === 'true';
    this.initializeDarkMode();
  }

  public ngOnInit(): void {
    void this.tourGuide.ensureLoaded();
  }

  public async logout(): Promise<void> {
    this.userService.clearUser();
    await this.localJwtAuthService.logout(false);
    await this.router.navigateByUrl('/');
  }

  public navigateTo(path: string): void {
    void this.router.navigate([path]);
  }

  public async openActionSheet(): Promise<void> {
    const actionSheet = await this.actionSheetController.create({
      buttons: [
        {
          text: 'Ir al perfil',
          icon: 'person-outline',
          handler: () => {
            void this.router.navigate(['/page/stack/profile']);
          },
        },
        {
          text: 'Suscripción',
          icon: 'card-outline',
          handler: () => {
            void this.router.navigate(['/page/billing']);
          },
        },
        {
          text: 'Cerrar sesión',
          role: 'destructive',
          icon: 'close',
          handler: () => {
            void this.logout();
          },
        },
      ],
    });
    await actionSheet.present();
  }

  public goToStack(path = '/page/stack/profile'): void {
    void this.router.navigate([path]);
  }

  public toggleDarkMode(): void {
    document.documentElement.classList.toggle('ion-palette-dark', this.isDarkMode);
    document.body.classList.toggle('dark', this.isDarkMode);
    localStorage.setItem('darkMode', this.isDarkMode.toString());
  }

  private initializeDarkMode(): void {
    document.documentElement.classList.toggle('ion-palette-dark', this.isDarkMode);
    document.body.classList.toggle('dark', this.isDarkMode);
  }

  public toggleMenu(): void {
    this.menuVisible = !this.menuVisible;
    if (window.innerWidth > 992) {
      void this.menuController.enable(this.menuVisible);
    } else {
      void this.menuController.toggle();
    }
  }

  public onPaywallPlanSelected(plan: AppPricing): void {
    const amount = this.brand.chargeCurrency === 'usd' ? Number(plan.priceUSD) || 0 : Number(plan.priceMXN) || 0;
    this.analytics.track('checkout_start', {
      source: 'paywall_dialog',
      planId: plan.id || String(plan.months),
      months: plan.months,
      value: amount,
      currency: this.brand.chargeCurrency.toUpperCase(),
    });
  }

  public onPaywallPromoRedeemed(): void {
    this.analytics.consumePendingPromoCode();
    this.analytics.track('promo_redeemed', { source: 'paywall_dialog' });
  }
}
