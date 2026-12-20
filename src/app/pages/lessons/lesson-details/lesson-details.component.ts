import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TagModule } from '@openng/optimus-ui/tag';
import { TooltipModule } from '@openng/optimus-ui/tooltip';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { DCDetailsBarComponent } from '@dataclouder/ngx-core';
import { ILearningUserState, KnowledgeLearningSystemService } from '@dataclouder/ngx-knowledge';
import {
  DCLessonRendererComponent,
  ILesson,
  ILessonCompletion,
  ILessonsSettings,
  LESSON_STUDY_BOOK_OPTIONS,
  LESSONS_TOKEN,
  StudyBookOptions,
  getLessonScope,
} from '@dataclouder/ngx-lessons';
import { BRAND_CONFIG } from 'src/app/core/brand-config';

type LessonProgressEntry = ILearningUserState & {
  objectives?: Record<string, { met: boolean; score: number | null; metAt?: string }>;
  activitiesProgress?: { answered: number; passed: number; total: number; lastActivityId?: string };
};

@Component({
  selector: 'app-lesson-details',
  templateUrl: './lesson-details.component.html',
  styleUrls: ['./lesson-details.component.scss'],
  standalone: true,
  imports: [DCLessonRendererComponent, RouterLink, ButtonModule, TagModule, TooltipModule, DCDetailsBarComponent],
  host: { '[class.is-book]': 'isStudyBook()' },
  providers: [
    {
      provide: LESSON_STUDY_BOOK_OPTIONS,
      useValue: {
        appearance: 'notebook',
        layout: 'fill',
        closingPage: true,
        swipe: true,
      } satisfies Partial<StudyBookOptions>,
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonDetailsComponent {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly lessonService = inject(LESSONS_TOKEN);
  private readonly knowledge = inject(KnowledgeLearningSystemService);
  private readonly analytics = inject(DcAnalyticsService);
  private readonly brand = inject(BRAND_CONFIG);

  public readonly lesson = signal<ILesson | null>(null);
  public readonly savedProgress = signal<LessonProgressEntry | null>(null);
  public readonly loading = signal<boolean>(true);

  public readonly lessonId = toSignal(this.activatedRoute.paramMap.pipe(map(p => p.get('id') ?? '')), { initialValue: '' });
  public readonly initialPage = toSignal(this.activatedRoute.queryParamMap.pipe(map(q => stepToIndex(q.get('step')))));
  public readonly isStudyBook = computed(() => {
    const current = this.lesson() as (ILesson & { presentationMode?: string }) | null;
    return current?.format === 'markdown' && current.presentationMode !== 'article';
  });

  public readonly settings: ILessonsSettings = {
    additionalPrompt: this.brand.tutor.additionalPrompt,
    instructionsPrompt: this.brand.tutor.instructionsPrompt,
  };

  public readonly statusBadge = computed(() => {
    const entry = this.savedProgress();
    if (!entry) return null;

    const lessonObjCount = this.lesson()?.pedagogy?.objectives?.length ?? 0;
    const lessonActCount = this.lesson()?.pedagogy?.activities?.length ?? 0;
    const objEntries = Object.values(entry.objectives ?? {});
    const met = objEntries.filter(o => o?.met).length;
    const totalObj = Math.max(lessonObjCount, objEntries.length);

    const answered = entry.activitiesProgress?.answered ?? entry.stats?.totalReviews ?? 0;
    const totalAct = Math.max(lessonActCount, entry.activitiesProgress?.total ?? 0, answered);

    const completed =
      entry.learningExperience?.goalCompleted === true ||
      (entry.status as string) === 'passed' ||
      (entry.status as string) === 'learned' ||
      (totalObj > 0 && met === totalObj);

    if (completed) {
      const score = typeof entry.learningExperience?.score === 'number' ? ` · ${entry.learningExperience.score}%` : '';
      return { severity: 'success' as const, icon: 'pi pi-check-circle', label: `Lección completada${score}` };
    }

    const isHalfway = (entry.status as string) === 'learning' || (totalAct > 0 && answered < totalAct);
    if (isHalfway) {
      const detail = totalAct > 0 ? ` · ${answered}/${totalAct} ejercicios` : '';
      return { severity: 'warn' as const, icon: 'pi pi-bolt', label: `En progreso${detail}` };
    }

    const detail = totalObj > 0 ? ` (${met}/${totalObj} objetivos)` : '';
    return { severity: 'info' as const, icon: 'pi pi-clock', label: `En práctica${detail}` };
  });

  constructor() {
    effect(() => {
      const id = this.lessonId();
      if (!id) return;
      untracked(async () => {
        this.loading.set(true);
        this.analytics.track('lesson_start', { lessonId: id });
        try {
          const loadedLesson = await this.lessonService.getLesson(id);
          this.lesson.set(loadedLesson ?? null);
          if (loadedLesson) {
            const scope = `${getLessonScope(loadedLesson) ?? this.brand.knowledgeScope ?? 'academy'}.lessons`;
            const progressMap = await this.knowledge
              .getKnowledgeState('api/knowledge/learning-experience', scope)
              .catch(() => ({}));
            this.savedProgress.set(((progressMap ?? {}) as Record<string, LessonProgressEntry>)[id] ?? null);
          }
        } finally {
          this.loading.set(false);
        }
      });
    });
  }

  public onLessonGraded(completion: ILessonCompletion): void {
    const scope = `${getLessonScope(this.lesson()) ?? this.brand.knowledgeScope ?? 'academy'}.lessons`;
    const objectivesMap: Record<string, { met: boolean; score: number | null }> = {};
    for (const obj of completion.objectives ?? []) {
      objectivesMap[obj.objectiveId] = { met: obj.met || obj.metBefore, score: obj.score };
    }
    this.savedProgress.set({
      ...(this.savedProgress() ?? {
        id: completion.id,
        learningType: 'learningExperience',
        path: `${scope}.${completion.id}`,
      }),
      status: completion.status as any,
      learningExperience: { score: completion.score, goalCompleted: completion.goalCompleted },
      ...(Object.keys(objectivesMap).length ? { objectives: objectivesMap } : {}),
    });
    this.analytics.track('lesson_completed', {
      lessonId: completion.id,
      score: completion.score,
      passed: completion.passed || completion.goalCompleted,
    });
  }

  public onLessonFinished(): void {
    void this.router.navigate(['/page/lessons']);
  }

  public onPageChange(index: number): void {
    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { step: index + 1 },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}

function stepToIndex(step: string | null): number | undefined {
  const page = Number(step);
  return Number.isInteger(page) && page >= 1 ? page - 1 : undefined;
}
