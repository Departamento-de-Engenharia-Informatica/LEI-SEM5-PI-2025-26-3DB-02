import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type LayoutCell = number | string;

@Component({
  standalone: true,
  selector: 'app-vessel-type-create',
  imports: [CommonModule, FormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class Dock3dCreateComponent {

  rows = 16;
  cols = 33;
  grid: LayoutCell[][] = [];

  // pintura
  private isPainting = false;

  // pan tipo Google Maps
  @ViewChild('gridWrapper') gridWrapper?: ElementRef<HTMLDivElement>;
  private isPanning = false;
  private lastPanX = 0;
  private lastPanY = 0;

  // 🔹 NOVO: iframe do viewer 3D
  @ViewChild('port3dIframe') port3dIframe?: ElementRef<HTMLIFrameElement>;

  // zoom
  gridScale = 1;

  // dropdown ground
  groundMode: 'S' | 'TUL' | 'TUR' | 'TDL' | 'TDR' = 'S';
  showGroundMenu = false;

  /** TIPOS DE TILE **/
  tileTypes = [
    { id: 'clear',     label: 'clear',     value: 0   },
    {
      id: 'ground',
      label: 'ground',
      value: 'S',
      sub: ['S', 'TUL', 'TUR', 'TDL', 'TDR'] as const
    },
    { id: 'crane',     label: 'crane',     value: 3   },
    { id: 'container', label: 'container', value: '4R'},
    { id: 'warehouse', label: 'warehouse', value: 2  },
    { id: 'vessel',    label: 'vessel',    value: 'v' }
  ];

  selectedTileId = 'ground';

  constructor() {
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
   *   PINTAR + ARRASTAR (pincel)
   *  ============================ */
  onCellMouseDown(event: MouseEvent, r: number, c: number) {
    if (event.button === 0) {
      // pintar
      this.isPainting = true;
      this.paintCell(r, c);
    } else if (event.button === 2) {
      // botão direito → pan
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
    const v = this.selectedTileValue;
    this.grid[r][c] = v;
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
  zoomIn() { this.gridScale = Math.min(2, this.gridScale + 0.1); }
  zoomOut() { this.gridScale = Math.max(0.4, this.gridScale - 0.1); }

  /** ============================
   *     CRESCER / ENCOLHER GRID
   *  ============================ */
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

  /** ============================
   *            OUTROS
   *  ============================ */
  resetGrid() { this.buildInitialGrid(); }

  printLayout() {
    console.log('const layout = ', JSON.stringify(this.grid, null, 2));
  }

  cellClass(cell: LayoutCell) {
    if (cell === 0) return 'grid-cell--empty';

    if (typeof cell === 'string') {
      if (cell === 'v' || cell === 'V') return 'grid-cell--water';
      if (cell === 'S') return 'grid-cell--ground';
      if (cell === 'TUL') return 'grid-cell--ground-TUL';
      if (cell === 'TUR') return 'grid-cell--ground-TUR';
      if (cell === 'TDL') return 'grid-cell--ground-TDL';
      if (cell === 'TDR') return 'grid-cell--ground-TDR';
      if (cell.startsWith('4')) return 'grid-cell--container';
    }

    if (cell === 2) return 'grid-cell--warehouse';
    if (cell === 3) return 'grid-cell--crane';
    if (cell === 4) return 'grid-cell--container';

    return 'grid-cell--ground';
  }

  /** ============================
   *    ENVIAR PARA O VIEWER 3D
   *  ============================ */
  sendLayoutTo3D() {
    const iframe = this.port3dIframe?.nativeElement;
    if (!iframe) {
      console.error('Iframe 3D ainda não está disponível');
      return;
    }

    // Reload the iframe content
    iframe.src = iframe.src;

    // Esperar o iframe recarregar
    iframe.onload = () => {
      const win = iframe.contentWindow as any; // pegar o contentWindow atualizado
      if (!win || typeof win.initPortFromLayout !== 'function') {
        console.error('Função initPortFromLayout não encontrada no iframe (main.js carregou?)');
        return;
      }

      // Chamar a função depois que o iframe estiver pronto
      win.initPortFromLayout(this.grid);
    };
  }

}
