import {Component, ElementRef, HostListener, inject, OnInit, ViewChild} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {MeService} from '../../../core/me.service';
import {VesselService} from '../../vessels/services/vessel.service';
import {VesselVisitService} from '../../vessel-visits/services/vessel-visit.service';
import {ResourceService} from '../../resources/services/resource.service';
import {DockService} from '../../docks/services/dock.service';
import {StorageAreaService} from '../../storage-areas/services/storage-area.service';
import {VesselDto} from '../../vessels/models/vessel.dto';
import {StorageAreaDto} from '../../storage-areas/models/storage-area.dto';
import {VesselVisitDto} from '../../vessel-visits/models/vessel-visit.dto';
import {forkJoin} from 'rxjs';


type LayoutCell = number | string;

@Component({
  standalone: true,
  selector: 'app-dock3d-create',
  imports: [CommonModule, FormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class Dock3dCreateComponent implements OnInit {
  private vesselVisitSvc = inject(VesselVisitService);
  private storageAreaSvc = inject(StorageAreaService);
  private resourceSvc = inject(ResourceService);
  private dockSvc = inject(DockService);
  private vessels: VesselDto[] = [];
  private storageAreas: StorageAreaDto[] = [];
  private resources: any[] = [];
  private vesselVisits: VesselVisitDto[] = [];
  private me = inject(MeService);
  private technicalVesselService = inject(VesselService);
  private selectedDock: any = null;

  rows = 16;
  cols = 33;
  grid: LayoutCell[][] = [];

  // painting
  private isPainting = false;

  // pan like Google Maps
  @ViewChild('gridWrapper') gridWrapper?: ElementRef<HTMLDivElement>;
  private isPanning = false;
  private lastPanX = 0;
  private lastPanY = 0;

  // iframe of 3D viewer
  @ViewChild('port3dIframe') port3dIframe?: ElementRef<HTMLIFrameElement>;

  // zoom
  gridScale = 1;

  // dropdown ground
  groundMode: 'S' | 'TUL' | 'TUR' | 'TDL' | 'TDR' = 'S';
  showGroundMenu = false;

  /** TILE TYPES **/
  tileTypes = [
    {id: 'clear', label: 'clear', value: 0},
    {
      id: 'ground',
      label: 'ground',
      value: 'S',
      sub: ['S', 'TUL', 'TUR', 'TDL', 'TDR'] as const
    },
    {id: 'crane', label: 'crane', value: 3},
    {id: 'container', label: 'container', value: '4R'},
    {id: 'warehouse', label: 'warehouse', value: 2},
    {id: 'vessel', label: 'vessel', value: 'v'}
  ];

  selectedTileId = 'ground';

  // 🔹 Texture & color config for dock (UI state)
  selectedTexture: 'Asphalt' | 'StoneBricks' = 'Asphalt';

  // default grey (0xCCCCCC)
  useColorTint = false;
  colorHex = '#cccccc';

  constructor() {
    this.buildInitialGrid();
  }

  ngOnInit(): void {
    forkJoin({
      vessels: this.technicalVesselService.getAll(),
      areas: this.storageAreaSvc.getAll(),
      resources: this.resourceSvc.list(),
      visits: this.vesselVisitSvc.getAll(),
      docks: this.dockSvc.listAll()
    }).subscribe({
      next: (data) => {
        this.vessels = data.vessels ?? [];
        this.storageAreas = data.areas ?? [];
        this.resources = data.resources ?? [];
        this.vesselVisits = data.visits ?? [];
        this.selectedDock = data.docks?.find(d => d.id === 'Dock-FDR-1') || null;
        console.log('✅ Dados carregados para o modo Create');
      },
      error: (err) => console.error('Erro ao carregar dados:', err)
    });
  }

  private buildInitialGrid(): void {
    this.grid = Array.from({length: this.rows}, () =>
      Array.from({length: this.cols}, () => 0 as LayoutCell)
    );
  }

  private get selectedTileValue(): LayoutCell {
    if (this.selectedTileId === 'ground') {
      return this.groundMode;
    }
    return this.tileTypes.find(t => t.id === this.selectedTileId)?.value ?? 0;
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

  /** ============================
   *   PAINT + DRAG (brush)
   *  ============================ */
  onCellMouseDown(event: MouseEvent, r: number, c: number) {
    if (event.button === 0) {
      // paint
      this.isPainting = true;
      this.paintCell(r, c);
    } else if (event.button === 2) {
      // right button → pan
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

  paintCell(r: number, c: number) {
    let valueToPaint = this.selectedTileValue;

    if (this.selectedTileId === 'crane') {
      valueToPaint = this.checkIfIsQuayCrane(r, c) ? 'QC' : 'YC';
    }

    this.grid[r][c] = valueToPaint;
  }

  private checkIfIsQuayCrane(r: number, c: number): boolean {
    if (r === 0 || r === this.rows - 1 || c === 0 || c === this.cols - 1) {
      return true;
    }

    const neighbors = [
      [r-1, c-1], [r-1, c], [r-1, c+1],
      [r, c-1],           [r, c+1],
      [r+1, c-1], [r+1, c], [r+1, c+1]
    ];

    return neighbors.some(([nr, nc]) => {
      const cell = this.grid[nr][nc];
      return cell === 0 || cell === 'v' || cell === 'V';
    });
  }

  /** ============================
   *             PAN
   *  ============================ */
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

  /** ============================
   *            ZOOM
   *  ============================ */
  zoomIn() {
    this.gridScale = Math.min(2, this.gridScale + 0.1);
  }

  zoomOut() {
    this.gridScale = Math.max(0.4, this.gridScale - 0.1);
  }

  /** ============================
   *     GROW / SHRINK GRID
   *  ============================ */
  growGrid() {
    this.resizeGrid(2, 2);
  }

  shrinkGrid() {
    this.resizeGrid(-2, -2);
  }

  private resizeGrid(dr: number, dc: number) {
    const oldR = this.rows, oldC = this.cols;
    const newR = Math.max(1, oldR + dr);
    const newC = Math.max(1, oldC + dc);

    const rOff = Math.floor((newR - oldR) / 2);
    const cOff = Math.floor((newC - oldC) / 2);

    const newGrid: LayoutCell[][] = Array.from({length: newR}, () =>
      Array.from({length: newC}, () => 0 as LayoutCell)
    );

    for (let r = 0; r < oldR; r++) {
      for (let c = 0; c < oldC; c++) {
        const nr = r + rOff;
        const nc = c + cOff;
        if (nr >= 0 && nr < newR && nc >= 0 && nc < newC) {
          newGrid[nr][nc] = this.grid[r][c];
        }
      }
    }

    this.rows = newR;
    this.cols = newC;
    this.grid = newGrid;
  }

  /** ============================
   *            OTHER
   *  ============================ */
  resetGrid() {
    this.buildInitialGrid();
  }

  printLayout() {
    console.log('const layout = ', JSON.stringify(this.grid, null, 2));
  }

  cellClass(cell: LayoutCell) {
    if (cell === 0) return 'grid-cell--empty';

    if (typeof cell === 'string') {
      if (cell === 'v' || cell === 'V') return 'grid-cell--water';
      if (cell === 'S') return 'grid-cell--ground';
      if (cell === 'QC') return 'grid-cell--crane'; // Usa a cor da grua
      if (cell === 'YC') return 'grid-cell--crane'; // Usa a cor da grua
      if (cell === 'TUL') return 'grid-cell--ground-TUL';
      if (cell === 'TUR') return 'grid-cell--ground-TUR';
      if (cell === 'TDL') return 'grid-cell--ground-TDL';
      if (cell === 'TDR') return 'grid-cell--ground-TDR';
      if (cell.startsWith('4')) return 'grid-cell--container';
    }

    if (cell === 2) return 'grid-cell--warehouse';
    if (cell === 3 || cell === 'QC' || cell === 'YC') return 'grid-cell--crane';
    if (cell === 4) return 'grid-cell--container';

    return 'grid-cell--ground';
  }

  /** ============================
   *   TEXTURE CONFIG BUILDERS
   *  ============================ */
  private buildTexturesConfig() {
    if (this.selectedTexture === 'StoneBricks') {
      return {
        dock: {
          colorMap: 'textures/color/StoneBricks.jpg',
          roughnessMap: 'textures/roughness/StoneBricks.jpg',
          normalMap: 'textures/normal/StoneBricks.png',
          material: {roughness: 0.9, metalness: 0.1}
        }
      };
    }

    // Default: Asphalt
    return {
      dock: {
        colorMap: 'textures/color/Asphalt.png',
        roughnessMap: 'textures/roughness/Asphalt.png',
        normalMap: 'textures/normal/AsphaltGL.png',
        material: {roughness: 0.9, metalness: 0.1}
      }
    };
  }

  private hexToNumber(hex: string): number {
    // "#cccccc" -> 0xcccccc -> number
    return parseInt(hex.replace('#', '0x'), 16);
  }

  /** ============================
   *   SEND TO 3D VIEWER
   *  ============================ */
  sendLayoutTo3D() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell === 'QC' || cell === 'YC' || cell === 3) {
          this.grid[r][c] = this.checkIfIsQuayCrane(r, c) ? 'QC' : 'YC';
        }
      }
    }

    const iframe = this.port3dIframe?.nativeElement;
    if (!iframe) return;

    const texturesConfig = this.buildTexturesConfig();
    const colorTint = this.useColorTint ? this.hexToNumber(this.colorHex) : null;

    iframe.src = iframe.src;

    iframe.onload = () => {
      this.me.getMe().subscribe(user => {
        const win = iframe.contentWindow as any;
        if (!win || typeof win.initPortFromLayout !== 'function') return;

        win.currentUser = user;
        win.initPortFromLayout(
          this.grid,
          user,
          this.storageAreas,
          this.vesselVisits,
          this.resources,
          this.selectedDock,
          texturesConfig,
          colorTint,
          this.vessels
        );
      });
    };
  }
}
