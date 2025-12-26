import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-operations-plans-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './operations-plans-page.component.html',
  styleUrls: ['./operations-plans-page.component.scss']
})
export class OperationsPlansPageComponent {}
