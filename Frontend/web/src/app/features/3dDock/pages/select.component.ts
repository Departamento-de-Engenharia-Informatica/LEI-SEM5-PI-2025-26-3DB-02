import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DockService } from '../../docks/services/dock.service';
import { StorageAreaService } from '../../storage-areas/services/storage-area.service';
import { DockDto } from '../../docks/models/dock.dto';
import { StorageAreaDto } from '../../storage-areas/models/storage-area.dto';
import { VesselVisitService } from '../../vessel-visits/services/vessel-visit.service';
import { CreatingResourceDTO } from '../../resources/models/resource.dto';
import { ResourceService } from '../../resources/services/resource.service';
import {
  CargoManifestDto,
  VesselVisit3dDto
} from '../../vessel-visits/models/vessel-visit.dto';
import { MeService } from '../../../core/me.service';

type LayoutCell = number | string;

export interface DockPayload {
  layout: LayoutCell[][];
  metadata: SceneMetadata;
  storageAreas: StorageAreaDto[];
  vesselVisits: VesselVisit3dDto[];
  resources: CreatingResourceDTO[];
  config: {
    textures: any;
    colorTint?: number | null;
  };
}

export interface SceneMetadata {
  [key: string]: {
    type: string;
    name: string;
    id: string;
    description: string;
    data: any;
  };
}

@Component({
  standalone: true,
  selector: 'app-dock3d-create',
  imports: [CommonModule, FormsModule],
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss']
})
export class Dock3dSelectComponent {
  rows = 16;
  cols = 33;
  grid: LayoutCell[][] = [];

  /**
   * dockArea[r][c] = dockId string or null if it does not belong to any dock.
   */
  dockArea: (string | null)[][] = [];

  /**
   * Colors per dockId for legend and highlight.
   */
  dockColors: Record<string, string> = {};

  private isPainting = false;

  selectedWarehouseSize: '2x2' | '3x5' = '2x2';
  showWarehouseMenu = false;

  @ViewChild('gridWrapper') gridWrapper?: ElementRef<HTMLDivElement>;
  private isPanning = false;
  private lastPanX = 0;
  private lastPanY = 0;

  @ViewChild('port3dIframe') port3dIframe?: ElementRef<HTMLIFrameElement>;

  gridScale = 1;

  groundMode: 'S' | 'TUL' | 'TUR' | 'TDL' | 'TDR' = 'S';
  groundTypes: ('S' | 'TUL' | 'TUR' | 'TDL' | 'TDR')[] = ['S', 'TUL', 'TUR', 'TDL', 'TDR'];

  showGroundMenu = false;
  groundButton = false;

  /** TILE TYPES **/
  tileTypes = [
    { id: 'clear', label: 'clear', value: 0 },
    {
      id: 'ground',
      label: 'ground',
      value: 'S',
      subGround: ['S', 'TUL', 'TUR', 'TDL', 'TDR'] as const
    },
    { id: 'dock', label: 'dock', value: 'D' },
    { id: 'crane', label: 'crane', value: 3 },
    { id: 'container', label: 'container', value: '4R' },
    {
      id: 'warehouse',
      label: 'warehouse',
      value: 2,
      subWarehouse: ['2x2', '3x5'] as const
    },
    { id: 'vessel', label: 'vessel', value: 'v' }
  ];

  selectedTileId = 'ground';

  selectedTexture: 'Asphalt' | 'StoneBricks' = 'Asphalt';

  useColorTint = false;
  colorHex = '#cccccc';

  docks: DockDto[] = [];
  selectedDockId: string | null = null;
  selectedDock: DockDto | null = null;
  error: string | null = null;
  loading = false;

  // Totals and remaining
  availableCranes = 0;
  availableContainers = 0;
  availableWarehouses = 0;
  availableTrucks = 0;
  availableTerminalTractors = 0;

  // Split crane counts
  availableSTSShoreCranes = 0;
  availableYardCranes = 0;

