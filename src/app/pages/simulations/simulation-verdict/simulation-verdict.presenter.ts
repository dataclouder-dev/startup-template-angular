import { ApplicationRef, createComponent, DOCUMENT, EnvironmentInjector, inject, Injectable } from '@angular/core';
import type { RoleplayScorecard, RoleplayScorecardContext, RoleplayScorecardPresenter } from '@dataclouder/ngx-agent-cards';
import { SimulationVerdictComponent } from './simulation-verdict';

/** Presents the judge's scorecard as a full-screen overlay attached to <body>. */
@Injectable({ providedIn: 'root' })
export class SimulationVerdictPresenter implements RoleplayScorecardPresenter {
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);
  private readonly document = inject(DOCUMENT);

  present(scorecard: RoleplayScorecard, context: RoleplayScorecardContext): void {
    const ref = createComponent(SimulationVerdictComponent, { environmentInjector: this.injector });
    ref.setInput('scorecard', scorecard);
    ref.setInput('context', context);
    const subscription = ref.instance.closed.subscribe(() => {
      subscription.unsubscribe();
      this.appRef.detachView(ref.hostView);
      ref.destroy();
    });
    this.appRef.attachView(ref.hostView);
    this.document.body.appendChild(ref.location.nativeElement);
  }
}
