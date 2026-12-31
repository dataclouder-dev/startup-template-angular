import { InjectionToken } from '@angular/core';
import type { ChargeCurrency } from '@dataclouder/ngx-payment';

export type BrandHomeVariant = 'estaciones' | 'dashboard' | 'ruta';

export interface BrandIntroSlide {
  icon: string;
  title: string;
  subtitle: string;
}

/**
 * Metadatos técnicos y repetitivos por producto (identidad legal, soporte, moneda y tutor IA).
 * El copy de marketing de la landing se edita directamente en `pages/landing/landing.component.html`.
 */
export interface IBrandConfig {
  brandName: string;
  operatorName: string;
  supportEmail: string;
  domain: string;
  chargeCurrency: ChargeCurrency;
  /** ID opcional de la Actor Card guía para `/intro` y `<dc-tour-stage />`. Si se omite, toma la primera disponible. */
  guideActorCardId?: string;
  /** Variante inicial del Home (`estaciones`, `dashboard` o `ruta`). */
  homeVariant?: BrandHomeVariant;
  /** Muestra el selector rápido de variantes de Home (útil en plantilla/demo; pon `false` al publicar un nicho). */
  showHomeVariantSwitcher?: boolean;
  /** Dominio/ámbito por defecto para registrar progreso de lecciones y grafo FSRS-6. */
  knowledgeScope?: string;
  intro: {
    ctaLabel: string;
    slides: BrandIntroSlide[];
  };
  tutor: {
    instructionsPrompt: string;
    additionalPrompt: string;
    voice: string;
  };
  legal: {
    serviceDescription: string;
    jurisdiction: string;
    lastUpdated: string;
  };
}

export const DEFAULT_BRAND_CONFIG: IBrandConfig = {
  brandName: 'Dataclouder Template',
  operatorName: 'Dataclouder',
  supportEmail: 'soporte@dataclouder.dev',
  domain: 'template.dataclouder.dev',
  chargeCurrency: 'mxn',
  homeVariant: 'estaciones',
  showHomeVariantSwitcher: true,
  knowledgeScope: 'academy',
  intro: {
    ctaLabel: 'Comenzar ahora',
    slides: [
      {
        icon: 'pi pi-book',
        title: 'Aprende practicando',
        subtitle: 'Lecciones interactivas breves pensadas para avanzar cada día.',
      },
      {
        icon: 'pi pi-comments',
        title: 'Simula situaciones reales con IA',
        subtitle: 'Practica conversaciones clave con retroalimentación inmediata.',
      },
      {
        icon: 'pi pi-bolt',
        title: 'Consolida tu progreso',
        subtitle: 'Repasos programados para que lo aprendido se quede contigo.',
      },
    ],
  },
  tutor: {
    instructionsPrompt:
      'Eres un tutor de IA amable y claro. El estudiante acaba de completar una lección y conversará contigo para reforzarla. Hazle preguntas breves y prácticas para comprobar que comprendió los conceptos clave y darle retroalimentación constructiva.',
    additionalPrompt:
      'Responde siempre en español de forma concisa (entre 10 palabras y un párrafo breve), adaptándote al contexto de la conversación.',
    voice: 'es-US-Chirp3-HD-algenib',
  },
  legal: {
    serviceDescription:
      'acceder a una plataforma educativa interactiva con lecciones, seguimiento de progreso y práctica conversacional asistida por inteligencia artificial',
    jurisdiction: 'las leyes aplicables en materia de protección de datos personales',
    lastUpdated: '28/11/2026',
  },
};

export function mergeBrandConfig(partial: Partial<IBrandConfig> | null | undefined, fallbackName?: string): IBrandConfig {
  const input = partial ?? {};
  return {
    ...DEFAULT_BRAND_CONFIG,
    ...input,
    brandName: input.brandName || fallbackName || DEFAULT_BRAND_CONFIG.brandName,
    chargeCurrency: input.chargeCurrency === 'usd' ? 'usd' : 'mxn',
    intro: {
      ...DEFAULT_BRAND_CONFIG.intro,
      ...(input.intro ?? {}),
    },
    tutor: {
      ...DEFAULT_BRAND_CONFIG.tutor,
      ...(input.tutor ?? {}),
    },
    legal: {
      ...DEFAULT_BRAND_CONFIG.legal,
      ...(input.legal ?? {}),
    },
  };
}

export const BRAND_CONFIG = new InjectionToken<IBrandConfig>('BRAND_CONFIG');
