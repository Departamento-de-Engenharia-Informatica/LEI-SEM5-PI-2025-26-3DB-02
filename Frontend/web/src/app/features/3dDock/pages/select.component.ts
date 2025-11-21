import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DockService } from '../../docks/services/dock.service';
import { StorageAreaService } from '../../storage-areas/services/storage-area.service';  // Import StorageAreaService
import { DockDto } from '../../docks/models/dock.dto';
import { StorageAreaDto, Storagetype } from '../../storage-areas/models/storage-area.dto'; // Import StorageAreaDto and Storagetype
import { VesselVisitService  } from '../../vessel-visits/services/vessel-visit.service';
import { VesselVisitDto, CargoManifestDto, ContainerDto } from '../../vessel-visits/models/vessel-visit.dto';


type LayoutCell = number | string;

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

  private isPainting = false;

  selectedWarehouseSize: '2x2' | '3x5' = '2x2'; // Default warehouse size is 2x2
  showWarehouseMenu = false; // Added to toggle warehouse size menu visibility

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
    { id: 'crane', label: 'crane', value: 3 },
    { id: 'container', label: 'container', value: '4R' },
    {
      id: 'warehouse',
      label: 'warehouse',
      value: 2,
      subWarehouse: ['2x2', '3x5'] as const // Warehouse sizes available for selection
    },
    { id: 'vessel', label: 'vessel', value: 'v' }
  ];

  selectedTileId = 'ground';

  // Texture & color config for dock (UI state)
  selectedTexture: 'Asphalt' | 'StoneBricks' = 'Asphalt';

  useColorTint = false;
  colorHex = '#cccccc';

  // Docks and Resources
  docks: DockDto[] = [];
  selectedDockId: string | null = null;
  selectedDock: DockDto | null = null;
  error: string | null = null;
  loading = false;

  // Track available resources (cranes, containers, etc.)
  availableCranes = 0;
  availableContainers = 0;
  availableWarehouses = 0;
  availableTrucks = 0;
  availableTerminalTractors = 0;

  // Storage areas
  storageAreas: StorageAreaDto[] = [];

  // vessel visit
  vesselVisits: VesselVisitDto[] = [];
  constructor(
    private dockSvc: DockService,
    private storageAreaSvc: StorageAreaService,
    private vesselVisitSvc: VesselVisitService
  ) {
    this.buildInitialGrid();
  }

  private buildInitialGrid(): void {
    this.grid = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => 0 as LayoutCell)
    );
  }

  private get selectedTileValue(): LayoutCell {
    if (this.selectedTileId === 'ground') {
      return this.groundMode;
    }

    return this.tileTypes.find(t => t.id === this.selectedTileId)?.value ?? 0;
  }

  // Update available resources from selectedDock (resources are part of the selectedDock object)
  ngOnInit(): void {
    this.loadDocks();
  }

  private loadDocks(): void {
    this.loading = true;
    this.error = null;

    this.dockSvc.listAll().subscribe({
      next: (docks) => {
        this.docks = docks ?? [];
        this.loading = false;

        // After loading docks, count the resources of the selected dock
        if (this.selectedDockId) {
          const selectedDock = this.docks.find(dock => dock.id === this.selectedDockId);
          if (selectedDock) {
            this.updateAvailableResourcesFromDock(selectedDock);
          }
        }
      },
      error: (err) => {
        console.error('Error loading docks', err);
        this.error = 'Failed to load docks.';
        this.loading = false;
      }
    });
  }

  // Separate method to count the resources for the selected dock
  private updateAvailableResourcesFromDock(dock: DockDto): void {
    this.availableCranes = 0;
    this.availableTrucks = 0;
    this.availableTerminalTractors = 0;

    // Loop through the resources of the selected dock and count them
    dock.resources.forEach(resource => {
      if (resource.resourceType.toString() === 'STS_Crane') {
        this.availableCranes++;  // Increment only if it's an STS Crane
      } else if (resource.resourceType.toString() === 'Truck') {
        this.availableTrucks++;  // Count trucks
      } else if (resource.resourceType.toString() === 'Terminal_Tractor') {
        this.availableTerminalTractors++;  // Count terminal tractors
      }
      console.log(resource.resourceType.toString());
    });

    console.log('Available Cranes:', this.availableCranes);
    console.log('Available Trucks:', this.availableTrucks);
    console.log('Available TerminalTractors:', this.availableTerminalTractors);
  }

  onSelectDock(dockId: string): void {
    this.selectedDockId = dockId;
    this.selectedDock = this.docks.find(d => d.id === dockId) ?? null;

    if (this.selectedDock) {
      // Load related storage areas for the selected dock
      this.loadStorageAreas();
      this.loadVesselVisits();
      this.loadDocks();
    }
  }

  private loadStorageAreas(): void {
    if (this.selectedDock) {
      // Fetching all storage areas
      this.storageAreaSvc.getAll().subscribe({
        next: (storageAreas: StorageAreaDto[]) => {
          // Filter storage areas by the selected dockId
          this.storageAreas = storageAreas.filter(storage =>
            storage.docks.some(dock => dock.id === this.selectedDockId)
          );
          // Update available resources based on filtered storage areas
          this.updateAvailableResourcesFromStorageAreas();
        },
        error: (err) => {
          console.error('Error loading storage areas', err);
          this.error = 'Failed to load storage areas.';
        }
      });
    }
  }

  // NEW: load vessel visits and count containers
  private loadVesselVisits(): void {
    if (!this.selectedDock) return;

    this.vesselVisitSvc.getAll().subscribe({
      next: (visits) => {
        // Assuming 'visits' is already an array of VesselVisitDto objects.
        // Filter visits based on the selected dock id
        this.vesselVisits = visits.filter(v => v.dockId?.entityID === this.selectedDockId);
        this.updateContainersFromVesselVisits();
      },
      error: () => {
        this.error = 'Failed to load vessel visits.';
      }
    });
  }

  private updateAvailableResourcesFromStorageAreas(): void {
    this.availableWarehouses = 0;

    this.storageAreas.forEach(storage => {
      if (storage.type === 'Warehouse') {
        this.availableWarehouses++;
      } else if (storage.type === 'Yard') {
        this.availableWarehouses++;
      }
    });

    console.log('Available warehouses:', this.availableWarehouses);
  }


  private updateContainersFromVesselVisits(): void {
    let total = 0;
    this.vesselVisits.forEach(visit => {
      visit.manifests?.forEach((manifest: CargoManifestDto) => {
        total += manifest.containers?.length ?? 0;
      });
    });
    this.availableContainers = total;
    console.log('Available containers from vessel visits:', this.availableContainers);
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

  // Toggle the visibility of the warehouse size menu
  toggleWarehouseMenu() {
    this.showWarehouseMenu = !this.showWarehouseMenu;
  }

  // Change warehouse size when clicked
  selectWarehouseSize(size: '2x2' | '3x5') {
    this.selectedWarehouseSize = size;

    // Make sure the selected tile becomes "warehouse"
    this.selectedTileId = 'warehouse';

    this.showWarehouseMenu = false;
  }

  onCellMouseEnter(r: number, c: number) {
    if (this.selectedTileId === 'warehouse') {
      this.previewCells = this.calculatePreviewCells(r, c);
    }
  }

  calculatePreviewCells(row: number, col: number): { row: number, col: number }[] {
    const cells: { row: number, col: number }[] = [];
    const size = this.selectedWarehouseSize === '3x5' ? { rows: 3, cols: 5 } : { rows: 2, cols: 2 };

    for (let r = row; r < row + size.rows && r < this.rows; r++) {
      for (let c = col; c < col + size.cols && c < this.cols; c++) {
        cells.push({ row: r, col: c });
      }
    }

    return cells;
  }

  previewCells: { row: number, col: number }[] = [];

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
    // Prevent painting more cranes, containers, or warehouses than available
    if (this.selectedTileId === 'crane' && this.availableCranes <= 0) {
      console.log('No cranes available to place!');
      return;
    }
    if (this.selectedTileId === 'container' && this.availableContainers <= 0) {
      console.log('No containers available to place!');
      return;
    }
    if (this.selectedTileId === 'warehouse' && this.availableWarehouses <= 0) {
      console.log('No warehouses available to place!');
      return;
    }

    this.clearTile(r,c);

    if (this.selectedTileId === 'warehouse') {
      const size = this.selectedWarehouseSize === '3x5' ? { rows: 3, cols: 5 } : { rows: 2, cols: 2 };

      for (let rOffset = 0; rOffset < size.rows; rOffset++) {
        for (let cOffset = 0; cOffset < size.cols; cOffset++) {
          const row = r + rOffset;
          const col = c + cOffset;

          if (row < this.rows && col < this.cols) {
            this.grid[row][col] = 2; // Assign warehouse ID (2)
          }
        }
      }
    } else {
      const v = this.selectedTileValue;
      this.grid[r][c] = v;
    }

    // If a crane, container, or warehouse is placed, reduce the available resource count
    if (this.selectedTileId === 'crane' && this.availableCranes > 0) {
      this.availableCranes--;
      console.log('One crane placed. Remaining cranes: ', this.availableCranes);
    }
    if (this.selectedTileId === 'container' && this.availableContainers > 0) {
      this.availableContainers--;
      console.log('One container placed. Remaining containers: ', this.availableContainers);
    }
    if (this.selectedTileId === 'warehouse' && this.availableWarehouses > 0) {
      this.availableWarehouses--;
      console.log('One warehouse placed. Remaining warehouses: ', this.availableWarehouses);
    }
  }

  // Handle clearing of tiles (for cranes, containers, or warehouses)
  clearTile(r: number, c: number) {
    const tile = this.grid[r][c];

    if (tile === 3) {
      this.availableCranes++;
      console.log('One crane cleared. Remaining cranes: ', this.availableCranes);
    } else if (tile === '4D' || tile === '4R') {
      this.availableContainers++;
      console.log('One container cleared. Remaining containers: ', this.availableContainers);
    } else if (tile === 2) {
      this.availableWarehouses++;
      console.log('One warehouse cleared. Remaining warehouses: ', this.availableWarehouses);
    }

    this.grid[r][c] = 0; // Clear the cell and reset to 0
  }

  cellClass(cell: LayoutCell): string {
    if (cell === 0) {
      return 'grid-cell--empty'; // Empty cell
    }

    if (typeof cell === 'string') {
      // Define the classes based on the value of the cell
      if (cell === 'S') return 'grid-cell--ground'; // Ground
      if (cell === 'TUL') return 'grid-cell--ground-TUL'; // Ground type TUL
      if (cell === 'TUR') return 'grid-cell--ground-TUR'; // Ground type TUR
      if (cell === 'TDL') return 'grid-cell--ground-TDL'; // Ground type TDL
      if (cell === 'TDR') return 'grid-cell--ground-TDR'; // Ground type TDR
      if (cell.startsWith('4')) return 'grid-cell--container'; // Container (4R or 4D)

      // Vessel (if the value is 'v' or 'V')
      if (cell === 'v' || cell === 'V') return 'grid-cell--vessel';
    }

    // Cranes (if the cell value is 3)
    if (cell === 3) return 'grid-cell--crane';

    // Warehouses (if the cell value is 2)
    if (cell === 2) return 'grid-cell--warehouse';

    return 'grid-cell--empty'; // Default class for other values
  }

  // Pan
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

  // Zoom
  zoomIn() { this.gridScale = Math.min(2, this.gridScale + 0.1); }
  zoomOut() { this.gridScale = Math.max(0.4, this.gridScale - 0.1); }

  // Grow/Shrink Grid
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

  // Reset Grid
  resetGrid() { this.buildInitialGrid(); }

  // Print Layout
  printLayout() {
    console.log('const layout = ', JSON.stringify(this.grid, null, 2));
  }

  // Send to 3D Viewer
  sendLayoutTo3D() {
    const iframe = this.port3dIframe?.nativeElement;
    if (!iframe) {
      console.error('Iframe 3D ainda não está disponível');
      return;
    }

    const texturesConfig = this.buildTexturesConfig();
    const colorTint = this.useColorTint ? this.hexToNumber(this.colorHex) : null;
    // Reload iframe
    iframe.src = iframe.src;

    iframe.onload = () => {
      const win = iframe.contentWindow as any;
      if (!win || typeof win.initPortFromLayout !== 'function') {
        console.error('Função initPortFromLayout não encontrada no iframe (main.js carregou?)');
        return;
      }

      // Send layout + texturesConfig + colorTint
      win.initPortFromLayout(this.grid, {
        textures: texturesConfig,
        colorTint
      });
    };
  }

  // Build Textures Config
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

    // Default: Asphalt

    return {
      dock: {
        colorMap: 'textures/color/Asphalt.png',
        roughnessMap: 'textures/roughness/Asphalt.png',
        normalMap: 'textures/normal/AsphaltGL.png',
        material: { roughness: 0.9, metalness: 0.1 }
      }
    };
  }

  // Convert Hex to Number
  private hexToNumber(hex: string): number {
    // "#cccccc" -> 0xcccccc -> number
    return parseInt(hex.replace('#', '0x'), 16);
  }
}
