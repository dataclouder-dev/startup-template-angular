import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { IAgentCard } from '@dataclouder/ngx-agent-cards';
import { KnowledgeLearningSystemService } from '@dataclouder/ngx-knowledge';
import { ILesson, LESSONS_TOKEN } from '@dataclouder/ngx-lessons';
import { SectionTourService } from '@dataclouder/ngx-tour';
import { BRAND_CONFIG } from 'src/app/core/brand-config';
import { AgentCardService } from 'src/app/services/agent-card-service';
import { AppUserService } from 'src/app/services/app-user.service';
import { TourGuideService } from 'src/app/services/tour-guide.service';
import { stepsIntro } from './steps-tour-home';
import { ACTIVE_HOME_VARIANT, HOME_VARIANT_OPTIONS, HomeFeedData, HomeVariant } from './home-variant.model';
import { HomeEstacionesComponent } from './variants/home-estaciones.component';
import { HomeDashboardComponent } from './variants/home-dashboard.component';
import { HomeRutaComponent } from './variants/home-ruta.component';

const STORAGE_VARIANT_KEY = 'dc_home_variant';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ButtonModule, HomeEstacionesComponent, HomeDashboardComponent, HomeRutaComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly sectionTourService = inject(SectionTourService);
  private readonly tourGuide = inject(TourGuideService);
  private readonly lessonsService = inject(LESSONS_TOKEN);
  private readonly agentCardService = inject(AgentCardService);
  private readonly knowledgeService = inject(KnowledgeLearningSystemService);
  private readonly userService = inject(AppUserService);
  private readonly brand = inject(BRAND_CONFIG);

  public readonly variantOptions = HOME_VARIANT_OPTIONS;
  public readonly activeVariant = signal<HomeVariant>(this.resolveInitialVariant());
  public readonly showVariantSwitcher = computed(
    () => this.brand.showHomeVariantSwitcher !== false || this.userService.isAdmin(),
  );

  private readonly agentCards = signal<IAgentCard[]>([]);
  private readonly dailyAgentCard = signal<IAgentCard | null>(null);
  private readonly lessons = signal<ILesson[]>([]);
  private readonly dueReviewCount = signal<number>(0);
  private readonly masteredCount = signal<number>(0);
  private readonly totalTracked = signal<number>(0);
  private readonly loading = signal<boolean>(true);

  public readonly feed = computed<HomeFeedData>(() => {
    const user = this.userService.user();
    const rawName = user?.personalData?.emotionalName?.trim() || user?.personalData?.firstname || user?.email?.split('@')[0] || 'Estudiante';
    return {
      userName: rawName,
      brandName: this.brand.brandName,
      guideCard: this.tourGuide.guideCard(),
      dailyAgentCard: this.dailyAgentCard(),
      agentCards: this.agentCards(),
      lessons: this.lessons(),
      dueReviewCount: this.dueReviewCount(),
      masteredCount: this.masteredCount(),
      totalTracked: this.totalTracked(),
      loading: this.loading(),
    };
  });

  public async ngOnInit(): Promise<void> {
    this.sectionTourService.registerTour({ title: 'Inicio', steps: stepsIntro }, this.destroyRef);
    this.sectionTourService.registerSession(
      () => ({
        onComplete: () => {
          try {
            localStorage.setItem('dc_tour_home_completed', '1');
          } catch {
            // Ignore private-mode errors
          }
        },
      }),
      this.destroyRef,
    );

    await this.loadFeed();

    try {
      if (sessionStorage.getItem('dc_start_home_tour') === '1') {
        sessionStorage.removeItem('dc_start_home_tour');
        setTimeout(() => void this.sectionTourService.start(), 450);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private async loadFeed(): Promise<void> {
    this.loading.set(true);
    try {
      const [agentsResult, lessonsResult, progressResult, queueResult] = await Promise.all([
        this.agentCardService.getRandomAgentCard().catch(() => [] as IAgentCard[]),
        this.lessonsService.getLessons({}).catch(() => ({ rows: [] as ILesson[] })),
        this.knowledgeService.getCategoryProgress({ limit: 200 }).catch(() => null),
        this.knowledgeService.getReviewQueue({ limit: 50 }).catch(() => null),
        this.tourGuide.ensureLoaded().catch(() => null),
      ]);

      const cards = Array.isArray(agentsResult) ? agentsResult : [];
      this.agentCards.set(cards);
      this.dailyAgentCard.set(cards[0] ?? null);
      this.lessons.set(lessonsResult?.rows ?? []);

      if (progressResult) {
        this.masteredCount.set(progressResult.masteredCount ?? 0);
        this.totalTracked.set(progressResult.totalTracked ?? 0);
      }
      if (queueResult) {
        this.dueReviewCount.set(queueResult.dueCount ?? queueResult.items?.length ?? 0);
      }
    } finally {
      this.loading.set(false);
    }
  }

  private resolveInitialVariant(): HomeVariant {
    try {
      const saved = localStorage.getItem(STORAGE_VARIANT_KEY);
      if (saved === 'estaciones' || saved === 'dashboard' || saved === 'ruta') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return this.brand.homeVariant ?? ACTIVE_HOME_VARIANT;
  }

  public selectVariant(variant: HomeVariant): void {
    this.activeVariant.set(variant);
    try {
      localStorage.setItem(STORAGE_VARIANT_KEY, variant);
    } catch {
      // Ignore storage errors
    }
  }

  public startTour(): void {
    void this.sectionTourService.start();
  }

  public openLesson(lesson: ILesson): void {
    const id = lesson._id || lesson.id;
    if (id) {
      void this.router.navigate(['/page/lessons/details', id]);
    } else {
      void this.router.navigate(['/page/lessons']);
    }
  }

  public openAgent(card: IAgentCard): void {
    const id = card._id || card.id;
    if (id) {
      void this.router.navigate(['/page/stack/conversation-details', id]);
    } else {
      void this.router.navigate(['/page/agents']);
    }
  }

  public navigateTo(path: string): void {
    void this.router.navigate([path]);
  }
}
