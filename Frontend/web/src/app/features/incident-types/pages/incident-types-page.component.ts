import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-incident-types-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './incident-types-page.component.html',
  styleUrls: ['./incident-types-page.component.scss']
})
export class IncidentTypesPageComponent {}
