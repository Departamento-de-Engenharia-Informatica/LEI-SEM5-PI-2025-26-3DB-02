import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-complementary-tasks-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './complementary-tasks-page.component.html',
  styleUrls: ['./complementary-tasks-page.component.scss']
})
export class ComplementaryTasksPageComponent {}
