import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ChatRole, ConversationType, IConversationSettings, TextEngines } from '@dataclouder/ngx-agent-cards';
import { DCLessonRendererComponent, ILesson, ILessonsSettings, LESSONS_TOKEN, LessonConversationService } from '@dataclouder/ngx-lessons';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { BRAND_CONFIG } from 'src/app/core/brand-config';

@Component({
  selector: 'app-lesson-details',
  templateUrl: './lesson-details.component.html',
  styleUrls: ['./lesson-details.component.scss'],
  standalone: true,
  imports: [DCLessonRendererComponent],
})
export class LessonDetailsComponent implements OnInit {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly lessonService = inject(LESSONS_TOKEN);
  private readonly lessonConversationService = inject(LessonConversationService);
  private readonly analytics = inject(DcAnalyticsService);
  private readonly brand = inject(BRAND_CONFIG);

  public lesson = signal<ILesson | undefined>(undefined);
  public lessonId: string = this.activatedRoute.snapshot.paramMap.get('id')!;

  public settings: ILessonsSettings = {
    additionalPrompt: this.brand.tutor.additionalPrompt,
    instructionsPrompt: this.brand.tutor.instructionsPrompt,
  };

  private conversationSettings: IConversationSettings = {
    conversationType: ConversationType.General,
    textEngine: TextEngines.SimpleText,
    autoStart: true,
    model: { provider: 'google' },
    messages: [
      {
        role: ChatRole.System,
        content: this.brand.tutor.instructionsPrompt,
      },
      {
        role: ChatRole.System,
        content: this.brand.tutor.additionalPrompt,
      },
    ],
    voice: {
      main: {
        voice: this.brand.tutor.voice,
      },
    },
  };

  async ngOnInit(): Promise<void> {
    this.analytics.track('lesson_start', { lessonId: this.lessonId });
    this.lesson.set(await this.lessonService.getLesson(this.lessonId));
    this.lessonConversationService.conversationSettings.set(this.conversationSettings);
  }
}
