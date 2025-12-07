import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-dock3d-view',
  imports: [CommonModule],
  templateUrl: './view.component.html',
  styleUrls: ['./view.component.scss']
})
export class Dock3dViewComponent implements AfterViewInit {

  @ViewChild('port3dIframe') port3dIframe?: ElementRef<HTMLIFrameElement>;

  ngAfterViewInit(): void {
    // Viewer is loaded by the iframe src attribute.
    // If needed, you can hook extra logic here (e.g., send layout data).
  }

  // Reloads the 3D viewer iframe
  reloadViewer(): void {
    const iframe = this.port3dIframe?.nativeElement;
    if (!iframe) return;

    iframe.src = iframe.src;
  }
}
