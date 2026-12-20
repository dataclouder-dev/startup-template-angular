import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DCDetailsBarComponent, DetailBarActions } from '@dataclouder/ngx-core';
import {
  ISceneCard,
  RoleplayApiService,
  RoleplaySimulation,
  RoleplaySimulationPreview,
  SceneCardService,
  SimulationEditorComponent,
  SimulationSceneOptions,
} from '@dataclouder/ngx-agent-cards';
import { simulationPracticeLink } from '../simulation-lobby.utils';

const LOBBY = '/page/simulations';
const SCENE_LIST_LIMIT = 300;

function sceneTraits(scene: ISceneCard): string[] {
  const library = scene.library;
  return [
    scene.staging?.scenario?.trim() ? 'prosa' : '',
    library?.videos?.length || library?.images?.length ? 'fondo' : '',
    library?.music?.length || library?.ambiences?.length ? 'sonido' : '',
    scene.stage3d?.set ? '3D' : '',
  ].filter(Boolean);
}

@Component({
  selector: 'app-simulation-editor-page',
  standalone: true,
  imports: [SimulationEditorComponent, DCDetailsBarComponent, ButtonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { display: block; }`,
  template: `
    <dc-details-bar [backTo]="lobby" [actions]="editorBarActions()">
      @if (id(); as simId) {
        <p-button
          dcDetailsBarEnd
          label="Ver detalles"
          icon="pi pi-eye"
          severity="secondary"
          [routerLink]="[lobby, 'details', simId]" />
      }
      @if (id() && practiceTarget(); as target) {
        <p-button
          dcDetailsBarEnd
          label="Practicar"
          icon="pi pi-play"
          [routerLink]="target.commands"
          [queryParams]="target.queryParams ?? null" />
      }
    </dc-details-bar>

    @if (missing()) {
      <div class="mx-auto max-w-5xl px-4 pb-8">
        <p class="m-0 p-8 text-center opacity-75">Esta simulación no existe o no puedes abrirla.</p>
      </div>
    } @else {
      @for (mount of [remounts()]; track mount) {
        <dc-simulation-editor
          [simulationId]="id()"
          [sceneOptions]="sceneOptions"
          [cardQuery]="cardQuery"
          (saved)="onSaved($event)"
          (deleted)="onDeleted()"
          (missing)="missing.set(true)" />
      }
    }
  `,
})
export class SimulationEditorPage {
  readonly id = input<string | undefined>();

  private readonly router = inject(Router);
  private readonly roleplayApi = inject(RoleplayApiService);
  private readonly scenes = inject(SceneCardService);

  protected readonly lobby = LOBBY;
  protected readonly missing = signal(false);
  protected readonly preview = signal<RoleplaySimulationPreview | null>(null);
  protected readonly remounts = signal(0);
  protected readonly cardQuery = {};

  protected readonly practiceTarget = computed(() => {
    const current = this.preview();
    return current ? simulationPracticeLink(current) : null;
  });

  protected readonly editorBarActions = computed<DetailBarActions>(() => ({
    primary: undefined,
    more: [],
    reload: () => this.remount(),
  }));

  protected readonly sceneOptions: SimulationSceneOptions = async () => {
    const rows: ISceneCard[] = await this.scenes.operation({
      action: 'find',
      query: {},
      projection: {
        _id: 1,
        id: 1,
        name: 1,
        'assets.banner.url': 1,
        'assets.image.url': 1,
        'staging.scenario': 1,
        'library.videos.id': 1,
        'library.images.id': 1,
        'library.images.url': 1,
        'library.music.id': 1,
        'library.ambiences.id': 1,
        'stage3d.set.url': 1,
      },
      options: { limit: SCENE_LIST_LIMIT, sort: { name: 1 } },
    });
    return (rows ?? []).map(scene => {
      const imageUrl = scene.library?.images?.[0]?.url || scene.assets?.banner?.url || scene.assets?.image?.url;
      return {
        id: String(scene.id ?? scene._id),
        label: scene.name || 'Escena sin nombre',
        traits: sceneTraits(scene),
        ...(imageUrl ? { imageUrl } : {}),
      };
    });
  };

  constructor() {
    effect(() => {
      const simId = this.id();
      untracked(() => {
        this.missing.set(false);
        void this.loadPreview(simId);
      });
    });
  }

  protected onSaved(simulation: RoleplaySimulation): void {
    if (!this.id()) {
      void this.router.navigate([LOBBY, 'edit', simulation.id], { replaceUrl: true });
    } else {
      void this.loadPreview(simulation.id);
    }
  }

  protected onDeleted(): void {
    void this.router.navigate([LOBBY], { replaceUrl: true });
  }

  protected remount(): void {
    this.missing.set(false);
    this.remounts.update(count => count + 1);
    void this.loadPreview(this.id());
  }

  private async loadPreview(simId: string | undefined): Promise<void> {
    if (!simId) {
      this.preview.set(null);
      return;
    }
    try {
      this.preview.set(await this.roleplayApi.simulationPreview(simId));
    } catch {
      this.preview.set(null);
    }
  }
}
