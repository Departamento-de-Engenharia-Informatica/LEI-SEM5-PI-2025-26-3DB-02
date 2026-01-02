// src/app/features/vessel-visits-executions/pages/vve-search.component.ts

import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';
import { VveSearchResultDto } from '../models/vessel-visits-execution-search.dto';
import { VesselVisitExecutionDto } from '../models/vessel-visits-execution.dto';

/**
 * Search UI for Vessel Visit Executions
 *
 * Backend endpoint:
 * GET /api/oem/vves/search
 *
 * UX rules:
 * - "No results" is not an error, it is a valid empty state.
 * - Only network or server failures should show an error modal.
 */
@Component({
  selector: 'app-vve-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vve-search.component.html',
  styleUrls: ['./vve-search.component.scss']
})
export class VveSearchComponent implements OnInit {
  /** Service used to call VVE endpoints. */
  private service = inject(VesselVisitExecutionService);

  /** Optional date range filter fields bound to the form. */
  from: string = '';
  to: string = '';

  /** Vessel filter (dropdown). Empty string means "no filter". */
  vesselId: string = '';

  /** Status filter (dropdown). Empty string means "no filter". */
  status: string = '';

  /** UI state. */
  loading = false;

  /** Tracks if the user has executed a search at least once. */
  hasSearched = false;

  /** Results table. */
  results: VveSearchResultDto[] = [];

  /** Dropdown options populated from backend data. */
  vesselOptions: string[] = [];

  /** Fixed list of allowed statuses shown in the dropdown. */
  statusOptions: string[] = ['IN_PROGRESS', 'COMPLETED', 'SUSPENDED', 'CANCELED'];

  /**
   * On init, load dropdown filter options.
   * We reuse listAll() to build unique vessel options without requiring new endpoints.
   */
  ngOnInit(): void {
    this.loadFilterOptions();
  }

  /**
   * Loads executions once to populate dropdown filters (vessel list).
   * If it fails, the dropdown remains empty, and search is still usable.
   */
  private loadFilterOptions(): void {
    this.service.listAll().subscribe({
      next: (list: VesselVisitExecutionDto[]) => {
        const vessels = new Set<string>();

        for (const v of list) {
          if (v?.vesselId) vessels.add(v.vesselId);
        }

        this.vesselOptions = Array.from(vessels).sort((a, b) => a.localeCompare(b));
      },
      error: () => {
        this.vesselOptions = [];
      }
    });
  }

  /**
   * Submits the search request to the backend.
   * Converts datetime-local values to ISO strings before sending.
   */
  onSearch(): void {
    this.loading = true;
    this.hasSearched = true;

    const query = {
      from: this.from ? new Date(this.from).toISOString() : undefined,
      to: this.to ? new Date(this.to).toISOString() : undefined,
      vesselId: this.vesselId ? this.vesselId.trim() : undefined,
      status: this.status ? this.status.trim() : undefined
    };

    this.service.search(query).subscribe({
      next: (list: VveSearchResultDto[]) => {
        this.results = list ?? [];
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;

        // Only real errors should reach here (network/server failures)
        const msg =
          err?.error?.error ||
          err?.error?.message ||
          'Unable to fetch executions. Please try again later.';

        Swal.fire({
          title: 'Search failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444',
          confirmButtonText: 'Ok'
        });
      }
    });
  }

  /**
   * Clears all filters and results.
   */
  reset(): void {
    this.from = '';
    this.to = '';
    this.vesselId = '';
    this.status = '';
    this.results = [];
    this.hasSearched = false;
  }
}
