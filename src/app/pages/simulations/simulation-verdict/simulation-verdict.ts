import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ROLEPLAY_SCORECARD_LABELS, type RoleplayScoreLevel, type RoleplayScorecard, type RoleplayScorecardContext } from '@dataclouder/ngx-agent-cards';

export type VerdictTone = 'success' | 'warn' | 'danger';

export function verdictTone(scorecard: RoleplayScorecard): VerdictTone {
  const total = scorecard.criteria.length;
  if (!total) return 'warn';
  const ratio = scorecard.criteria.filter(criterion => criterion.level === 'met' || criterion.level === 'exceeded').length / total;
  return ratio >= 0.75 ? 'success' : ratio >= 0.4 ? 'warn' : 'danger';
}

const LEVEL_ICONS: Record<RoleplayScoreLevel, string> = {
  exceeded: 'pi pi-star-fill',
  met: 'pi pi-check',
  not_met: 'pi pi-times',
  not_observed: 'pi pi-minus',
};

const RING_RADIUS = 52;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const TYPE_STEP_MS = 16;

@Component({
  selector: 'app-simulation-verdict',
  standalone: true,
  imports: [ButtonModule, UpperCasePipe],
  templateUrl: './simulation-verdict.html',
  styleUrls: ['./case-file.css', './simulation-verdict.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulationVerdictComponent {
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('verdictDialog');
  private readonly destroyRef = inject(DestroyRef);
  protected readonly labels = inject(ROLEPLAY_SCORECARD_LABELS);
  protected readonly icons = LEVEL_ICONS;
  protected readonly ringRadius = RING_RADIUS;
  protected readonly ringLength = RING_LENGTH;

  public readonly scorecard = input.required<RoleplayScorecard>();
  public readonly context = input<RoleplayScorecardContext>({ room: null, seats: [] });

  public readonly closed = output<void>();

  protected readonly tone = computed(() => verdictTone(this.scorecard()));
  protected readonly total = computed(() => this.scorecard().criteria.length);
  protected readonly met = computed(() => this.scorecard().criteria.filter(criterion => criterion.level === 'met' || criterion.level === 'exceeded').length);
  protected readonly characters = computed(() => this.context().seats.filter(seat => seat.driver === 'llm'));
  protected readonly revealed = signal(false);
  protected readonly ringOffset = computed(() => (this.revealed() && this.total() ? RING_LENGTH * (1 - this.met() / this.total()) : RING_LENGTH));
  protected readonly typedSummary = signal('');

  constructor() {
    effect(() => {
      const dialog = this.dialogRef()?.nativeElement;
      if (dialog && !dialog.open) dialog.showModal();
    });

    effect(() => {
      const summary = this.scorecard().summary ?? '';
      untracked(() => this.typeOut(summary));
    });

    const frame = requestAnimationFrame(() => this.revealed.set(true));
    this.destroyRef.onDestroy(() => cancelAnimationFrame(frame));
  }

  protected close(): void {
    this.dialogRef()?.nativeElement.close();
  }

  protected onScrollerClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }

  private typeOut(text: string): void {
    if (!text || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.typedSummary.set(text);
      return;
    }
    let shown = 0;
    const timer = setInterval(() => {
      shown = Math.min(text.length, shown + 2);
      this.typedSummary.set(text.slice(0, shown));
      if (shown >= text.length) clearInterval(timer);
    }, TYPE_STEP_MS);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }
}
