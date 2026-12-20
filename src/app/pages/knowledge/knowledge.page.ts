import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { TagModule } from '@openng/optimus-ui/tag';
import {
  CategoryProgressSummary,
  ConceptStatus,
  KnowledgeGraphComponent,
  KnowledgeLearningSystemService,
  ReviewQueue,
  ReviewQueueItem,
  StateCoreData,
} from '@dataclouder/ngx-knowledge';
import { BRAND_CONFIG } from 'src/app/core/brand-config';

@Component({
  selector: 'app-knowledge-page',
  standalone: true,
  imports: [DecimalPipe, RouterLink, ButtonModule, CardModule, TagModule, KnowledgeGraphComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .knowledge-wrap {
      max-width: 72rem;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 1.4rem;
      padding-bottom: 2.5rem;
    }

    .knowledge-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
    }

    .knowledge-head h1 {
      margin: 0 0 0.25rem;
      font-size: 1.55rem;
    }

    .knowledge-head p {
      margin: 0;
      color: var(--p-text-muted-color, #64748b);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
      gap: 0.9rem;
    }

    .kpi-card {
      padding: 1rem 1.15rem;
      border-radius: 1rem;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: var(--p-content-background, #ffffff);
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .kpi-card strong {
      font-size: 1.55rem;
      line-height: 1.1;
    }

    .kpi-card span {
      font-size: 0.82rem;
      color: var(--p-text-muted-color, #64748b);
    }

    .graph-shell {
      border-radius: 1.15rem;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: var(--p-content-background, #ffffff);
      padding: 1rem;
      min-height: 24rem;
    }

    .queue-list {
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
    }

    .queue-item {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.85rem 1rem;
      border-radius: 0.9rem;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: var(--p-content-background, #ffffff);
    }

    .queue-item-meta {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      min-width: 0;
    }

    .queue-item-actions {
      display: flex;
      gap: 0.45rem;
    }

    .empty-state {
      text-align: center;
      padding: 2.5rem 1.25rem;
      color: var(--p-text-muted-color, #64748b);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.85rem;
    }
  `,
  template: `
    <div class="knowledge-wrap">
      <header class="knowledge-head">
        <div>
          <h1>Mi Grafo de Conocimiento</h1>
          <p>Seguimiento de retención FSRS-6 en {{ brand.brandName }}. Haz clic en cualquier nodo para ver su estado.</p>
        </div>
        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap">
          <p-button label="Actualizar" icon="pi pi-refresh" severity="secondary" [outlined]="true" [loading]="loading()" (onClick)="load()" />
          <p-button label="Ir a Lecciones" icon="pi pi-book" routerLink="/page/lessons" />
        </div>
      </header>

      <section class="kpi-grid">
        <div class="kpi-card">
          <strong>{{ summary()?.totalTracked ?? 0 }}</strong>
          <span>Conceptos registrados</span>
        </div>
        <div class="kpi-card">
          <strong>{{ summary()?.masteredCount ?? 0 }}</strong>
          <span>Dominados</span>
        </div>
        <div class="kpi-card">
          <strong>{{ summary()?.learningCount ?? 0 }}</strong>
          <span>En práctica</span>
        </div>
        <div class="kpi-card">
          <strong>{{ reviewQueue()?.dueCount ?? summary()?.dueCount ?? 0 }}</strong>
          <span>Pendientes de repaso</span>
        </div>
        <div class="kpi-card">
          <strong>{{ ((summary()?.averageRetrievability ?? 0) * 100) | number: '1.0-0' }}%</strong>
          <span>Retención promedio</span>
        </div>
      </section>

      <section class="graph-shell">
        @if (hasNodes()) {
          <ngx-knowledge-graph [stateCoreData]="graphStateData()" />
        } @else {
          <div class="empty-state">
            <i class="pi pi-sitemap" style="font-size: 2rem"></i>
            <p style="margin: 0; max-width: 34rem">
              Aún no hay conceptos registrados en tu grafo. Completa una lección en formato Study Book o practica con IA para ver cómo crece tu mapa de dominio.
            </p>
            <div style="display: flex; gap: 0.65rem; flex-wrap: wrap">
              <p-button label="Explorar lecciones" icon="pi pi-book" routerLink="/page/lessons" />
              <p-button label="Práctica con IA" icon="pi pi-comments" severity="secondary" [outlined]="true" routerLink="/page/agents" />
            </div>
          </div>
        }
      </section>

      @if (dueItems().length > 0) {
        <section>
          <h2 style="margin: 0 0 0.75rem; font-size: 1.15rem">Cola de repaso sugerida</h2>
          <div class="queue-list">
            @for (item of dueItems(); track item.conceptKey) {
              <div class="queue-item">
                <div class="queue-item-meta">
                  <strong>{{ item.label }}</strong>
                  <span style="font-size: 0.8rem; color: var(--p-text-muted-color, #64748b)">
                    Retención {{ (item.retrievability * 100) | number: '1.0-0' }}% · Estabilidad {{ item.stability | number: '1.1-1' }} días · {{ item.phase }}
                  </span>
                </div>
                <div class="queue-item-actions">
                  <p-tag [value]="item.categoryId || item.domain || item.kind" severity="secondary" />
                  <p-button
                    label="Lo recuerdo"
                    icon="pi pi-check"
                    size="small"
                    severity="success"
                    [outlined]="true"
                    [disabled]="busyKey() === item.conceptKey"
                    (onClick)="recordReview(item, true)" />
                  <p-button
                    label="Repasar"
                    icon="pi pi-replay"
                    size="small"
                    severity="warn"
                    [outlined]="true"
                    [disabled]="busyKey() === item.conceptKey"
                    (onClick)="recordReview(item, false)" />
                </div>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class KnowledgePage implements OnInit {
  private readonly knowledge = inject(KnowledgeLearningSystemService);
  public readonly brand = inject(BRAND_CONFIG);

  public readonly loading = signal<boolean>(true);
  public readonly busyKey = signal<string | null>(null);
  public readonly summary = signal<CategoryProgressSummary | null>(null);
  public readonly reviewQueue = signal<ReviewQueue | null>(null);

  public readonly dueItems = computed<ReviewQueueItem[]>(() => (this.reviewQueue()?.items ?? []).slice(0, 10));

  public readonly graphStateData = computed<Record<string, StateCoreData<any>>>(() => {
    const items = this.summary()?.items ?? [];
    const result: Record<string, StateCoreData<any>> = {};
    for (const item of items) {
      const progress = Math.round((item.retrievability ?? 0) * 100);
      const status =
        item.phase === 'review' && item.retrievability >= 0.7
          ? ConceptStatus.Learned
          : item.reps > 0
            ? ConceptStatus.Learning
            : ConceptStatus.NotSelected;
      result[item.conceptKey] = {
        core: {
          id: item.conceptKey,
          word: item.label || item.conceptKey,
          domain: item.domain,
          categoryId: item.categoryId,
        },
        state: {
          id: item.conceptKey,
          learningType: 'concept',
          path: item.conceptKey,
          status,
          stats: {
            progress,
            totalReviews: item.reps,
            successCount: Math.max(0, item.reps - item.lapses),
            failedCount: item.lapses,
            totalTimeSpent: 0,
          },
        },
      };
    }
    return result;
  });

  public readonly hasNodes = computed(() => Object.keys(this.graphStateData()).length > 0);

  public async ngOnInit(): Promise<void> {
    await this.load();
  }

  public async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [progress, queue] = await Promise.all([
        this.knowledge.getCategoryProgress({ limit: 300 }).catch(() => null),
        this.knowledge.getReviewQueue({ limit: 50 }).catch(() => null),
      ]);
      this.summary.set(progress);
      this.reviewQueue.set(queue);
    } finally {
      this.loading.set(false);
    }
  }

  public async recordReview(item: ReviewQueueItem, success: boolean): Promise<void> {
    this.busyKey.set(item.conceptKey);
    try {
      await this.knowledge.recordLearningEvent({
        source: 'lessons',
        activity: 'knowledgeReview',
        domain: item.domain || this.brand.knowledgeScope || 'academy',
        categoryId: item.categoryId,
        conceptKeys: [item.conceptKey],
        score: success ? 1 : 0,
        success,
        ...(success ? {} : { reason: 'incorrect' }),
      });
      await this.load();
    } finally {
      this.busyKey.set(null);
    }
  }
}
