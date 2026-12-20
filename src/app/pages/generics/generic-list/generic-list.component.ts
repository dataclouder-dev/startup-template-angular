import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CardModule } from '@openng/optimus-ui/card';
import { ButtonModule } from '@openng/optimus-ui/button';

import { DCFilterBarComponent, QuickTableComponent, EntityBaseListV2Component } from '@dataclouder/ngx-core';
import { GenericService } from '../generics.service';
import { IGeneric } from '../models/generics.model';
import { RouterModule } from '@angular/router';
import { SpeedDialModule } from '@openng/optimus-ui/speeddial';
import { MenuItem } from '@openng/optimus-ui/api';
import { DatePipe, SlicePipe } from '@angular/common';
import { PaginatorModule } from '@openng/optimus-ui/paginator';
import { TableModule } from '@openng/optimus-ui/table';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { UserService } from '@dataclouder/ngx-users';

@Component({
  selector: 'app-generic-list',
  imports: [
    CardModule,
    ButtonModule,
    DCFilterBarComponent,
    SpeedDialModule,
    DatePipe,
    SlicePipe,
    PaginatorModule,
    RouterModule,
    TableModule,
    QuickTableComponent,
    SkeletonModule,
  ],
  templateUrl: './generic-list.component.html',
  host: {
    class: 'block h-full',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GenericListComponent extends EntityBaseListV2Component<IGeneric> implements OnInit {
  protected override entityCommunicationService = inject(GenericService);
  public userService = inject(UserService);

  getCustomButtons(item: any): MenuItem[] {
    return [
      {
        tooltipOptions: { tooltipLabel: 'Ver detalles', tooltipPosition: 'bottom' },
        icon: 'pi pi-eye',
        command: () => this.doAction({ item, action: 'view' }),
      },
      {
        label: 'Editar',
        icon: 'pi pi-pencil',
        command: () => this.doAction({ item, action: 'edit' }),
      },
      {
        label: 'Eliminar',
        icon: 'pi pi-trash',
        command: () => this.doAction({ item, action: 'delete' }),
      },
    ];
  }
}
