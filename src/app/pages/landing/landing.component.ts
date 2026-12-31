import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { sparkles } from 'ionicons/icons';
import { APP_CONFIG } from '@dataclouder/ngx-core';
import { DcAnalyticsService } from '@dataclouder/ngx-analytics';
import { BRAND_CONFIG } from 'src/app/core/brand-config';
import { RouteNames } from 'src/app/core/enums';

interface LandingFeature {
  icon: string;
  title: string;
  description: string;
}

interface ArchitectureLayer {
  badge: string;
  title: string;
  summary: string;
  tags: string[];
}

interface TemplateStep {
  number: number;
  title: string;
  description: string;
}

interface LandingFaq {
  question: string;
  answer: string;
  open?: boolean;
}

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonIcon,
    IonButton,
    IonButtons,
    IonToolbar,
    IonHeader,
    IonContent,
  ],
})
export class LandingComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly config = inject(APP_CONFIG);
  private readonly analytics = inject(DcAnalyticsService);
  public readonly brand = inject(BRAND_CONFIG);

  public readonly version = this.config.version;
  public readonly envName = this.config.envName;
  public readonly currentYear = new Date().getFullYear();

  public readonly stackHighlights = ['Angular', 'NestJS', 'MongoDB', 'IA + Voz'];

  public readonly capabilities: LandingFeature[] = [
    {
      icon: 'pi pi-comments',
      title: 'Conversaciones y simulaciones con IA',
      description:
        'Chat y práctica por voz en tiempo real con personajes entrenados (Actor Cards) y retroalimentación inmediata.',
    },
    {
      icon: 'pi pi-book',
      title: 'Lecciones interactivas (Study Book)',
      description:
        'Ejercicios prácticos guiados y evaluados en servidor para avanzar con progreso persistente.',
    },
    {
      icon: 'pi pi-chart-line',
      title: 'Grafo y repaso inteligente (FSRS-6)',
      description:
        'Registra el dominio por tema y programa repasos espaciados justo antes de olvidar cada concepto.',
    },
    {
      icon: 'pi pi-shield',
      title: 'Base EdTech lista para clonar',
      description:
        'Autenticación con correo o Google (local-jwt), onboarding guiado, tours y analítica de producto incluidos.',
    },
  ];

  public readonly architectureLayers: ArchitectureLayer[] = [
    {
      badge: 'Frontend',
      title: 'Angular + Ionic + PrimeNG',
      summary:
        'Interfaz responsiva con Signals, PWA instalable y soporte móvil con Capacitor sobre las librerías @dataclouder/ngx-*.',
      tags: ['Angular 22', 'Signals', 'Ionic / PWA'],
    },
    {
      badge: 'Backend',
      title: 'NestJS + Fastify + IA',
      summary:
        'API modular con autenticación local-jwt, orquestación de modelos de IA, conversaciones por voz y librerías @dataclouder/nest-*.',
      tags: ['NestJS 12', 'Fastify', 'IA & TTS/STT'],
    },
    {
      badge: 'Datos',
      title: 'MongoDB + Contenedores',
      summary:
        'Persistencia para usuarios, cursos, progreso FSRS-6 e historial de conversaciones, lista para desplegar con Docker.',
      tags: ['MongoDB', 'Mongoose', 'Docker'],
    },
  ];

  public readonly steps: TemplateStep[] = [
    {
      number: 1,
      title: 'Clona y aísla tu marca',
      description:
        'Configura brand.config.json, dominio, base de datos MongoDB y credenciales propias sin tocar el motor base.',
    },
    {
      number: 2,
      title: 'Carga cursos y personajes IA',
      description:
        'Define lecciones interactivas, escenarios de conversación y tutores con voz adaptados a tu nicho educativo.',
    },
    {
      number: 3,
      title: 'Despliega y hereda mejoras',
      description:
        'Publica en web o móvil y recibe mejoras de arquitectura, IA y seguridad directamente desde la plantilla.',
    },
  ];

  public readonly faqs: LandingFaq[] = [
    {
      question: '¿Para qué tipo de productos sirve esta plantilla?',
      answer:
        'Está diseñada para lanzar rápido aplicaciones EdTech de nicho: academias interactivas, entrenadores conversacionales con IA, tutores por voz y rutas de aprendizaje con seguimiento de progreso.',
      open: true,
    },
    {
      question: '¿Qué incluye la capa de IA y conversaciones?',
      answer:
        'Incluye soporte para conversaciones guiadas y simulaciones con personajes (Actor Cards), entrada y salida por voz, evaluación de prácticas y un tutor de refuerzo al terminar cada lección.',
    },
    {
      question: '¿Puedo personalizar el diseño y agregar funciones propias?',
      answer:
        'Sí. La identidad visual y el copy viven separados del núcleo compartido (@dataclouder/*), así que puedes adaptar portada, rutas y pantallas propias manteniendo limpia la arquitectura Angular + NestJS + MongoDB.',
    },
  ];

  constructor() {
    addIcons({ sparkles });
  }

  public ngOnInit(): void {
    this.analytics.track('landing_view');
  }

  public goToSignup(source = 'hero'): void {
    this.analytics.track('cta_click', { target: 'signup', source });
    void this.router.navigate([RouteNames.Auth, RouteNames.Signup]);
  }

  public goToSignin(): void {
    this.analytics.track('cta_click', { target: 'signin' });
    void this.router.navigate([RouteNames.Auth, RouteNames.Signin]);
  }

  public scrollToArchitecture(): void {
    this.analytics.track('cta_click', { target: 'architecture_section' });
    document.getElementById('architecture-section')?.scrollIntoView({ behavior: 'smooth' });
  }
}