  storageAreas: StorageAreaDto[] = [];
  vesselVisits: VesselVisit3dDto[] = [];
  resources: CreatingResourceDTO[] = [];
  sceneMetadata: SceneMetadata = {};

  // UI popup error
  uiErrorMessage: string | null = null;
  uiErrorVisible = false;

  previewCells: { row: number; col: number }[] = [];

  // Preset layouts for each dock, merged from the two commits
  private readonly PRESET_LAYOUTS: Record<string, { grid: LayoutCell[][]; dockArea: (string | null)[][] }> = {
    'Dock-FDR-1': {
      grid: [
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
      ],
      dockArea: [
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', 'Dock-FDR-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
      ]
    },
    'Dock-PMX-1': {
      grid: [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TDR', 'S', 'S', 'QC', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'TDL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 'S', 'S', '4R', '4R', '4R', '4R', '4R', 'YC', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 'S', 'S', '4R', '4R', '4R', '4R', 'YC', '4R', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'S', 'S', 'S', '4R', 'YC', '4R', '4R', '4R', '4R', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 'S', 'S', '4R', '4R', '4R', '4R', 'YC', '4R', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 'S', 'YC', '4R', '4R', '4R', '4R', '4R', '4R', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TUR', 'S', 'S', 'S', 'QC', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'TUL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      ],
      dockArea: [
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', 'Dock-PMX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
      ]
    },
    'Dock-PPX-1': {
      grid: [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TDR', 'S', 'QC', 'S', 'S', 'S', 'S', 'QC', 'S', 'S', 'S', 'S', 'S', 'TDL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 'TDR', 'S', 'S', 2, 2, 'S', '4R', '4R', 'YC', '4R', '4R', '4R', '4R', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 'TDR', 'S', '4R', 'S', 2, 2, 'S', '4R', '4R', '4R', '4R', '4R', '4R', 'YC', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 'S', '4R', 'TUL', 'TUR', 'S', 'S', 'QC', 'S', 'S', 'S', 'S', 'S', 'QC', 'S', 'S', 'S', 'TUL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 'S', '4R', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 'S', '4R', 'TDL', 'TDR', 'QC', 'S', 'S', 'S', 'QC', 'S', 'S', 'S', 'S', 'QC', 'S', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 'S', '4R', '4R', 'S', 2, 2, 2, 2, 2, 'S', '4R', '4R', 'YC', '4R', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 'TUR', 'S', '4R', 'S', 2, 2, 2, 2, 2, 'S', '4R', '4R', '4R', '4R', 'YC', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 'TUR', 'S', 2, 2, 2, 2, 2, 'S', '4R', 'YC', '4R', '4R', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TUR', 'S', 'S', 'S', 'S', 'S', 'QC', 'S', 'S', 'S', 'S', 'QC', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      ],
      dockArea: [
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', 'Dock-PPX-1', null, null, null, null, null, null, null, null, null]
      ]
    },
    'Dock-ULC-1': {
      grid: [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TDR', 'S', 'QC', 'S', 'QC', 'S', 'S', 'S', 'S', 'QC', 'S', 'S', 'S', 'TDL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 2, 'S', 'S', '4R', 'S', '4R', '4R', '4R', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 2, 'S', '4R', '4R', '4R', 'S', '4R', '4R', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 2, 2, 2, 'S', '4R', 'YC', '4R', 'YC', 'S', '4R', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', '4R', '4R', '4R', '4R', '4R', '4R', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 'S', 2, 2, 'S', 'S', '4R', '4R', '4R', '4R', 'S', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 2, 2, 'S', 2, 2, 'S', '4R', '4R', 'YC', '4R', 'YC', '4R', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'YC', '4R', '4R', '4R', 'S', '4R', 'S', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'TUR', 'S', 'QC', 'S', 'QC', 'S', 'S', 'S', 'S', 'S', 'QC', 'S', 'S', 'TUL', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      ],
      dockArea: [
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', 'Dock-ULC-1', null, null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
      ]
    }
  };

  constructor(
    private dockSvc: DockService,
    private storageAreaSvc: StorageAreaService,
    private vesselVisitSvc: VesselVisitService,
    private resourcesSvc: ResourceService,
    private me: MeService
  ) {
    this.buildInitialGrid();
  }

  private buildInitialGrid(): void {
    this.grid = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => 0 as LayoutCell)
    );

