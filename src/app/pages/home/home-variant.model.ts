import type { IAgentCard } from '@dataclouder/ngx-agent-cards';
import type { ILesson } from '@dataclouder/ngx-lessons';
import type { BrandHomeVariant } from 'src/app/core/brand-config';

export type HomeVariant = BrandHomeVariant;

export const ACTIVE_HOME_VARIANT: HomeVariant = 'estaciones';

export interface HomeVariantOption {
  id: HomeVariant;
  label: string;
  icon: string;
  description: string;
}

export const HOME_VARIANT_OPTIONS: readonly HomeVariantOption[] = [
  {
    id: 'estaciones',
    label: 'Estaciones',
    icon: 'pi pi-bars',
    description: 'Pantallas verticales con scroll-snap tipo historias',
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'pi pi-th-large',
    description: 'Misión del día, accesos rápidos y carruseles compactos',
  },
  {
    id: 'ruta',
    label: 'Ruta',
    icon: 'pi pi-map',
    description: 'Camino secuencial conectado al Study Book y Grafo FSRS-6',
  },
];

export interface HomeFeedData {
  userName: string;
  brandName: string;
  guideCard: IAgentCard | null;
  dailyAgentCard: IAgentCard | null;
  agentCards: IAgentCard[];
  lessons: ILesson[];
  dueReviewCount: number;
  masteredCount: number;
  totalTracked: number;
  loading: boolean;
}
