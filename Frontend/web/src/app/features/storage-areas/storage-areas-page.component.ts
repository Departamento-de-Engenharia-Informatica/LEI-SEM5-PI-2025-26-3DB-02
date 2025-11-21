import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-storage-area-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './storage-areas-page.component.html',
  styleUrls: ['./storage-areas-page.component.scss']
})
export class StorageAreasPageComponent {}
