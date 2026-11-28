import { Injectable, inject, signal } from '@angular/core';
import type { IAgentCard } from '@dataclouder/ngx-agent-cards';
import { SectionTourService, characterFromActorCard } from '@dataclouder/ngx-tour';
import { BRAND_CONFIG } from '../core/brand-config';
import { AgentCardService } from './agent-card-service';

/**
 * Carga una sola vez la Actor Card guía del producto (por `BRAND_CONFIG.guideActorCardId`
 * o la primera tarjeta disponible) y la conecta a `SectionTourService.character` para que
 * acompañe los recorridos en `<dc-tour-stage />` y la bienvenida en `/intro`.
 */
@Injectable({
  providedIn: 'root',
})
export class TourGuideService {
  private readonly brand = inject(BRAND_CONFIG);
  private readonly agentCardService = inject(AgentCardService);
  private readonly sectionTour = inject(SectionTourService);

  public readonly guideCard = signal<IAgentCard | null>(null);
  private loadPromise: Promise<IAgentCard | null> | null = null;

  public ensureLoaded(): Promise<IAgentCard | null> {
    if (this.guideCard()) {
      return Promise.resolve(this.guideCard());
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = this.fetchGuideCard().finally(() => {
      this.loadPromise = null;
    });
    return this.loadPromise;
  }

  private async fetchGuideCard(): Promise<IAgentCard | null> {
    try {
      let card: IAgentCard | undefined;
      const configuredId = this.brand.guideActorCardId?.trim();
      if (configuredId) {
        const res = await this.agentCardService.findFilteredAgentCards({ filters: { id: configuredId }, rowsPerPage: 1 });
        card = (res as any)?.rows?.[0] as IAgentCard | undefined;
      }
      if (!card) {
        const list = await this.agentCardService.getRandomAgentCard();
        card = Array.isArray(list) ? list[0] : undefined;
      }

      if (!card) return null;

      this.guideCard.set(card);
      const tourChar = characterFromActorCard(card);
      if (tourChar) {
        this.sectionTour.character.set(tourChar);
      }
      return card;
    } catch {
      return null;
    }
  }
}