    this.dockArea = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => null as string | null)
    );
  }

  private get selectedTileValue(): LayoutCell {
    if (this.selectedTileId === 'ground') {
      return this.groundMode;
    }

    if (this.selectedTileId === 'vessel') {
      return 'v';
    }

    if (this.selectedTileId === 'dock') {
      return 0;
    }

    const def = this.tileTypes.find(t => t.id === this.selectedTileId);
    return def ? def.value : 0;
  }

  ngOnInit(): void {
    this.loadDocks();
  }

  private loadDocks(): void {
    this.loading = true;
    this.error = null;

    this.dockSvc.listAll().subscribe({
      next: docks => {
        this.docks = docks ?? [];
        this.loading = false;

        this.assignDockColors();

        if (!this.selectedDockId && this.docks.length) {
          this.onSelectDock(this.docks[0].id);
        } else if (this.selectedDockId) {
          this.selectedDock = this.docks.find(dock => dock.id === this.selectedDockId) ?? null;
          if (this.selectedDock) {
            this.recomputeResourceCountsForActiveDock();
          }
        }
      },
      error: err => {
        console.error('Error loading docks', err);
        this.error = 'Failed to load docks.';
        this.loading = false;
      }
    });
  }

  private assignDockColors(): void {
    const palette = [
      '#0ea5e9',
      '#22c55e',
      '#eab308',
      '#f97316',
      '#a855f7',
      '#f43f5e',
      '#14b8a6',
      '#6366f1'
    ];

    this.dockColors = {};
    this.docks.forEach((d, i) => {
      this.dockColors[d.id] = palette[i % palette.length];
    });
  }

  private generateMetadata() {
    this.sceneMetadata = {};
    let metaIndex = 0;

    for (const visit of this.vesselVisits) {
      const containersCount =
        visit.manifests?.flatMap(m => m.containers ?? []).length ?? 0;

      this.sceneMetadata[`vessel_${metaIndex++}`] = {
        type: 'vessel',
        id: visit.id,
        name: visit.id,
        description: `Vessel visiting dock ${visit.dockId?.entityID}`,
        data: {
          manifestCount: visit.manifests?.length ?? 0,
          containers: containersCount,
          eta: visit.eta,
          status: visit.status,
          justification: visit.justification
        }
      };
    }

    for (const resource of this.resources) {
      const type = this.mapResourceType(resource.resourceType);
      this.sceneMetadata[`resource_${metaIndex++}`] = {
        type,
        id: resource.name,
        name: resource.name ?? resource.resourceType,
        description: `${resource.resourceType} assigned to dock`,
        data: {
          status: resource.active ?? null,
          setupMinutes: resource.setupMinutes ?? null
        }
      };
    }

    for (const storage of this.storageAreas) {
      this.sceneMetadata[`storage_${metaIndex++}`] = {
        type: storage.type,
        id: storage.id,
        name: storage.id,
        description: `Storage area: ${storage.type}`,
        data: {
          capacityTEU: storage.maximumCapacity ?? null,
          dockLinks: storage.docks.map(d => d.id)
        }
      };
    }

    console.log('Generated Metadata:', this.sceneMetadata);
  }

  private mapResourceType(type: string): 'vessel' | 'crane' | 'container' | 'warehouse' {
    if (type.includes('Crane')) return 'crane';
    if (type.includes('Truck') || type.includes('Tractor')) return 'warehouse';
    return 'container';
  }

  private recomputeResourceCountsForActiveDock(): void {
    if (!this.selectedDockId || !this.selectedDock) return;

    const dockId = this.selectedDockId;

    let totalSTS = 0;
    let totalYard = 0;
    let totalTrucks = 0;
    let totalTractors = 0;

    this.selectedDock.resources.forEach(resource => {
      const t = resource.resourceType.toString();
      if (t === 'STS_Crane') {
        totalSTS++;
      } else if (t === 'Yard_Crane' || t === 'RTG_Crane' || t === 'RMG_Crane') {
        totalYard++;
      } else if (t === 'Truck') {
        totalTrucks++;
      } else if (t === 'Terminal_Tractor') {
        totalTractors++;
      }
    });

    let totalWarehouses = 0;
    this.storageAreas.forEach(storage => {
      if (storage.docks.some(d => d.id === dockId)) {
        if (storage.type === 'Warehouse' || storage.type === 'Yard') {
          totalWarehouses++;
        }
      }
    });

    let totalContainers = 0;
    this.vesselVisits.forEach(visit => {
      if (visit.dockId?.entityID !== dockId) return;
      visit.manifests?.forEach((manifest: CargoManifestDto) => {
        totalContainers += manifest.containers?.length ?? 0;
      });
    });

    let placedSTS = 0;
    let placedYard = 0;
    let placedContainers = 0;
    let placedWarehouses = 0;

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.dockArea[r]?.[c] !== dockId) continue;
        const cell = this.grid[r][c];

        if (cell === 'QC') {
          placedSTS++;
        } else if (cell === 'YC' || cell === 3) {
          placedYard++;
        } else if (typeof cell === 'string' && cell.startsWith('4')) {
          placedContainers++;
        } else if (cell === 2) {
          placedWarehouses++;
        }
      }
    }

    this.availableSTSShoreCranes = Math.max(0, totalSTS - placedSTS);
    this.availableYardCranes = Math.max(0, totalYard - placedYard);
    this.availableCranes = this.availableSTSShoreCranes + this.availableYardCranes;

    this.availableTrucks = totalTrucks;
    this.availableTerminalTractors = totalTractors;

    this.availableWarehouses = Math.max(0, totalWarehouses - placedWarehouses);
    this.availableContainers = Math.max(0, totalContainers - placedContainers);

    console.log('Recomputed for dock', dockId, {
      totalSTS,
      placedSTS,
      remainingSTS: this.availableSTSShoreCranes,
      totalYard,
      placedYard,
      remainingYard: this.availableYardCranes,
      totalContainers,
      placedContainers,
      remainingContainers: this.availableContainers,
      totalWarehouses,
      placedWarehouses,
      remainingWarehouses: this.availableWarehouses
    });
  }

  private updateAvailableResourcesFromDock(dock: DockDto): void {
    this.availableCranes = 0;
    this.availableTrucks = 0;
    this.availableTerminalTractors = 0;
    this.availableSTSShoreCranes = 0;
    this.availableYardCranes = 0;

    dock.resources.forEach(resource => {
      const t = resource.resourceType.toString();
      if (t === 'STS_Crane') {
        this.availableCranes++;
        this.availableSTSShoreCranes++;
      } else if (t === 'Yard_Crane' || t === 'RTG_Crane' || t === 'RMG_Crane') {
        this.availableCranes++;
        this.availableYardCranes++;
      } else if (t === 'Truck') {
        this.availableTrucks++;
      } else if (t === 'Terminal_Tractor') {
        this.availableTerminalTractors++;
      }
    });
  }

  onSelectDock(dockId: string | null): void {
    this.buildInitialGrid();

    this.selectedDockId = dockId;
    this.selectedDock = this.docks.find(d => d.id === dockId) ?? null;

    if (this.selectedDock) {
      const preset = this.PRESET_LAYOUTS[this.selectedDock.id];

      if (preset) {
        this.grid = preset.grid.map(row => [...row]);
        this.dockArea = preset.dockArea.map(row => [...row]);
        console.log(`Preset layout loaded for dock ${this.selectedDock.id}`);
      } else {
        console.log(`No preset layout for dock ${this.selectedDock.id}, using empty grid.`);
      }

      this.updateAvailableResourcesFromDock(this.selectedDock);
      this.loadStorageAreas();
      this.loadVesselVisits();
      this.recomputeResourceCountsForActiveDock();
      this.loadResources();
    } else {
      this.selectedDock = null;
    }
  }

  private loadStorageAreas(): void {
    if (this.selectedDock) {
      this.storageAreaSvc.getAll().subscribe({
        next: (storageAreas: StorageAreaDto[]) => {
          this.storageAreas = storageAreas.filter(storage =>
            storage.docks.some(dock => dock.id === this.selectedDockId)
          );
          this.updateAvailableResourcesFromStorageAreas();
          this.recomputeResourceCountsForActiveDock();
        },
        error: err => {
          console.error('Error loading storage areas', err);
          this.error = 'Failed to load storage areas.';
        }
      });
    }
  }

  private loadResources(): void {
    if (!this.selectedDock || !this.selectedDock.resources) return;
    this.resources = this.selectedDock.resources;
    this.recomputeResourceCountsForActiveDock();
  }

  private loadVesselVisits(): void {
    if (!this.selectedDock) return;

    this.vesselVisitSvc.getAllFor3d().subscribe({
      next: (visits: VesselVisit3dDto[]) => {
        this.vesselVisits = visits.filter(v => v.dockId?.entityID === this.selectedDockId);
        this.updateContainersFromVesselVisits();
        this.recomputeResourceCountsForActiveDock();
        this.generateMetadata();
      },
      error: () => {
        this.error = 'Failed to load vessel visits.';
      }
    });
  }

  private updateAvailableResourcesFromStorageAreas(): void {
    this.availableWarehouses = 0;

    this.storageAreas.forEach(storage => {
      if (storage.type === 'Warehouse' || storage.type === 'Yard') {
        this.availableWarehouses++;
      }
    });

    console.log('Available warehouses before subtracting placed:', this.availableWarehouses);
  }

  private updateContainersFromVesselVisits(): void {
    let total = 0;
    this.vesselVisits.forEach(visit => {
      visit.manifests?.forEach((manifest: CargoManifestDto) => {
        total += manifest.containers?.length ?? 0;
      });
    });
    this.availableContainers = total;
    console.log('Available containers from vessel visits before subtracting placed:', this.availableContainers);
  }

  selectTile(id: string) {
    this.selectedTileId = id;
    if (id !== 'ground') {
      this.showGroundMenu = false;
    }
  }

  selectGround(mode: 'S' | 'TUL' | 'TUR' | 'TDL' | 'TDR') {
    this.groundMode = mode;
    this.selectedTileId = 'ground';
    this.showGroundMenu = false;
  }

  toggleWarehouseMenu() {
    this.showWarehouseMenu = !this.showWarehouseMenu;
  }

  selectWarehouseSize(size: '2x2' | '3x5') {
    this.selectedWarehouseSize = size;
    this.selectedTileId = 'warehouse';
    this.showWarehouseMenu = false;
  }

  private showPopupError(message: string) {
    this.uiErrorMessage = message;
    this.uiErrorVisible = true;
  }

  closePopupError() {
    this.uiErrorVisible = false;
  }

  onCellMouseEnter(r: number, c: number) {
    if (this.selectedTileId === 'warehouse') {
      this.previewCells = this.calculatePreviewCells(r, c);
    }

    if (this.isPainting) {
      this.paintCell(r, c);
    }
  }

  calculatePreviewCells(row: number, col: number): { row: number; col: number }[] {
    const cells: { row: number; col: number }[] = [];
    const size = this.selectedWarehouseSize === '3x5' ? { rows: 3, cols: 5 } : { rows: 2, cols: 2 };

    for (let r = row; r < row + size.rows && r < this.rows; r++) {
      for (let c = col; c < col + size.cols && c < this.cols; c++) {
        cells.push({ row: r, col: c });
      }
    }

    return cells;
  }

  onCellMouseDown(event: MouseEvent, r: number, c: number) {
    if (event.button === 0) {
      this.isPainting = true;
      this.paintCell(r, c);
    } else if (event.button === 2) {
      event.preventDefault();
      this.startPan(event);
    }
  }

  @HostListener('window:mouseup')
  onMouseUp() {
    this.isPainting = false;
    this.isPanning = false;
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (this.isPainting) {
      this.paintAtMouse(event);
    } else if (this.isPanning) {
      this.panMove(event);
    }
  }

  private paintAtMouse(event: MouseEvent) {
    if (!this.gridWrapper) return;

    const wrapperRect = this.gridWrapper.nativeElement.getBoundingClientRect();
    const x = event.clientX - wrapperRect.left + this.gridWrapper.nativeElement.scrollLeft;
    const y = event.clientY - wrapperRect.top + this.gridWrapper.nativeElement.scrollTop;

    const cellSize = 24 * this.gridScale;

    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);

    if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
      this.paintCell(row, col);
    }
  }

  private isInsideActiveDock(r: number, c: number): boolean {
    if (!this.selectedDockId) return false;
    return this.dockArea[r]?.[c] === this.selectedDockId;
  }

  private isDockBorderCell(r: number, c: number): boolean {
    const dockId = this.dockArea[r]?.[c];
    if (!dockId) return false;

    const dirs = [
      [-1, 0], [1, 0],
      [0, -1], [0, 1]
    ];

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= this.rows || nc < 0 || nc >= this.cols) {
        return true;
      }
      if (this.dockArea[nr][nc] !== dockId) {
        return true;
      }
    }

    return false;
  }

  paintCell(r: number, c: number) {
    if (this.selectedTileId === 'dock') {
      if (!this.selectedDockId) {
        this.showPopupError('Select a dock first to paint its area.');
        return;
      }
      this.dockArea[r][c] = this.selectedDockId;
      return;
    }

    if (this.selectedTileId === 'clear') {
      this.clearTile(r, c);
      this.dockArea[r][c] = null;
      this.recomputeResourceCountsForActiveDock();
      return;
    }

    const current = this.grid[r][c];

    if (this.selectedTileId === 'crane') {
      if (current === 'QC' || current === 'YC' || current === 3) {
        return;
      }
    } else if (this.selectedTileId === 'container') {
      if (typeof current === 'string' && current.startsWith('4')) {
        return;
      }
    } else if (this.selectedTileId === 'warehouse') {
      if (current === 2) {
        return;
      }
    } else if (this.selectedTileId === 'vessel') {
      if (current === 'v' || current === 'V') {
        return;
      }
    }

    const isResource =
      this.selectedTileId === 'crane' ||
      this.selectedTileId === 'container' ||
      this.selectedTileId === 'warehouse' ||
      this.selectedTileId === 'vessel';

    if (isResource && !this.isInsideActiveDock(r, c)) {
      this.showPopupError('You can only place this item inside the active dock area.');
      return;
    }

    if (this.selectedTileId === 'crane') {
      const isBorder = this.isDockBorderCell(r, c);
      if (isBorder) {
        if (this.availableSTSShoreCranes <= 0) {
          this.showPopupError('No STS cranes left to place on the dock border.');
          return;
        }
      } else {
        if (this.availableYardCranes <= 0) {
          this.showPopupError('No Yard cranes left to place inside the dock area.');
          return;
        }
      }
    }

    if (this.selectedTileId === 'container' && this.availableContainers <= 0) {
      this.showPopupError('No containers available to place.');
      return;
    }
    if (this.selectedTileId === 'warehouse' && this.availableWarehouses <= 0) {
      this.showPopupError('No warehouses available to place.');
      return;
    }

    this.clearTile(r, c);

    if (this.selectedTileId === 'warehouse') {
      const size = this.selectedWarehouseSize === '3x5'
        ? { rows: 3, cols: 5 }
        : { rows: 2, cols: 2 };

      for (let rOffset = 0; rOffset < size.rows; rOffset++) {
        for (let cOffset = 0; cOffset < size.cols; cOffset++) {
          const row = r + rOffset;
          const col = c + cOffset;

          if (row < this.rows && col < this.cols) {
            this.grid[row][col] = 2;
          }
        }
      }

      this.availableWarehouses--;
      console.log('One warehouse placed, remaining warehouses before recompute:', this.availableWarehouses);
    } else if (this.selectedTileId === 'crane') {
      const isBorder = this.isDockBorderCell(r, c);
      const value: LayoutCell = isBorder ? 'QC' : 'YC';
      this.grid[r][c] = value;

      if (isBorder) {
        this.availableSTSShoreCranes--;
        console.log('Placed STS crane, remaining STS before recompute:', this.availableSTSShoreCranes);
      } else {
        this.availableYardCranes--;
        console.log('Placed Yard crane, remaining Yard before recompute:', this.availableYardCranes);
      }
      this.availableCranes--;
    } else {
      const v = this.selectedTileValue;
      this.grid[r][c] = v;

      if (this.selectedTileId === 'container') {
        this.availableContainers--;
        console.log('One container placed, remaining containers before recompute:', this.availableContainers);
      }
    }

    this.recomputeResourceCountsForActiveDock();
  }

  clearTile(r: number, c: number) {
    const tile = this.grid[r][c];

    if (tile === 3 || tile === 'YC') {
      this.availableYardCranes++;
      this.availableCranes++;
    } else if (tile === 'QC') {
      this.availableSTSShoreCranes++;
      this.availableCranes++;
    } else if (tile === '4D' || tile === '4R') {
      this.availableContainers++;
    } else if (tile === 2) {
      this.availableWarehouses++;
    }

    this.grid[r][c] = 0;
  }

  cellClass(cell: LayoutCell): string {
    if (cell === 0) {
      return 'grid-cell--empty';
    }

    if (typeof cell === 'string') {
      if (cell === 'S') return 'grid-cell--ground';
      if (cell === 'TUL') return 'grid-cell--ground-TUL';
      if (cell === 'TUR') return 'grid-cell--ground-TUR';
      if (cell === 'TDL') return 'grid-cell--ground-TDL';
      if (cell === 'TDR') return 'grid-cell--ground-TDR';
      if (cell.startsWith('4')) return 'grid-cell--container';
      if (cell === 'v' || cell === 'V') return 'grid-cell--vessel';
      if (cell === 'QC') return 'grid-cell--crane-quay';
      if (cell === 'YC') return 'grid-cell--crane-yard';
    }

    if (cell === 3) return 'grid-cell--crane';
    if (cell === 2) return 'grid-cell--warehouse';

    return 'grid-cell--empty';
  }

  dockAreaStyle(r: number, c: number) {
    const dockId = this.dockArea[r]?.[c];
    if (!dockId) return {};

    const color = this.dockColors[dockId] || '#e5e7eb';
    return {
      boxShadow: `inset 0 0 0 2px ${color}aa`
    };
  }

  dockChipColor(dockId: string) {
    const color = this.dockColors[dockId] || '#4b5563';
    return { backgroundColor: color };
  }

  startPan(event: MouseEvent) {
    this.isPanning = true;
    this.lastPanX = event.clientX;
    this.lastPanY = event.clientY;
  }

  private panMove(event: MouseEvent) {
    if (!this.gridWrapper) return;

    const dx = event.clientX - this.lastPanX;
    const dy = event.clientY - this.lastPanY;

    const el = this.gridWrapper.nativeElement;
    el.scrollLeft -= dx;
    el.scrollTop -= dy;

    this.lastPanX = event.clientX;
    this.lastPanY = event.clientY;
  }

  zoomIn() { this.gridScale = Math.min(2, this.gridScale + 0.1); }
  zoomOut() { this.gridScale = Math.max(0.4, this.gridScale - 0.1); }

  growGrid() { this.resizeGrid(2, 2); }
  shrinkGrid() { this.resizeGrid(-2, -2); }

  private resizeGrid(dr: number, dc: number) {
    const oldR = this.rows, oldC = this.cols;
    const newR = Math.max(1, oldR + dr);
    const newC = Math.max(1, oldC + dc);

    const rOff = Math.floor((newR - oldR) / 2);
    const cOff = Math.floor((newC - oldC) / 2);

    const newGrid: LayoutCell[][] = Array.from({ length: newR }, () =>
      Array.from({ length: newC }, () => 0 as LayoutCell)
    );

    const newDockArea: (string | null)[][] = Array.from({ length: newR }, () =>
      Array.from({ length: newC }, () => null as string | null)
    );

    for (let r = 0; r < oldR; r++) {
      for (let c = 0; c < oldC; c++) {
        const nr = r + rOff;
        const nc = c + cOff;
        if (nr >= 0 && nr < newR && nc >= 0 && nc < newC) {
          newGrid[nr][nc] = this.grid[r][c];
          newDockArea[nr][nc] = this.dockArea[r][c];
        }
      }
    }

    this.rows = newR;
    this.cols = newC;
    this.grid = newGrid;
    this.dockArea = newDockArea;
  }

  resetGrid() { this.buildInitialGrid(); }

  printLayout() {
    console.log('GRID LAYOUT');
    console.log(`rows=${this.rows}, cols=${this.cols}`);

    this.grid.forEach((row, rIdx) => {
      const line = row
        .map(cell => {
          if (typeof cell === 'string') {
            if (cell === 'S') return '.';
            if (cell === 'TUL') return '╔';
            if (cell === 'TUR') return '╗';
            if (cell === 'TDL') return '╚';
            if (cell === 'TDR') return '╝';
            if (cell.startsWith('4')) return '4';
            if (cell.toLowerCase() === 'v') return 'v';
            if (cell === 'QC') return 'Q';
            if (cell === 'YC') return 'Y';
            return cell[0];
          }

          if (cell === 0) return '.';
          if (cell === 2) return 'W';
          if (cell === 3) return 'C';
          return String(cell);
        })
        .join(' ');

      console.log(rIdx.toString().padStart(2, '0') + ' | ' + line);
    });

    console.log('DOCK AREAS');
    this.dockArea.forEach((row, rIdx) => {
      const line = row
        .map(v => (v ? '#' : '.'))
        .join(' ');
      console.log(rIdx.toString().padStart(2, '0') + ' | ' + line);
    });
  }

  sendLayoutTo3D() {
    const iframe = this.port3dIframe?.nativeElement;
    if (!iframe) {
      console.error('Iframe 3D ainda não está disponível');
      return;
    }

    const texturesConfig = this.buildTexturesConfig();
    const colorTint = this.useColorTint ? this.hexToNumber(this.colorHex) : null;

    // reload iframe to reset scene
    iframe.src = iframe.src;

    iframe.onload = () => {
      this.me.getMe().subscribe(user => {
        console.log('Logged user:', user);

        const win = iframe.contentWindow as any;
        if (!win || typeof win.initPortFromLayout !== 'function') {
          console.error('Função initPortFromLayout não encontrada no iframe (main.js carregou?)');
          return;
        }

        const payload: DockPayload = {
          layout: this.grid,
          metadata: this.sceneMetadata,
          storageAreas: this.storageAreas,
          vesselVisits: this.vesselVisits,
          resources: this.resources,
          config: {
            textures: texturesConfig,
            colorTint: colorTint
          }
        };

        // opcional, mas estava no commit
        win.currentUser = user;

        // assinatura que bate certo com o commit
        win.initPortFromLayout(
          this.grid,
          user,
          this.storageAreas,
          this.vesselVisits,
          this.resources,
          {
            textures: texturesConfig,
            colorTint
          }
        );

        // se no futuro quiseres usar o payload:
        // win.initPortFromLayout(payload);
      });
    };
  }


  private buildTexturesConfig() {
    if (this.selectedTexture === 'StoneBricks') {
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

  private hexToNumber(hex: string): number {
    return parseInt(hex.replace('#', '0x'), 16);
  }
}
