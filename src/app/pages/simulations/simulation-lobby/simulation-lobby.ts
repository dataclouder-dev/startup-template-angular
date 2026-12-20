import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { PaginatorModule, PaginatorState } from '@openng/optimus-ui/paginator';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TooltipModule } from '@openng/optimus-ui/tooltip';
import { RoleplayApiService, RoleplayParticipant, RoleplaySimulationPreview } from '@dataclouder/ngx-agent-cards';
import {
  ConfirmService,
  DCEntityActionsComponent,
  DCFilterBarComponent,
  failureMessage,
  isShownByHttpCore,
  ListFilterBarOptions,
  OnActionEvent,
  TOAST_ALERTS_TOKEN,
  ToastAlertsAbstractService,
} from '@dataclouder/ngx-core';
import { AppUserService } from 'src/app/services/app-user.service';
import {
  filterSimulations,
  formatSimulationLanguage,
  simulationCharacters,
  simulationHostCardId,
  simulationPersonSeat,
  simulationPracticeLink,
  SimulationPracticeLink,
  SimulationQuickFilter,
} from '../simulation-lobby.utils';

const DEFAULT_PAGE_SIZE = 12;

@Component({
  selector: 'app-simulation-lobby',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ButtonModule,
    CardModule,
    PaginatorModule,
    SkeletonModule,
    TooltipModule,
    DCFilterBarComponent,
    DCEntityActionsComponent,
  ],
  templateUrl: './simulation-lobby.html',
  styleUrl: './simulation-lobby.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulationLobbyPage implements OnInit {
  private readonly roleplayApi = inject(RoleplayApiService);
  private readonly router = inject(Router);
  protected readonly userService = inject(AppUserService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject<ToastAlertsAbstractService>(TOAST_ALERTS_TOKEN);

  protected readonly persistenceKey = 'roleplay_simulations_list';
  protected readonly filterBarOptions: ListFilterBarOptions = {
    showActions: false,
    showFilterButton: false,
    showCreateButton: true,
    showViewButton: false,
  };

  protected readonly simulations = signal<RoleplaySimulationPreview[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly searchTerm = signal('');
  protected readonly quickFilter = signal<SimulationQuickFilter>('all');
  protected readonly first = signal(0);
  protected readonly rows = signal(DEFAULT_PAGE_SIZE);
  protected readonly rowsPerPageOptions = [12, 24, 48];
  protected readonly skeletonItems = [1, 2, 3, 4, 5, 6];

  protected readonly isLoading = computed(() => this.simulations() === null);

  protected readonly filteredSimulations = computed(() => {
    const list = this.simulations();
    if (!list) return [];
    return filterSimulations(list, this.searchTerm(), this.quickFilter());
  });

  protected readonly totalRecords = computed(() => this.filteredSimulations().length);

  protected readonly pagedSimulations = computed(() => {
    const start = this.first();
    return this.filteredSimulations().slice(start, start + this.rows());
  });

  protected readonly narrativeCount = computed(() => (this.simulations() ?? []).filter(sim => !!sim.world).length);

  public ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.simulations.set(null);
    this.error.set(null);
    this.first.set(0);
    try {
      this.simulations.set(await this.roleplayApi.simulationPreviews());
    } catch (err) {
      this.simulations.set([]);
      this.error.set(failureMessage(err));
    }
  }

  protected onFilterAction(event: OnActionEvent): void {
    if (event.action === 'search') {
      this.searchTerm.set(typeof event.item === 'string' ? event.item : '');
      this.first.set(0);
    }
  }

  protected setQuickFilter(filter: SimulationQuickFilter): void {
    this.quickFilter.set(filter);
    this.first.set(0);
  }

  protected onPageChange(event: PaginatorState): void {
    this.first.set(event.first ?? 0);
    this.rows.set(event.rows ?? DEFAULT_PAGE_SIZE);
  }

  protected characters(simulation: RoleplaySimulationPreview): RoleplayParticipant[] {
    return simulationCharacters(simulation);
  }

  protected personSeat(simulation: RoleplaySimulationPreview): RoleplayParticipant | undefined {
    return simulationPersonSeat(simulation);
  }

  protected hostCardId(simulation: RoleplaySimulationPreview): string | undefined {
    return simulationHostCardId(simulation);
  }

  protected languageLabel(simulation: RoleplaySimulationPreview): string | null {
    return formatSimulationLanguage(simulation.language);
  }

  protected cardLink(simulation: RoleplaySimulationPreview): SimulationPracticeLink {
    return simulationPracticeLink(simulation) ?? { commands: ['/page/simulations/details', simulation.id] };
  }

  protected actionsOf(simulation: RoleplaySimulationPreview): MenuItem[] {
    const canPlay = !!this.hostCardId(simulation);
    const items: MenuItem[] = [
      {
        label: 'Practicar',
        icon: 'pi pi-play',
        disabled: !canPlay,
        command: () => this.play(simulation),
      },
      {
        label: 'Ver detalles',
        icon: 'pi pi-eye',
        command: () => this.details(simulation),
      },
    ];

    if (simulation.canEdit) {
      items.push({
        label: 'Editar',
        icon: 'pi pi-pencil',
        command: () => this.edit(simulation),
      });
      items.push({ separator: true });
      items.push({
        label: 'Eliminar',
        icon: 'pi pi-trash',
        styleClass: 'dc-entity-action-danger',
        command: () => void this.remove(simulation),
      });
    }

    return items;
  }

  protected create(): void {
    void this.router.navigate(['/page/simulations/new']);
  }

  protected details(simulation: RoleplaySimulationPreview): void {
    void this.router.navigate(['/page/simulations/details', simulation.id]);
  }

  protected edit(simulation: RoleplaySimulationPreview): void {
    void this.router.navigate(['/page/simulations/edit', simulation.id]);
  }

  protected play(simulation: RoleplaySimulationPreview): void {
    const target = simulationPracticeLink(simulation);
    if (target) void this.router.navigate(target.commands, { queryParams: target.queryParams });
  }

  protected async remove(simulation: RoleplaySimulationPreview): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Eliminar simulación',
      message: `¿Eliminar «${simulation.name}»?`,
      warning: 'Las partidas que ya se jugaron se conservan, pero nadie podrá iniciar una nueva.',
      acceptText: 'Eliminar',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await this.roleplayApi.deleteSimulation(simulation.id);
      this.toastService.success({
        title: 'Simulación eliminada',
        subtitle: `Se eliminó «${simulation.name}» correctamente.`,
      });
      this.simulations.update(list => (list ?? []).filter(item => item.id !== simulation.id));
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
