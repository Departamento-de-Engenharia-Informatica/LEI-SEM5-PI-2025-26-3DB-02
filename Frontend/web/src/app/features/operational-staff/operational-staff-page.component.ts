import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-operational-staff-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './operational-staff-page.component.html',
  styleUrls: ['./operational-staff-page-component.scss']
})
export class OperationalStaffPageComponent {}
