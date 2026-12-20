import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-simulations-router',
  standalone: true,
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { display: block; height: 100%; }`,
  template: `<router-outlet />`,
})
export class SimulationsRouterComponent {}
