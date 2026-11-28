import type { TourStep } from '@dataclouder/ngx-tour';

/**
 * Recorrido guiado principal de `startup-template` usando `@dataclouder/ngx-tour` (driver.js)
 * con soporte para personaje Live2D / PNGTuber de Actor Card (`<dc-tour-stage />`).
 */
export const stepsIntro: TourStep[] = [
  {
    title: '¡Bienvenido a tu espacio de práctica!',
    body: 'En menos de un minuto te muestro dónde están tus lecciones, las simulaciones con IA y tu suscripción.',
    expression: 'saludo',
  },
  {
    anchor: 'nav-home',
    title: 'Tu inicio diario',
    body: 'Aquí ves tus recomendaciones del día y tu progreso reciente para retomar justo donde lo dejaste.',
    side: 'top',
    expression: 'idea',
  },
  {
    anchor: 'nav-lessons',
    title: 'Lecciones interactivas',
    body: 'Completa ejercicios prácticos evaluados al instante para construir dominio paso a paso.',
    side: 'top',
    expression: 'idea',
  },
  {
    anchor: 'nav-agents',
    title: 'Práctica conversacional con IA',
    body: 'Entrena situaciones reales con personajes interactivos y recibe retroalimentación en tiempo real.',
    side: 'top',
    expression: 'ok',
  },
];
