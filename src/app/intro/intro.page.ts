import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { IonButton, IonContent, IonFooter, IonText, IonToolbar, IonicSlides } from '@ionic/angular/standalone';
import { BRAND_CONFIG } from '../core/brand-config';
import { RouteNames } from '../core/enums';

@Component({
  selector: 'app-intro',
  templateUrl: './intro.page.html',
  styleUrls: ['./intro.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonText, IonButton, IonFooter, IonContent, IonToolbar, RouterModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class IntroPage {
  public readonly brand = inject(BRAND_CONFIG);
  public readonly routeNames = RouteNames;
  public readonly swiperModules = [IonicSlides];
}
