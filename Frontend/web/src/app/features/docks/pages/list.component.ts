import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DockDto } from '../models/dock.dto';
import { DockService } from '../services/dock.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-dock-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class DockListComponent {
  private docks = inject(DockService);

  // LIST ALL
  items = signal<DockDto[]>([]);
  loadingAll = signal(false);
  errorAll = signal<string | null>(null);

  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);

    this.docks.listAll().subscribe({
      next: res => {
        this.items.set(res ?? []);
        this.loadingAll.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorAll.set(this.readError(e));
        this.loadingAll.set(false);
      }
    });
  }

  // SEARCH BY NAME
  nameInput = signal('');
  loadingByName = signal(false);
  errorByName = signal<string | null>(null);
  searchResultsByName = signal<DockDto[]>([]);

  fetchByName() {
    const name = this.nameInput().trim();
    if (!name) {
      this.errorByName.set('Provide a dock name.');
      return;
    }

    this.loadingByName.set(true);
    this.errorByName.set(null);

    this.docks.getByName(name).subscribe({
      next: res => {
        this.searchResultsByName.set(res);
        this.loadingByName.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorByName.set(this.readError(e));
        this.loadingByName.set(false);
      }
    });
  }

  // SEARCH BY VESSEL TYPE
  vesselTypeInput = signal('');
  loadingByVesselType = signal(false);
  errorByVesselType = signal<string | null>(null);
  searchResultsByVesselType = signal<DockDto[]>([]);

  fetchByVesselType() {
    const vesselType = this.vesselTypeInput().trim();
    if (!vesselType) {
      this.errorByVesselType.set('Provide a vessel type.');
      return;
    }

    this.loadingByVesselType.set(true);
    this.errorByVesselType.set(null);

    this.docks.getByVesselType(vesselType).subscribe({
      next: res => {
        this.searchResultsByVesselType.set(res);
        this.loadingByVesselType.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorByVesselType.set(this.readError(e));
        this.loadingByVesselType.set(false);
      }
    });
  }

  // SEARCH BY LOCATION
  terminalInput = signal('');
  berthInput = signal('');
  loadingByLocation = signal(false);
  errorByLocation = signal<string | null>(null);
  searchResultsByLocation = signal<DockDto[]>([]);

  fetchByLocation() {
    const terminal = this.terminalInput().trim();
    const berth = this.berthInput().trim();
    if (!terminal || !berth) {
      this.errorByLocation.set('Provide both terminal and berth.');
      return;
    }

    this.loadingByLocation.set(true);
    this.errorByLocation.set(null);

    this.docks.getByLocation(terminal, berth).subscribe({
      next: res => {
        this.searchResultsByLocation.set(res);
        this.loadingByLocation.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorByLocation.set(this.readError(e));
        this.loadingByLocation.set(false);
      }
    });
  }

  // SEARCH BY ID
  idInput = signal('');
  loadingById = signal(false);
  errorById = signal<string | null>(null);
  searchResultsById = signal<DockDto[]>([]);

  fetchById() {
    const id = this.idInput().trim();
    if (!id) {
      this.errorById.set('Provide a dock ID.');
      return;
    }

    this.loadingById.set(true);
    this.errorById.set(null);

    this.docks.getById(id).subscribe({
      next: res => {
        this.searchResultsById.set([res]);
        this.loadingById.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorById.set(this.readError(e));
        this.loadingById.set(false);
      }
    });
  }

  private readError(e: HttpErrorResponse): string {
    return e.error?.detail || e.error?.message || e.message || 'Request failed';
  }
}
