import { ChangeDetectionStrategy, Component } from '@angular/core';

import { DialogModule } from '@openng/optimus-ui/dialog';
import { ButtonModule } from '@openng/optimus-ui/button';

import { ExampleSlideComponent } from 'src/app/components/example-slide/example-slide.component'; // Import the example slide component

@Component({
  selector: 'app-test',
  standalone: true,
  imports: [DialogModule, ButtonModule],
  templateUrl: './test.component.html',
  styleUrl: './test.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TestComponent {
  // Renamed: Component type for the reusable slider
  exampleSlideComponentType = ExampleSlideComponent;

  isDialogVisible: boolean = false;
}
