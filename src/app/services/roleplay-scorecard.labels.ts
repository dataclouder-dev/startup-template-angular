import type { RoleplayScorecardLabels } from '@dataclouder/ngx-agent-cards';

export const ROLEPLAY_SCORECARD_LABELS_ES: RoleplayScorecardLabels = {
  title: 'Cómo te fue',
  levels: { exceeded: 'Superado', met: 'Cumplido', not_met: 'No cumplido', not_observed: 'Sin evidencia' },
  met: (met, total) => `${met} de ${total} criterios cumplidos`,
  strengths: 'Lo que funcionó',
  improvements: 'Lo que cambiaría',
  suggestion: 'La próxima vez',
  line: ref => `Línea ${ref}`,
  wholeLine: 'La línea completa que señaló el juez',
  messagesRead: count => `${count} mensajes leídos`,
  empty: 'Esta conversación todavía no tiene veredicto.',
  close: 'Cerrar',
};
