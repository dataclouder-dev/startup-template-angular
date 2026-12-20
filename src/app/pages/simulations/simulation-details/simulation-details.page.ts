import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TagModule } from '@openng/optimus-ui/tag';
import { RoleplayApiService, RoleplayParticipant, RoleplaySimulationPreview } from '@dataclouder/ngx-agent-cards';
import {
  ConfirmService,
  DCDetailsBarComponent,
  DetailBarActions,
  failureMessage,
  isShownByHttpCore,
  TOAST_ALERTS_TOKEN,
  ToastAlertsAbstractService,
} from '@dataclouder/ngx-core';
import {
  formatSimulationLanguage,
  simulationCharacters,
  simulationHostCardId,
  simulationPersonSeat,
  simulationPracticeLink,
} from '../simulation-lobby.utils';

@Component({
  selector: 'app-simulation-details-page',
  standalone: true,
  imports: [DatePipe, RouterLink, ButtonModule, SkeletonModule, TagModule, DCDetailsBarComponent],
  templateUrl: './simulation-details.page.html',
  styleUrl: './simulation-details.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulationDetailsPage {
  readonly id = input<string | undefined>();

  private readonly roleplayApi = inject(RoleplayApiService);
  private readonly router = inject(Router);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject<ToastAlertsAbstractService>(TOAST_ALERTS_TOKEN);

  protected readonly simulation = signal<RoleplaySimulationPreview | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly missing = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly characters = computed<RoleplayParticipant[]>(() => {
    const sim = this.simulation();
    return sim ? simulationCharacters(sim) : [];
  });

  protected readonly personSeat = computed<RoleplayParticipant | undefined>(() => {
    const sim = this.simulation();
    return sim ? simulationPersonSeat(sim) : undefined;
  });

  protected readonly practiceTarget = computed(() => {
    const sim = this.simulation();
    return sim ? simulationPracticeLink(sim) : null;
  });

  protected readonly languageLabel = computed(() => formatSimulationLanguage(this.simulation()?.language));

  protected readonly barActions = computed<DetailBarActions>(() => {
    const sim = this.simulation();
    if (!sim) return { primary: undefined, more: [] };

    const canPlay = !!simulationHostCardId(sim);
    const more: MenuItem[] = [];

    if (sim.canEdit) {
      more.push({
        label: 'Editar',
        icon: 'pi pi-pencil',
        command: () => void this.router.navigate(['/page/simulations/edit', sim.id]),
      });
      more.push({ separator: true });
      more.push({
        label: 'Eliminar',
        icon: 'pi pi-trash',
        styleClass: 'dc-entity-action-danger',
        command: () => void this.remove(sim),
      });
    }

    return {
      primary: {
        label: 'Practicar',
        icon: 'pi pi-play',
        disabled: !canPlay,
        command: () => this.play(sim),
      },
      more,
      reload: () => void this.load(),
    };
  });

  constructor() {
    effect(() => {
      this.id();
      untracked(() => void this.load());
    });
  }

  protected async load(): Promise<void> {
    const simId = this.id();
    if (!simId) {
      this.simulation.set(null);
      this.missing.set(true);
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.missing.set(false);
    this.error.set(null);
    try {
      this.simulation.set(await this.roleplayApi.simulationPreview(simId));
    } catch (err: any) {
      this.simulation.set(null);
      const status = err?.status ?? err?.error?.statusCode;
      if (status === 404 || status === 403) {
        this.missing.set(true);
      } else {
        this.error.set(failureMessage(err));
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  protected play(sim: RoleplaySimulationPreview): void {
    const target = simulationPracticeLink(sim);
    if (target) void this.router.navigate(target.commands, { queryParams: target.queryParams });
  }

  protected async remove(sim: RoleplaySimulationPreview): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Eliminar simulación',
      message: `¿Eliminar «${sim.name}»?`,
      warning: 'Las partidas que ya se jugaron se conservan, pero nadie podrá iniciar una nueva.',
      acceptText: 'Eliminar',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await this.roleplayApi.deleteSimulation(sim.id);
      this.toastService.success({
        title: 'Simulación eliminada',
        subtitle: `Se eliminó «${sim.name}» correctamente.`,
      });
      void this.router.navigate(['/page/simulations'], { replaceUrl: true });
    } catch (err) {
      if (!isShownByHttpCore(err)) {
        this.toastService.error({
          title: 'No se pudo eliminar la simulación',
          subtitle: failureMessage(err),
        });
      }
    }
  }
}
