import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { TagModule } from '@openng/optimus-ui/tag';
import { AgentCardUI, IAgentCard } from '@dataclouder/ngx-agent-cards';
import { DcLessonCardComponent, ILesson } from '@dataclouder/ngx-lessons';
import type { HomeFeedData } from '../home-variant.model';

@Component({
  selector: 'app-home-dashboard',
  standalone: true,
  imports: [ButtonModule, CardModule, TagModule, DcLessonCardComponent, AgentCardUI],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .dash-wrap {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      max-width: 72rem;
      margin: 0 auto;
      padding-bottom: 2rem;
    }

    .dash-hero {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1.25rem;
      padding: 1.5rem;
      border-radius: 1.25rem;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: linear-gradient(135deg, color-mix(in srgb, var(--p-primary-color, #6366f1) 12%, var(--p-content-background, #ffffff)), var(--p-content-background, #ffffff));
    }

    .dash-hero-main {
      display: flex;
      align-items: center;
      gap: 1rem;
      min-width: 0;
    }

    .dash-avatar {
      width: 4rem;
      height: 4rem;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid var(--p-primary-color, #6366f1);
      flex: 0 0 auto;
    }

    .dash-kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
      gap: 0.9rem;
    }

    .dash-kpi {
      padding: 1rem 1.15rem;
      border-radius: 1rem;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: var(--p-content-background, #ffffff);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .dash-kpi strong {
      font-size: 1.5rem;
      line-height: 1.1;
    }

    .dash-kpi span {
      font-size: 0.82rem;
      color: var(--p-text-muted-color, #64748b);
    }

    .dash-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
      gap: 1.25rem;
      align-items: start;
    }

    @media (max-width: 900px) {
      .dash-grid {
        grid-template-columns: 1fr;
      }
    }

    .dash-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.85rem;
    }

    .dash-section-head h2 {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 700;
    }

    .lessons-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
      gap: 0.9rem;
    }

    .quick-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
    }
  `,
  template: `
    <div class="dash-wrap">
      <section class="dash-hero">
        <div class="dash-hero-main">
          @if (feed().guideCard?.assets?.image?.url; as avatarUrl) {
            <img [src]="avatarUrl" alt="Guía" class="dash-avatar" />
          }
          <div>
            <p-tag value="Misión del día" icon="pi pi-bolt" />
            <h1 style="margin: 0.4rem 0 0.2rem; font-size: 1.55rem">Hola, {{ feed().userName }}</h1>
            <p style="margin: 0; color: var(--p-text-muted-color, #64748b)">
              Retoma tu avance en {{ feed().brandName }} con una sesión corta de estudio o simulación con IA.
            </p>
          </div>
        </div>

        <div class="quick-actions">
          @if (feed().lessons[0]; as firstLesson) {
            <p-button label="Abrir siguiente lección" icon="pi pi-play" (onClick)="openLesson.emit(firstLesson)" />
          }
          <p-button label="Grafo FSRS-6" icon="pi pi-sitemap" severity="secondary" [outlined]="true" (onClick)="navigate.emit('/page/knowledge')" />
          <p-button label="Recorrido" icon="pi pi-compass" severity="secondary" [text]="true" (onClick)="startTour.emit()" />
        </div>
      </section>

      <section class="dash-kpis">
        <div class="dash-kpi">
          <strong>{{ feed().dueReviewCount }}</strong>
          <span>Pendientes de repaso hoy</span>
        </div>
        <div class="dash-kpi">
          <strong>{{ feed().masteredCount }}</strong>
          <span>Conceptos dominados</span>
        </div>
        <div class="dash-kpi">
          <strong>{{ feed().lessons.length }}</strong>
          <span>Lecciones activas</span>
        </div>
        <div class="dash-kpi">
          <strong>{{ feed().agentCards.length }}</strong>
          <span>Escenarios de práctica IA</span>
        </div>
      </section>

      <section class="dash-grid">
        <div>
          <div class="dash-section-head">
            <h2>Lecciones recomendadas</h2>
            <p-button label="Ver todas" [text]="true" size="small" (onClick)="navigate.emit('/page/lessons')" />
          </div>

          @if (featuredLessons().length > 0) {
            <div class="lessons-grid">
              @for (lesson of featuredLessons(); track lesson.id || lesson._id) {
                <dc-lesson-card
                  [showOptions]="false"
                  [lesson]="lesson"
                  (onAction)="openLesson.emit(lesson)" />
              }
            </div>
          } @else {
            <p-card>
              <p style="margin: 0; color: var(--p-text-muted-color, #64748b)">
                Todavía no hay lecciones cargadas. Explora la sección de Lecciones para comenzar.
              </p>
            </p-card>
          }
        </div>

        <div>
          <div class="dash-section-head">
            <h2>Escenario del día</h2>
            <p-button label="Todos" [text]="true" size="small" (onClick)="navigate.emit('/page/agents')" />
          </div>

          @if (feed().dailyAgentCard; as card) {
            <dc-agent-card-ui [card]="card" (onAction)="openAgent.emit(card)" />
          } @else {
            <p-card>
              <p style="margin: 0 0 0.75rem; color: var(--p-text-muted-color, #64748b)">
                No hay un escenario destacado aún.
              </p>
              <p-button label="Ir a Práctica IA" icon="pi pi-comments" (onClick)="navigate.emit('/page/agents')" />
            </p-card>
          }
        </div>
      </section>
    </div>
  `,
})
export class HomeDashboardComponent {
  public readonly feed = input.required<HomeFeedData>();

  public readonly openLesson = output<ILesson>();
  public readonly openAgent = output<IAgentCard>();
  public readonly navigate = output<string>();
  public readonly startTour = output<void>();

  protected readonly featuredLessons = computed(() => this.feed().lessons.slice(0, 4));
}
