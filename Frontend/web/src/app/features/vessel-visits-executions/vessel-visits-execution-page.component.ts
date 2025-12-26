import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-vessel-visits-executions-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './vessel-visits-execution-page.component.html',
  styleUrls: ['./vessel-visits-execution-page.component.scss']
})
export class VesselVisitExecutionPageComponent {}
