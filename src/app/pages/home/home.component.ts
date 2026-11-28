import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, viewChild, effect, signal, OnInit } from '@angular/core'; // Import effect

import { InputTextModule } from 'primeng/inputtext';

import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import Swiper from 'swiper';
import { register } from 'swiper/element/bundle';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { SectionTourService } from '@dataclouder/ngx-tour';
import { stepsIntro } from './steps-tour-home';
import { AgentCardService } from 'src/app/services/agent-card-service';
import { AgentCardUI, IAgentCard } from '@dataclouder/ngx-agent-cards';
import { ILesson } from '@dataclouder/ngx-lessons';
import { DcLessonCardComponent, LESSONS_TOKEN } from '@dataclouder/ngx-lessons';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

// Define card interface for type safety
interface CardItem {
  imageUrl: string;
  title: string;
  subtitle: string;
  content: string;
}

register();
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ButtonModule, InputTextModule, CardModule, DcLessonCardComponent, AgentCardUI, TranslatePipe],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  // Services
  private destroyRef = inject(DestroyRef);
  private sectionTourService = inject(SectionTourService);
  private lessonsService = inject(LESSONS_TOKEN);
  private agentCardService = inject(AgentCardService);
  // Translate
  private translate = inject(TranslateService);

  // Input States
  agentCards = signal<IAgentCard[]>([]);
  dailyAgentCard = signal<IAgentCard>({} as IAgentCard);
  lessons = signal<ILesson[]>([]);

  // View Child
  readonly swiperRef = viewChild<ElementRef>('mainSwiper');

  // States
  isDarkMode = false;
  swiper?: Swiper; // You might not need this property if you access via swiperRef().nativeElement.swiper

  // Card data using signal for reactivity
  cards = signal<CardItem[]>([
    {
      imageUrl: 'defaults/images/default-feature-1.jpg',
      title: 'Advanced Card',
      subtitle: 'Card subtitle',
      content:
        'Lorem ipsum dolor sit amet, consectetur adipisicing elit. Inventore sed consequuntur error repudiandae numquam deserunt quisquam repellat libero asperiores earum nam nobis, culpa ratione quam perferendis esse, cupiditate neque quas!',
    },
    {
      imageUrl: 'defaults/images/default-feature-2.jpg',
      title: 'Advanced Card',
      subtitle: 'Card subtitle',
      content:
        'Lorem ipsum dolor sit amet, consectetur adipisicing elit. Inventore sed consequuntur error repudiandae numquam deserunt quisquam repellat libero asperiores earum nam nobis, culpa ratione quam perferendis esse, cupiditate neque quas!',
    },
    {
      imageUrl: 'defaults/images/default-feature-3.jpg',
      title: 'Advanced Card',
      subtitle: 'Card subtitle',
      content:
        'Lorem ipsum dolor sit amet, consectetur adipisicing elit. Inventore sed consequuntur error repudiandae numquam deserunt quisquam repellat libero asperiores earum nam nobis, culpa ratione quam perferendis esse, cupiditate neque quas!',
    },
  ]);

  constructor() {
    // Add an effect to react when swiperRef is available
    effect(() => {
      const swiperElement = this.swiperRef()?.nativeElement;
      if (swiperElement) {
        console.log('Swiper reference is now available:', swiperElement);
      } else {
        console.log('Swiper reference not available yet.');
      }
    });
  }

  async ngOnInit(): Promise<void> {
    this.sectionTourService.registerTour({ title: 'Inicio', steps: stepsIntro }, this.destroyRef);
    this.sectionTourService.registerSession(
      () => ({
        onComplete: () => {
          try {
            localStorage.setItem('dc_tour_home_completed', '1');
          } catch {
            // Ignore private-mode errors
          }
        },
      }),
      this.destroyRef,
    );

    const agents = await this.agentCardService.getRandomAgentCard();

    if (agents?.[0]) {
      this.dailyAgentCard.set(agents[0]);
    }
    const lessons = await this.lessonsService.getLessons({});

    this.lessons.set(lessons.rows);

    try {
      if (sessionStorage.getItem('dc_start_home_tour') === '1') {
        sessionStorage.removeItem('dc_start_home_tour');
        setTimeout(() => this.sectionTourService.start(), 450);
      }
    } catch {
      // Ignore storage errors
    }
  }

  public startTour(): void {
    void this.sectionTourService.start();
  }

  swiperSlideChanged(e: any) {
    const index = e.target.swiper.activeIndex;
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    document.body.classList.toggle('dark');
  }

  public goToLesson(lesson: any) {
    console.log('goToLesson', lesson);
  }

  public handleAction(event: any) {
    console.log('handleAction', event);
  }
}
