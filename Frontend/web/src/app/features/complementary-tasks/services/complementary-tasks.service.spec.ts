import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComplementaryTasksService } from './complementary-tasks.service';
import { ComplementaryTaskFilters, IComplementaryTaskDTO } from '../models/complementary-tasks.dto';
import { environment } from '../../../../environments/environment';

describe('ComplementaryTasksService', () => {
  let service: ComplementaryTasksService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.oemApiBaseUrl}/api/oem/complementary-tasks`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ComplementaryTasksService]
    });
    service = TestBed.inject(ComplementaryTasksService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch tasks without filters', () => {
    const mockResponse: IComplementaryTaskDTO[] = [];
    const emptyFilters: ComplementaryTaskFilters = { vveId: '', status: '', vesselName: '' };

    service.listTasks(emptyFilters).subscribe(tasks => {
      expect(tasks).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().length).toBe(0);
    req.flush(mockResponse);
  });

  it('should apply all filters to the request parameters', () => {
    const mockFilters: ComplementaryTaskFilters = {
      vveId: 'VVE-123',
      status: 'ongoing',
      vesselName: 'EverSummit'
    };

    service.listTasks(mockFilters).subscribe();

    const req = httpMock.expectOne(request =>
      request.url === baseUrl &&
      request.params.get('vveId') === 'VVE-123' &&
      request.params.get('status') === 'ongoing' &&
      request.params.get('vesselName') === 'EverSummit'
    );

    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('should handle API errors gracefully', () => {
    const errorMessage = 'Internal Server Error';
    const filters: ComplementaryTaskFilters = { vveId: '', status: '', vesselName: '' };

    service.listTasks(filters).subscribe({
      next: () => fail('Should have failed with a 500 error'),
      error: (error) => {
        expect(error.status).toBe(500);
        expect(error.statusText).toBe('Internal Server Error');
      }
    });

    const req = httpMock.expectOne(baseUrl);
    req.flush(errorMessage, { status: 500, statusText: 'Internal Server Error' });
  });

  it('should only include provided filters in the request parameters (Partial Filtering)', () => {
    const partialFilters: ComplementaryTaskFilters = {
      vveId: '',
      status: 'completed',
      vesselName: ''
    };

    service.listTasks(partialFilters).subscribe();

    const req = httpMock.expectOne((request) => {
      const hasStatus = request.params.has('status') && request.params.get('status') === 'completed';
      const hasNoVveId = !request.params.has('vveId');
      const hasNoVessel = !request.params.has('vesselName');

      return request.url === baseUrl && hasStatus && hasNoVveId && hasNoVessel;
    });

    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('should handle special characters in vessel names (URL Encoding)', () => {
    const filtersWithSpace: ComplementaryTaskFilters = {
      vveId: '',
      status: '',
      vesselName: 'Ever Glory'
    };

    service.listTasks(filtersWithSpace).subscribe();

    const req = httpMock.expectOne((request) => {
      return request.params.get('vesselName') === 'Ever Glory';
    });

    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('should send a POST request to create a new task', () => {
    const newTask = {
      category: {
        code: 'CAT01'
      },
      responsibleTeam: 'MaintenanceTeamA',
      startTime: '2025-12-22T13:26:18.088Z',
      status: 'ongoing',
      vveId: 'Visit-ULCV-001-EXE-01'
    };

    const mockResponse: IComplementaryTaskDTO = {
      id: 'CT-123',
      category: {
        code: 'CAT01',
        name: 'Safety and Security'
      },
      responsibleTeam: newTask.responsibleTeam,
      startTime: newTask.startTime,
      status: newTask.status,
      vveId: newTask.vveId,
      impactsOperations: true
    };

    service.createTask(newTask).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(newTask);
    req.flush(mockResponse);
  });

  it('should send a PATCH request to update an existing task', () => {
    const updateData: Partial<IComplementaryTaskDTO> = {
      id: 'CT-123',
      status: 'completed'
    };

    const mockResponse: IComplementaryTaskDTO = {
      id: 'CT-123',
      category: {
        code: 'CAT01',
        name: 'Safety and Security'
      },
      responsibleTeam: 'MaintenanceTeamA',
      startTime: '2025-12-22T13:26:18.088Z',
      status: 'completed',
      vveId: 'Visit-ULCV-001-EXE-01',
      impactsOperations: false
    };

    service.updateTask(updateData).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(updateData);
    req.flush(mockResponse);
  });

  it('should handle errors when creating a task (e.g., 400 Bad Request)', () => {
    const invalidTask = { vveId: '' }; // Dados propositadamente inválidos
    const errorResponse = { error: 'VVE ID is required' };

    service.createTask(invalidTask).subscribe({
      next: () => fail('Should have failed with 400 error'),
      error: (error) => {
        expect(error.status).toBe(400);
        expect(error.error).toEqual(errorResponse);
      }
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    req.flush(errorResponse, { status: 400, statusText: 'Bad Request' });
  });

  it('should handle errors when updating a task (e.g., 404 Not Found)', () => {
    const updateData = { id: 'NON-EXISTENT' };

    service.updateTask(updateData).subscribe({
      next: () => fail('Should have failed with 404 error'),
      error: (error) => {
        expect(error.status).toBe(404);
      }
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('PATCH');
    req.flush('Task not found', { status: 404, statusText: 'Not Found' });
  });
});
