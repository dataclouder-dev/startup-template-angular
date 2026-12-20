import type { RoleplayParticipant, RoleplaySimulationPreview } from '@dataclouder/ngx-agent-cards';

export type SimulationQuickFilter = 'all' | 'narrative';

export interface SimulationPracticeLink {
  commands: string[];
  queryParams?: Record<string, string>;
}

export function simulationCharacters(simulation: RoleplaySimulationPreview): RoleplayParticipant[] {
  return (simulation.seats ?? []).filter(seat => seat.driver === 'llm');
}

export function simulationPersonSeat(simulation: RoleplaySimulationPreview): RoleplayParticipant | undefined {
  return (simulation.seats ?? []).find(seat => seat.driver === 'human');
}

export function simulationHostCardId(simulation: RoleplaySimulationPreview): string | undefined {
  return simulationCharacters(simulation).find(seat => seat.agentCardId)?.agentCardId;
}

export function simulationPracticeLink(simulation: RoleplaySimulationPreview): SimulationPracticeLink | null {
  const cardId = simulationHostCardId(simulation);
  if (!cardId) return null;
  return {
    commands: ['/page/stack/chat', cardId],
    queryParams: { simulation: simulation.id },
  };
}

export function filterSimulations(
  list: readonly RoleplaySimulationPreview[],
  search: string,
  quickFilter: SimulationQuickFilter,
): RoleplaySimulationPreview[] {
  const query = search.trim().toLowerCase();
  return list.filter(sim => {
    if (quickFilter === 'narrative' && !sim.world) return false;
    if (!query) return true;
    const haystack = [
      sim.name,
      sim.description,
      sim.place?.name,
      sim.world?.phaseLabel,
      ...(sim.criteria ?? []),
      ...(sim.seats ?? []).flatMap(seat => [seat.name, seat.role]),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}

export function formatSimulationLanguage(language: string | undefined): string | null {
  const code = (language ?? '').trim().toLowerCase();
  if (!code) return null;
  if (code === 'es' || code === 'español') return 'Español';
  if (code === 'en' || code === 'english') return 'Inglés';
  if (code === 'fr') return 'Francés';
  if (code === 'pt') return 'Portugués';
  return language!.trim();
}
