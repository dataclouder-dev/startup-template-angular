import { ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, OnInit, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AGENT_CARDS_STATE_SERVICE,
  AudioSpeed,
  ChatMonitorService,
  CONVERSATION_AI_TOKEN,
  ConversationEvents,
  DCChatComponent,
  DcSceneStageComponent,
  IAgentCard,
  IConversationFlow,
  ISceneCard,
  RoleplayApiService,
  RoleplaySimulationPreview,
  RoleplayWorld,
  SceneBindingService,
  SimulationStageSeat,
  VideoPlayerNativeService,
} from '@dataclouder/ngx-agent-cards';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { ChatUserSettings, EModelQuality, TOAST_ALERTS_TOKEN } from '@dataclouder/ngx-core';
import { ConceptStatus, ILearningUserState, KnowledgeLearningSystemService } from '@dataclouder/ngx-knowledge';

@Component({
  selector: 'app-agent-card-chat',
  standalone: true,
  providers: [ChatMonitorService],
  imports: [DCChatComponent, DcSceneStageComponent],
  templateUrl: './agent-card-chat.html',
  styleUrls: ['./agent-card-chat.scss'],
})
export class AgentCardChatComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly conversationCardsService = inject(CONVERSATION_AI_TOKEN);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly chatMonitorService = inject(ChatMonitorService);
  private readonly toastrService = inject(TOAST_ALERTS_TOKEN);
  private readonly knowledgeLearningSystemService = inject(KnowledgeLearningSystemService);
  private readonly agentCardsMasterStateService = inject(AGENT_CARDS_STATE_SERVICE);
  private readonly videoPlayerService = inject(VideoPlayerNativeService);
  private readonly analytics = inject(DcAnalyticsService);
  private readonly roleplayApi = inject(RoleplayApiService);
  private readonly sceneBinding = inject(SceneBindingService);

  public isVideoAvailable = false;
  public videoPlayer!: ElementRef<HTMLVideoElement>;

  @ViewChild('videoPlayer') set videoPlayerRef(ref: ElementRef<HTMLVideoElement>) {
    if (ref && this.isVideoAvailable) {
      this.videoPlayer = ref;
    }
  }

  @Input() agentCard!: IAgentCard;

  public initialConversationId: string | null = null;
  private currentConversationId: string | null = null;
  public simulationId: string | null = null;
  public sceneParam: string | null = null;

  public readonly sceneCard = signal<ISceneCard | null>(null);
  public readonly roomMood = signal<string | null>(null);
  public readonly sceneReady = signal(false);
  public readonly sceneHasSound = computed(() => {
    const library = this.sceneCard()?.library;
    return !!(library?.music?.length || library?.ambiences?.length);
  });
  private readonly gestured = signal(false);
  public readonly sceneMuted = signal(false);
  protected readonly onRoute = signal(true);
  public readonly sceneSounding = computed(() => this.onRoute() && this.gestured() && !this.sceneMuted());

  private baseScene: ISceneCard | null = null;
  private worldRequest = 0;
  private sceneRequest = 0;
  private cardRequest = 0;
  private preview: { simulationId: string; loading: Promise<RoleplaySimulationPreview | null> } | null = null;

  public readonly stageSeat = this.chatMonitorService.stageSeat;

  public guestOnStage(seat: SimulationStageSeat | null): SimulationStageSeat | null {
    if (!seat || !this.agentCard) return null;
    const cardId = this.agentCard._id ?? this.agentCard.id;
    return seat.agentCardId && seat.agentCardId === cardId ? null : seat;
  }

  public DefaultConversationFlow: IConversationFlow = {
    goal: {
      enabled: false,
      task: `Evaluate the user's confidence when talking to an AI partner. Give a score between -5 and 25.
Assign -5 points if the user is rambling, uncooperative, or not making progress.
Give 5 points if the user says short messages like hello, how are you? etc.
Give 10 to 25 when the user speaks well, cooperates, moves the conversation forward, and participates actively.`,
      model: { quality: EModelQuality.FAST },
    },
    triggerTasks: {
      [ConversationEvents.OnUserMessage]: {
        enabled: false,
        task: `You are in a conversation with a user`,
        model: { quality: EModelQuality.FAST },
      },
      [ConversationEvents.OnAssistantMessage]: {
        enabled: false,
        task: `You are in a conversation with a user`,
        model: { quality: EModelQuality.FAST },
      },
    },
    challenges: [],
    dynamicConditions: [],
    moodState: {
      enabled: true,
      useAssetStatesOnly: false,
      detectableStates: [],
    },
  };

  public chatUserSettings: ChatUserSettings = {
    realTime: false,
    repeatRecording: false,
    superHearing: false,
    voice: 'en-US',
    synthVoice: false,
    highlightWords: false,
    speedRate: 1,
    speed: AudioSpeed.Regular,
    userMessageTask: false,
    assistantMessageTask: false,
    saveConversations: false,
    multilingualHearing: false,
  };

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationEnd) this.onRoute.set(this.isOnRoute());
    });

    effect(() => {
      this.chatMonitorService.messageAudioWillPlay$();
    });
  }

  ngOnInit(): void {
    this.initialConversationId = this.route.snapshot.queryParamMap.get('conversation');
    this.currentConversationId = this.initialConversationId;
    this.simulationId = this.route.snapshot.queryParamMap.get('simulation');
    this.sceneParam = this.route.snapshot.queryParamMap.get('scene');

    this.route.queryParamMap.subscribe(query => {
      const simulationId = query.get('simulation');
      const sceneParam = query.get('scene');
      const conversationId = query.get('conversation');
      if (simulationId === this.simulationId && sceneParam === this.sceneParam && conversationId === this.currentConversationId) {
        return;
      }
      this.currentConversationId = conversationId;
      this.simulationId = simulationId;
      this.sceneParam = sceneParam;
      this.initialConversationId = conversationId;
      if (this.agentCard) void this.loadScene();
      this.cdr.detectChanges();
    });

    this.route.paramMap.subscribe(async params => {
      this.initialConversationId = this.route.snapshot.queryParamMap.get('conversation');
      const rawCard = params.get('conversationCard');
      this.agentCard = rawCard ? JSON.parse(rawCard) : null;
      if (!this.agentCard) {
        await this.loadCard(params.get('id') as string);
      } else {
        this.onCardReady();
      }
    });
  }

  private async loadCard(id: string): Promise<void> {
    const request = ++this.cardRequest;
    const card = await this.conversationCardsService.findOne(id);
    if (request !== this.cardRequest) return;
    this.agentCard = card;
    this.cdr.detectChanges();
    if (card) this.onCardReady();
  }

  private onCardReady(): void {
    this.analytics.track('roleplay_start', {
      agentCardId: this.agentCard.id,
      ...(this.simulationId ? { simulationId: this.simulationId } : {}),
    });
    this.isVideoAvailable =
      !this.simulationId && !!this.agentCard.assets?.motion?.url && (this.agentCard.assets?.motions?.length || 0) > 0;
    if (this.isVideoAvailable) {
      this.videoPlayerService.setAgentCard(this.agentCard);
      this.videoPlayerService.startConversation();
    }
    void this.loadScene();
  }

  private async loadScene(): Promise<void> {
    const request = ++this.sceneRequest;
    this.worldRequest++;
    this.roomMood.set(null);
    this.sceneReady.set(false);
    const simulationSceneId = this.simulationId ? (await this.simulationPreview(this.simulationId))?.place?.id : null;
    const scene = await this.sceneBinding.loadForConversation(this.agentCard, {
      sessionSceneId: this.sceneParam,
      simulationSceneId,
    });
    if (request !== this.sceneRequest) return;
    this.baseScene = scene;
    this.sceneCard.set(scene);
    this.sceneReady.set(true);
    this.cdr.detectChanges();
  }

  private simulationPreview(simulationId: string): Promise<RoleplaySimulationPreview | null> {
    if (this.preview?.simulationId !== simulationId) {
      this.preview = {
        simulationId,
        loading: this.roleplayApi.simulationPreview(simulationId).catch(() => null),
      };
      void this.preview.loading.then(preview => {
        if (!preview && this.preview?.simulationId === simulationId) this.preview = null;
      });
    }
    return this.preview.loading;
  }

  public async onWorld(world: RoleplayWorld | null): Promise<void> {
    const request = ++this.worldRequest;
    this.roomMood.set(world?.roomMood ?? null);
    const id = world?.place?.id;
    if (!id || id === (this.baseScene?._id ?? this.baseScene?.id)) {
      this.sceneCard.set(this.baseScene);
      return;
    }
    if (id === (this.sceneCard()?._id ?? this.sceneCard()?.id)) return;
    const next = await this.sceneBinding.loadForConversation(this.agentCard, { simulationSceneId: id });
    if (request === this.worldRequest) this.sceneCard.set(next ?? this.baseScene);
  }

  public onConversationIdChange(id: string | null): void {
    this.currentConversationId = id;
    if (this.route.snapshot.queryParamMap.get('conversation') === id) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { conversation: id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  public onGesture(): void {
    if (!this.gestured()) this.gestured.set(true);
  }

  private isOnRoute(): boolean {
    for (let route: ActivatedRoute | null = this.router.routerState.root; route; route = route.firstChild) {
      if (route === this.route) return true;
    }
    return false;
  }

  public async onGoalCompleted(_event: unknown): Promise<void> {
    this.toastrService.success({
      subtitle: 'Muy bien, anotaré tu esfuerzo',
      title: 'La conversación está completada, puedes cerrar el diálogo cuando gustes',
    });

    const progress: ILearningUserState = {
      id: this.agentCard.id || '',
      path: 'agentCards',
      status: ConceptStatus.Learned,
      learningType: 'learningExperience',
      learningExperience: {
        score: 100,
        goalCompleted: true,
      },
      stats: {
        progress: 100,
        totalReviews: 1,
        successCount: 1,
        failedCount: 0,
        totalTimeSpent: 0,
      },
    };

    const response = await this.knowledgeLearningSystemService.saveProgress(progress);
    if (response) {
      this.agentCardsMasterStateService.updateUserState(progress);
    }
  }

  public onChatEvent(_event: unknown): void {}

  ngOnDestroy(): void {
    this.videoPlayerService.cleanUp();
  }
}
