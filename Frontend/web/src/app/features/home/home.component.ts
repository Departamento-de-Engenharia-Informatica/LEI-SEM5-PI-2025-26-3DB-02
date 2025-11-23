import {
  AfterViewInit,
  Component,
  ElementRef,
  ViewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgClass, NgFor, NgIf, NgStyle } from '@angular/common';
import { InViewDirective } from '../../shared/in-view.directive';

type Member = { name: string; role: string; avatar?: string; linkedin?: string; github?: string };

type Announcement = {
  title: string;
  subtitle?: string;
  image: string;
  variant: 'dark' | 'light' | 'neutral';
  badge?: string;
  link?: string | any[];
  external?: string;
};

type LayoutCell = number | string;

@Component({
  standalone: true,
  selector: 'app-home',
  imports: [RouterLink, NgFor, NgIf, NgStyle, InViewDirective, NgClass],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements AfterViewInit {
  port = 'assets/image/port.png';

  @ViewChild('homePort3dIframe')
  homePort3dIframe?: ElementRef<HTMLIFrameElement>;

  /** ---- 3D PRESET CONFIG (you can tweak this) ---- */

  private readonly rows = 16;
  private readonly cols = 33;

  /** Example: simple ground with a small dock strip + cranes + vessel */
    // At the top of the component (or near the method)
  private readonly presetGrid: LayoutCell[][] = [
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','QC'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','QC'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','QC'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','QC'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S', 2, 2, 2, '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','QC'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','QC'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','QC'],
    ['S','S','S','S', '4D','S','4D','S','4D','S','4D','S','4D','S','S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 2, 2, 2, 'S', 'S', 'S', 'S', 's', 'S', 'S','TUL'],
    ['S', 'S', 'S', 'S', 2, 2, 2, 'S', 'S', 'S', 'S','TUL',   0,   0,   0],
    ['S', 'S', 'S', 'S', 2, 2, 2, 'S', 'S', 'S','TUL',   0,   0,   0,   0],
    ['S', 'S', 'S', 'S', 2, 2, 2, 'S', 'S', 'TUL',   0,   0,   0,   0,   0],
    ['S',   2,   2, 'S', 2, 2, 2, 'S','TUL',   0,   0,   0,   0,   0,   0],
    ['S',   2,   2, 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0],
    ['S',   2,   2, 'S', 'S', 'S', 'S',  0,   0,   0,   0,   0,   0,   0,   0],
    ['S',   2,   2, 'S', 'S', 'S', 'S','TDL',   0,   0,   0,   0,   0,   0,   0],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','S', 'TDL',   0,   0,   0,   0,   0,   0],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','S', 'S', 'TDL',   0,   0,   0,   0,   0],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','S', 'S', 'S','TDL',    0,   0,   0,   0],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','S', 'S', 'S', 'S','TDL',    0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','S', 'S', 'S', 'S',  'S','TDL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','S', 'S', 'S', 'S', 'S', 'S','TDL',    0,   0,   0,   0,   0,   0,   0,   0,   0,  0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','S', 'S', 'S', 'S', 'S', 'S', 'S', 'TDL',   0,   0,   0,   0,   0,   0,   0,   0,  0,   0,   0,   0, 'S', 'S', 'S','4R','4R','4R','4R','4R','4R','4R','4R','4R', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',   'S',   0,   0,   0,   0,   0,   0,   0,   0, 0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', '4R','4R','4R','4R','4R','4R','4R','4R','4R', 'S', 'S', 'S','S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,  0,   0,   0,   0, 'S', 'S', 'S', '4R','4R','4R','4R','4R','4R','4R','4R','4R', 'S', 'S', 'S','QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,  0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', '4R','4R','4R','4R','4R','4R','4R','4R','4R', 'S', 'S', 'S','S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S','TUL',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', '4R','4R','4R','4R','4R','4R','4R','4R','4R', 'S', 'S', 'S','S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,  0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S',   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', '4R','4R','4R','4R','4R','4R','4R','4R','4R', 'S', 'S', 'S','S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S',   0,   0,   0,   0,   0,   0,   0,  0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'QC'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
    ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S',  'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'],
  ];

  // And replace your old function with:
  private buildPresetGrid(): LayoutCell[][] {
    // 1️⃣ Find the longest row
    const maxCols = this.presetGrid.reduce(
      (max, row) => Math.max(max, row.length),
      0
    );

    // 2️⃣ Clone each row and pad with 0s until it reaches maxCols
    return this.presetGrid.map(row => {
      const padded = [...row];
      while (padded.length < maxCols) {
        padded.push(0);
      }
      return padded;
    });
  }



  /** Same texture structure you use in Dock3dSelectComponent */
  private buildTexturesConfig() {
    // Pick whichever you want as default
    const useStoneBricks = false;

    if (useStoneBricks) {
      return {
        dock: {
          colorMap: 'textures/color/StoneBricks.jpg',
          roughnessMap: 'textures/roughness/StoneBricks.jpg',
          normalMap: 'textures/normal/StoneBricks.png',
          material: { roughness: 0.9, metalness: 0.1 }
        }
      };
    }

    return {
      dock: {
        colorMap: 'textures/color/Asphalt.png',
        roughnessMap: 'textures/roughness/Asphalt.png',
        normalMap: 'textures/normal/AsphaltGL.png',
        material: { roughness: 0.9, metalness: 0.1 }
      }
    };
  }

  /** Hero tint color (change to whatever you want) */
  private readonly heroColorHex = '#0f172a'; // dark blue
  private get heroColorTint(): number | null {
    return this.hexToNumber(this.heroColorHex);
  }

  private hexToNumber(hex: string): number {
    return parseInt(hex.replace('#', '0x'), 16);
  }

  /** ---- Angular lifecycle ---- */

  ngAfterViewInit(): void {
    this.sendPresetLayoutTo3D();
  }


  /** Send your manual grid + textures + color to the three.js viewer */
  /*private sendPresetLayoutTo3D(): void {
    const iframe = this.homePort3dIframe?.nativeElement;
    if (!iframe) return;

    const grid = this.buildPresetGrid();
    const textures = this.buildTexturesConfig();
    const colorTint = null;

    const tryInit = () => {
      const window = iframe.contentWindow as any;
      if (window && typeof window.initPortFromLayout === 'function') {
        window.initPortFromLayout(grid, {
          textures,
          colorTint
        });
      } else {
        console.error('initPortFromLayout not found in home iframe – is main.js exposing it?');
      }
    };

    // If iframe is already loaded, try immediately; otherwise wait for onload
    if (iframe.contentWindow && iframe.contentDocument?.readyState === 'complete') {
      tryInit();
    } else {
      iframe.onload = () => tryInit();
    }
  }*/

  private sendPresetLayoutTo3D(): void {
    const iframe = this.homePort3dIframe?.nativeElement;
    if (!iframe) return;

    const grid = this.buildPresetGrid();
    const textures = this.buildTexturesConfig();
    const colorTint = null;

    const tryInit = () => {
      const win = iframe.contentWindow as any;
      if (!win) {
        console.error('iframe contentWindow not ready');
        return;
      }

      if (typeof win.initPortFromLayout === 'function') {
        console.log('initPortFromLayout FOUND in iframe, sending grid');
        win.initPortFromLayout(grid, {
          textures,
          colorTint
        });
      } else {
        console.warn('initPortFromLayout not ready yet, retrying...');
        setTimeout(tryInit, 100);
      }
    };

    if (iframe.contentDocument?.readyState === 'complete') {
      tryInit();
    } else {
      iframe.onload = () => tryInit();
    }
  }




  /** ---- existing Home data ---- */

  announcements: Announcement[] = [
    {
      title: 'Docks',
      subtitle: 'Schedule, assign and monitor dock usage with live coordination.',
      image: 'assets/image/dock.jpg',
      link: '/app/docks',
      badge: 'Updated',
      variant: 'dark' as const
    },
    {
      title: 'Storage Areas',
      subtitle: 'Manage cargo storage efficiently with space tracking and allocation tools.',
      image: 'assets/image/storage-area.webp',
      link: '/app/storage-areas',
      variant: 'neutral' as const
    },
    {
      title: 'Resources',
      subtitle: 'Coordinate cranes, vehicles and operators — all in one dashboard.',
      image: 'assets/image/resource.jpg',
      link: '/app/resources',
      variant: 'neutral' as const
    },
    {
      title: 'Operational Staff',
      subtitle: 'Track qualifications, roles and real-time availability across shifts.',
      image: 'assets/image/staff.jpg',
      link: '/app/operational-staff',
      variant: 'dark' as const,
      badge: 'Team Management'
    }
  ];

  members: Member[] = [
    {name: 'Diogo Gonçalves', role: 'Project Leader • Backend', avatar: 'assets/team/diogo.jpg', linkedin: '', github: ''},
    {name: 'Daniel Novo', role: 'Integration • UX', avatar: 'assets/team/daniel.png', linkedin: '', github: ''},
    {name: 'Rui Cordeiro', role: 'Frontend • DevOps', avatar: 'assets/team/rui.png', linkedin: '', github: ''},
    {name: 'Paulo Mendes', role: '3D Visualization • Data', avatar: 'assets/team/paulo.png', linkedin: '', github: ''},
    {name: 'Tomás Coutinho', role: 'QA • Systems Management', avatar: 'assets/team/tomas.png', linkedin: '', github: ''},
  ];
}
