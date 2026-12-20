import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ProgressBarModule } from '@openng/optimus-ui/progressbar';
import { TagModule } from '@openng/optimus-ui/tag';
import type { IAgentCard } from '@dataclouder/ngx-agent-cards';
import type { ILesson } from '@dataclouder/ngx-lessons';
import type { HomeFeedData } from '../home-variant.model';

@Component({
  selector: 'app-home-ruta',
  standalone: true,
  imports: [ButtonModule, ProgressBarModule, TagModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .ruta-wrap {
      max-width: 52rem;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      padding-bottom: 2.5rem;
    }

    .ruta-header {
      padding: 1.4rem 1.5rem;
      border-radius: 1.25rem;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: var(--p-content-background, #ffffff);
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .ruta-header-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
    }

    .ruta-track {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding-left: 2.6rem;

      &::before {
        content: '';
        position: absolute;
        left: 1.05rem;
        top: 1.25rem;
        bottom: 1.25rem;
        width: 3px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--p-primary-color, #6366f1) 28%, var(--p-content-border-color, #e2e8f0));
      }
    }

    .ruta-node {
      position: relative;
      padding: 1.15rem 1.25rem;
      border-radius: 1rem;
      border: 1px solid var(--p-content-border-color, #e2e8f0);
      background: var(--p-content-background, #ffffff);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.9rem;
    }

    .ruta-badge {
      position: absolute;
      left: -2.6rem;
      top: 50%;
      transform: translateY(-50%);
      width: 2.15rem;
      height: 2.15rem;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 0.82rem;
      background: var(--p-primary-color, #6366f1);
      color: var(--p-primary-contrast-color, #ffffff);
      box-shadow: 0 0 0 4px var(--p-surface-ground, #f8fafc);
    }

    .ruta-node.is-checkpoint .ruta-badge {
      background: #10b981;
    }

    .ruta-info {
      min-width: 0;
      flex: 1 1 16rem;
    }

    .ruta-info h3 {
      margin: 0 0 0.25rem;
      font-size: 1.02rem;
      font-weight: 700;
    }

    .ruta-info p {
      margin: 0;
      font-size: 0.85rem;
      color: var(--p-text-muted-color, #64748b);
    }
  `,
  template: `
    <div class="ruta-wrap">
      <header class="ruta-header">
        <div class="ruta-header-top">
          <div>
            <p-tag value="Ruta de dominio · Study Book + FSRS-6" icon="pi pi-map" />
            <h1 style="margin: 0.45rem 0 0.15rem; font-size: 1.45rem">Tu camino en {{ feed().brandName }}</h1>
            <p style="margin: 0; font-size: 0.9rem; color: var(--p-text-muted-color, #64748b)">
              {{ feed().masteredCount }} de {{ feed().totalTracked || feed().lessons.length || 1 }} conceptos dominados ·
              {{ feed().dueReviewCount }} pendientes de repaso.
            </p>
          </div>
          <p-button
            label="Abrir Grafo FSRS-6"
            icon="pi pi-sitemap"
            severity="secondary"
            [outlined]="true"
            (onClick)="navigate.emit('/page/knowledge')" />
        </div>
        <p-progressbar [value]="masteryPercent()" [showValue]="true" />
      </header>

      <div class="ruta-track">
        @for (lesson of pathLessons(); track lesson.id || lesson._id; let idx = $index) {
          <article class="ruta-node">
            <span class="ruta-badge">{{ idx + 1 }}</span>
            <div class="ruta-info">
              <h3>{{ lesson.name || 'Lección ' + (idx + 1) }}</h3>
              <p>{{ lesson.description || 'Lección interactiva en formato Study Book con ejercicios y tutor IA.' }}</p>
            </div>
            <p-button
              label="Estudiar"
              icon="pi pi-book"
              size="small"
              (onClick)="openLesson.emit(lesson)" />
          </article>
        } @empty {
          <article class="ruta-node">
            <span class="ruta-badge">1</span>
            <div class="ruta-info">
              <h3>Explora tus primeras lecciones</h3>
              <p>Las lecciones que agregues al catálogo aparecerán aquí ordenadas como ruta paso a paso.</p>
            </div>
            <p-button label="Ir a Lecciones" icon="pi pi-arrow-right" size="small" (onClick)="navigate.emit('/page/lessons')" />
          </article>
        }

        <article class="ruta-node is-checkpoint">
          <span class="ruta-badge"><i class="pi pi-comments" aria-hidden="true"></i></span>
          <div class="ruta-info">
            <h3>Checkpoint de práctica con IA</h3>
            <p>
              {{
                feed().dailyAgentCard?.name
                  ? 'Refuerza la ruta conversando con ' + feed().dailyAgentCard!.name + '.'
                  : 'Demuestra tu dominio en una conversación simulada con feedback al instante.'
              }}
            </p>
          </div>
          @if (feed().dailyAgentCard; as card) {
            <p-button label="Practicar ahora" icon="pi pi-play" severity="success" size="small" (onClick)="openAgent.emit(card)" />
          } @else {
            <p-button label="Práctica IA" icon="pi pi-comments" severity="success" size="small" (onClick)="navigate.emit('/page/agents')" />
          }
        </article>
      </div>
    </div>
  `,
})
export class HomeRutaComponent {
  public readonly feed = input.required<HomeFeedData>();

  public readonly openLesson = output<ILesson>();
  public readonly openAgent = output<IAgentCard>();
  public readonly navigate = output<string>();

  protected readonly pathLessons = computed(() => this.feed().lessons.slice(0, 6));

  protected readonly masteryPercent = computed(() => {
    const data = this.feed();
    const denom = data.totalTracked > 0 ? data.totalTracked : Math.max(data.lessons.length, 1);
    return Math.min(100, Math.round((data.masteredCount / denom) * 100));
  });
}
