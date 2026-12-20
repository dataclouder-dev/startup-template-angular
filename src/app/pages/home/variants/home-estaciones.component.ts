import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TagModule } from '@openng/optimus-ui/tag';
import { AgentCardUI, IAgentCard } from '@dataclouder/ngx-agent-cards';
import { DcStationDirective, DcStationMeta, DcStoryHomeComponent } from '@dataclouder/ngx-core';
import { DcLessonCardComponent, ILesson } from '@dataclouder/ngx-lessons';
import type { HomeFeedData } from '../home-variant.model';

@Component({
  selector: 'app-home-estaciones',
  standalone: true,
  imports: [ButtonModule, TagModule, DcStoryHomeComponent, DcStationDirective, DcLessonCardComponent, AgentCardUI],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      block-size: calc(100dvh - 11.5rem);
      min-block-size: 32rem;
      border-radius: 1.25rem;
      overflow: hidden;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: var(--p-content-background, #ffffff);
    }

    .station-panel {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
      gap: 0.85rem;
    }

    .kpi-card {
      padding: 1rem 1.1rem;
      border-radius: 1rem;
      background: var(--p-content-background, #ffffff);
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .kpi-value {
      font-size: 1.6rem;
      font-weight: 800;
      line-height: 1.1;
      color: var(--p-text-color, #0f172a);
    }

    .kpi-label {
      font-size: 0.8rem;
      color: var(--p-text-muted-color, #64748b);
    }

    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      align-items: center;
    }

    .lessons-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
      gap: 1rem;
    }

    .agent-stage {
      display: grid;
      grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
      gap: 1.25rem;
      align-items: center;
    }

    @media (max-width: 760px) {
      .agent-stage {
        grid-template-columns: 1fr;
      }
    }

    .empty-box {
      padding: 1.5rem;
      border-radius: 1rem;
      border: 1px dashed var(--p-content-border-color, #cbd5e1);
      text-align: center;
      color: var(--p-text-muted-color, #64748b);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
    }
  `,
  template: `
    <dc-story-home [stations]="stations()" [details]="details()" navAriaLabel="Estaciones de tu inicio">
      <ng-template dcStation="mision">
        <div class="station-panel">
          <div class="kpi-grid">
            <div class="kpi-card">
              <span class="kpi-value">{{ feed().dueReviewCount }}</span>
              <span class="kpi-label">Repasos pendientes hoy</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-value">{{ feed().masteredCount }}</span>
              <span class="kpi-label">Conceptos dominados</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-value">{{ feed().lessons.length }}</span>
              <span class="kpi-label">Lecciones disponibles</span>
            </div>
          </div>

          <div class="actions-row">
            @if (feed().lessons[0]; as firstLesson) {
              <p-button
                label="Continuar lección"
                icon="pi pi-book"
                (onClick)="openLesson.emit(firstLesson)" />
            } @else {
              <p-button
                label="Explorar lecciones"
                icon="pi pi-book"
                (onClick)="navigate.emit('/page/lessons')" />
            }

            <p-button
              label="Practicar con IA"
              icon="pi pi-comments"
              severity="secondary"
              [outlined]="true"
              (onClick)="navigate.emit('/page/agents')" />

            <p-button
              label="Mi grafo FSRS-6"
              icon="pi pi-sitemap"
              severity="secondary"
              [text]="true"
              (onClick)="navigate.emit('/page/knowledge')" />
          </div>
        </div>
      </ng-template>

      <ng-template dcStation="lecciones">
        <div class="station-panel">
          @if (featuredLessons().length > 0) {
            <div class="lessons-grid">
              @for (lesson of featuredLessons(); track lesson.id || lesson._id) {
                <dc-lesson-card
                  [showOptions]="false"
                  [lesson]="lesson"
                  (onAction)="openLesson.emit(lesson)" />
              }
            </div>
            <div class="actions-row">
              <p-button
                label="Ver catálogo completo"
                icon="pi pi-arrow-right"
                iconPos="right"
                severity="secondary"
                [outlined]="true"
                (onClick)="navigate.emit('/page/lessons')" />
            </div>
          } @else {
            <div class="empty-box">
              <i class="pi pi-book" style="font-size: 1.75rem"></i>
              <p style="margin: 0">Aún no hay lecciones publicadas en este espacio.</p>
              <p-button label="Ir a Lecciones" icon="pi pi-arrow-right" (onClick)="navigate.emit('/page/lessons')" />
            </div>
          }
        </div>
      </ng-template>

      <ng-template dcStation="practica">
        <div class="station-panel">
          @if (feed().dailyAgentCard; as card) {
            <div class="agent-stage">
              <dc-agent-card-ui [card]="card" (onAction)="openAgent.emit(card)" />
              <div class="station-panel">
                <p-tag value="Escenario recomendado hoy" icon="pi pi-sparkles" severity="info" />
                <h3 style="margin: 0; font-size: 1.25rem">{{ card.name || 'Práctica conversacional' }}</h3>
                <p style="margin: 0; color: var(--p-text-muted-color, #64748b); line-height: 1.5">
                  {{ card.description || 'Entrena una conversación realista con retroalimentación inmediata.' }}
                </p>
                <div class="actions-row">
                  <p-button label="Iniciar simulación" icon="pi pi-play" (onClick)="openAgent.emit(card)" />
                  <p-button
                    label="Ver todos los escenarios"
                    severity="secondary"
                    [outlined]="true"
                    (onClick)="navigate.emit('/page/agents')" />
                </div>
              </div>
            </div>
          } @else {
            <div class="empty-box">
              <i class="pi pi-comments" style="font-size: 1.75rem"></i>
              <p style="margin: 0">Explora las tarjetas de conversación para practicar en tiempo real con IA.</p>
              <p-button label="Abrir Práctica IA" icon="pi pi-comments" (onClick)="navigate.emit('/page/agents')" />
            </div>
          }
        </div>
      </ng-template>
    </dc-story-home>
  `,
})
export class HomeEstacionesComponent {
  public readonly feed = input.required<HomeFeedData>();

  public readonly openLesson = output<ILesson>();
  public readonly openAgent = output<IAgentCard>();
  public readonly navigate = output<string>();
  public readonly startTour = output<void>();

  protected readonly featuredLessons = computed(() => this.feed().lessons.slice(0, 3));

  protected readonly stations = computed<readonly DcStationMeta[]>(() => {
    const data = this.feed();
    const presenterImage = data.guideCard?.assets?.image?.url || undefined;
    return [
      {
        id: 'mision',
        title: 'Misión de hoy',
        headline: `Hola, ${data.userName}. Tu avance en ${data.brandName}`,
        icon: 'pi pi-bolt',
        accentColor: '#7c3aed',
        presenterImage,
        scrollHint: 'Desliza para ver tus lecciones',
      },
      {
        id: 'lecciones',
        title: 'Study Book',
        headline: 'Próximas lecciones interactivas',
        icon: 'pi pi-book',
        accentColor: '#0ea5e9',
        presenterImage,
      },
      {
        id: 'practica',
        title: 'Práctica IA',
        headline: 'Simula una situación real hoy',
        icon: 'pi pi-comments',
        accentColor: '#10b981',
        presenterImage,
      },
    ];
  });

  protected readonly details = computed<Partial<Record<string, string>>>(() => {
    const data = this.feed();
    return {
      mision:
        data.dueReviewCount > 0
          ? `Tienes ${data.dueReviewCount} concepto(s) listos para repasar en tu grafo FSRS-6.`
          : 'Dedica 5 minutos a una lección o simulación para construir tu hábito diario.',
      lecciones:
        data.lessons.length > 0
          ? 'Abre cualquier tarjeta en modo Cuaderno interactivo con ejercicios y tutor IA.'
          : 'Crea o publica tu primera lección para mostrarla aquí.',
      practica: 'Pon en práctica lo aprendido hablando o escribiendo con un personaje IA.',
    };
  });
}
