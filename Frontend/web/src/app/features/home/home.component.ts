import {
  AfterViewInit,
  Component,
  ElementRef, inject,
  ViewChild
} from '@angular/core';
import {RouterLink} from '@angular/router';
import {NgClass, NgFor, NgIf, NgStyle} from '@angular/common';
import {InViewDirective} from '../../shared/in-view.directive';
import {VesselVisitService} from '../vessel-visits/services/vessel-visit.service';
import {VesselService} from '../vessels/services/vessel.service';
import {StorageAreaService} from '../storage-areas/services/storage-area.service';
import {MeService} from '../../core/me.service';
import {VesselDto} from '../vessels/models/vessel.dto';
import {StorageAreaDto} from '../storage-areas/models/storage-area.dto';
import {ResourceService} from '../resources/services/resource.service';
import {DockService} from '../docks/services/dock.service';
import {forkJoin} from 'rxjs';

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
  private vesselService = inject(VesselVisitService);
  private technicalVesselService = inject(VesselService);
  private dockSvc = inject(DockService);
  private storageAreaSvc = inject(StorageAreaService);
  private resourceSvc = inject(ResourceService);
  private me = inject(MeService);
  private vessels: VesselDto[] = [];
  private storageAreas: StorageAreaDto[] = [];
  private resources: any[] = [];
  private selectedDock: any = null;

  port = 'assets/image/port.png';

  @ViewChild('homePort3dIframe')
  homePort3dIframe?: ElementRef<HTMLIFrameElement>;

  private readonly presetGrid: LayoutCell[][] = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TDR', 'S', 'S', 'QC', 'S', 'S', 'S', 'QC', 'S', 'S', 'QC', 'S', 'S', 'TDL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 'S', 'S', '4R', 'YC', '4R', '4R', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 'S', 'S', '4R', '4R', '4R', 'YC', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', '4R', '4R', '4R', '4R', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 2, 'S', '4R', 'YC', '4R', 'YC', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 2, 'S', '4R', '4R', '4R', '4R', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 2, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TUR', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'TUL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  ];

  private buildPresetGrid(): LayoutCell[][] {
    const maxCols = this.presetGrid.reduce(
      (max, row) => Math.max(max, row.length),
      0
    );

    return this.presetGrid.map(row => {
      const padded = [...row];
      while (padded.length < maxCols) {
        padded.push(0);
      }
      return padded;
    });
  }

  private buildTexturesConfig() {
    const useStoneBricks = false;

    if (useStoneBricks) {
      return {
        dock: {
          colorMap: 'textures/color/StoneBricks.jpg',
          roughnessMap: 'textures/roughness/StoneBricks.jpg',
          normalMap: 'textures/normal/StoneBricks.png',
          material: {roughness: 0.9, metalness: 0.1}
        }
      };
    }

    return {
      dock: {
        colorMap: 'textures/color/Asphalt.png',
        roughnessMap: 'textures/roughness/Asphalt.png',
        normalMap: 'textures/normal/AsphaltGL.png',
        material: {roughness: 0.9, metalness: 0.1}
      }
    };
  }

  ngAfterViewInit(): void {
    forkJoin({
      vessels: this.technicalVesselService.getAll(),
      areas: this.storageAreaSvc.getAll(),
      resources: this.resourceSvc.list(),
      docks: this.dockSvc.listAll(),
      visits: this.vesselService.getAllFor3d()
    }).subscribe({
      next: (data) => {
        this.vessels = data.vessels ?? [];
        this.storageAreas = data.areas ?? [];
        this.resources = data.resources ?? [];
        this.selectedDock = data.docks?.find(d => d.id === 'Dock-FDR-1') || null;
        this.sendPresetLayoutTo3D(data.visits);
      },
      error: (err) => {
        console.error('Error for 3D:', err);
        this.sendPresetLayoutTo3D([]);
      }
    });
  }

  private sendPresetLayoutTo3D(vesselVisits: any[]): void {
    const iframe = this.homePort3dIframe?.nativeElement;
    if (!iframe) return;

    const grid = this.buildPresetGrid();
    const textures = this.buildTexturesConfig();

    const tryInit = () => {
      const win = iframe.contentWindow as any;
      if (win && typeof win.initPortFromLayout === 'function') {

        this.me.getMe().subscribe(user => {
          win.currentUser = user;
          win.initPortFromLayout(
            grid,                // 1. layout
            user,                // 2. user
            this.storageAreas,   // 3. storageAreas
            vesselVisits,        // 4. vesselVisits
            this.resources,      // 5. resources
            this.selectedDock,   // 6. dock (FIXO: Dock-FDR-1)
            textures,            // 7. texturesConfig
            null,                // 8. colorTint
            this.vessels         // 9. technical vessels
          );
        });
      } else {
        setTimeout(tryInit, 100);
      }
    };

    tryInit();
  }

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
    {
      name: 'Diogo Gonçalves',
      role: 'Project Leader • Backend',
      avatar: 'assets/team/diogo.jpg',
      linkedin: '',
      github: ''
    },
    {name: 'Daniel Novo', role: 'Integration • UX', avatar: 'assets/team/daniel.png', linkedin: '', github: ''},
    {name: 'Rui Cordeiro', role: 'Frontend • DevOps', avatar: 'assets/team/rui.png', linkedin: '', github: ''},
    {name: 'Paulo Mendes', role: '3D Visualization • Data', avatar: 'assets/team/paulo.png', linkedin: '', github: ''},
    {
      name: 'Tomás Coutinho',
      role: 'QA • Systems Management',
      avatar: 'assets/team/tomas.png',
      linkedin: '',
      github: ''
    },
  ];
}
