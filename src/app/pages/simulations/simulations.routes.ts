import { Routes } from '@angular/router';
import { adminOnlyGuard } from '../../services/local-jwt-user.guard';

export const SIMULATIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./simulations-router.component').then(m => m.SimulationsRouterComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./simulation-lobby/simulation-lobby').then(m => m.SimulationLobbyPage),
      },
      {
        path: 'new',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./simulation-editor/simulation-editor.page').then(m => m.SimulationEditorPage),
      },
      {
        path: 'edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./simulation-editor/simulation-editor.page').then(m => m.SimulationEditorPage),
      },
      {
        path: 'edit/:id',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./simulation-editor/simulation-editor.page').then(m => m.SimulationEditorPage),
      },
      {
        path: 'details/:id',
        loadComponent: () => import('./simulation-details/simulation-details.page').then(m => m.SimulationDetailsPage),
      },
    ],
  },
];
