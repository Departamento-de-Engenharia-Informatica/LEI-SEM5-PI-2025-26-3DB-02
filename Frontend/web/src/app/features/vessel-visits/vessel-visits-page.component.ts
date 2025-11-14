import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-vessel-visits-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './vessel-visits-page.component.html',
  styleUrls: ['./vessel-visits-page.component.scss']
})
export class VesselVisitPageComponent {}
