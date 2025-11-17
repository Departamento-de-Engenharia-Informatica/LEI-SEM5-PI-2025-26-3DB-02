import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';

import { QualificationService } from './qualification.service';

describe('QualificationService', () => {
  let service: QualificationService;
  let httpMock: HttpTestingController;

  const baseUrl = '/api/qualification';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [QualificationService]
    });

    service = TestBed.inject(QualificationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // listAll
  // ---------------------------------------------------------------------------

  it('listAll should GET all qualifications', () => {
    let result: any;

    const mockResponse = [
      { id: 'Q1', description: 'Forklift Operator' },
      { id: 'Q2', description: 'Crane Operator' }
    ];

    service.listAll().subscribe(res => (result = res));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockResponse);

    expect(result).toBeTruthy();
    expect(result.length).toBe(2);
    expect(result[0].id).toBe('Q1');
    expect(result[1].description).toBe('Crane Operator');
  });

  // ---------------------------------------------------------------------------
  // getById
  // ---------------------------------------------------------------------------

  it('getById should GET a qualification by id', () => {
    let result: any;
    const id = 'Q1';

    const mockQualification = { id: 'Q1', description: 'Forklift Operator' };

    service.getById(id).subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('GET');

    req.flush(mockQualification);

    expect(result).toBeTruthy();
    expect(result.id).toBe('Q1');
    expect(result.description).toBe('Forklift Operator');
  });

  // ---------------------------------------------------------------------------
  // getByDescription
  // ---------------------------------------------------------------------------

  it('getByDescription should GET a qualification by description using query param', () => {
    let result: any;
    const description = 'Crane Operator';

    const mockQualification = { id: 'Q2', description: 'Crane Operator' };

    service.getByDescription(description).subscribe(res => (result = res));

    const req = httpMock.expectOne(
      r => r.url === `${baseUrl}/by-description`
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('description')).toBe(description);

    req.flush(mockQualification);

    expect(result).toBeTruthy();
    expect(result.id).toBe('Q2');
    expect(result.description).toBe('Crane Operator');
  });

  // ---------------------------------------------------------------------------
  // create
  // ---------------------------------------------------------------------------

  it('create should POST dto and return created qualification', () => {
    let result: any;

    const dto = { description: 'New Qualification' } as any;
    const mockCreated = { id: 'Q3', description: 'New Qualification' };

    service.create(dto).subscribe(res => (result = res));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);

    req.flush(mockCreated);

    expect(result).toBeTruthy();
    expect(result.id).toBe('Q3');
    expect(result.description).toBe('New Qualification');
  });

  // ---------------------------------------------------------------------------
  // update
  // ---------------------------------------------------------------------------

  it('update should PUT dto to the right URL and return updated qualification', () => {
    let result: any;

    const id = 'Q1';
    const dto = { description: 'Updated Desc' } as any;
    const mockUpdated = { id: 'Q1', description: 'Updated Desc' };

    service.update(id, dto).subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/${id}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);

    req.flush(mockUpdated);

    expect(result).toBeTruthy();
    expect(result.id).toBe('Q1');
    expect(result.description).toBe('Updated Desc');
  });

  // ---------------------------------------------------------------------------
  // delete
  // ---------------------------------------------------------------------------

  it('delete should send DELETE to the right URL', () => {
    let completed = false;
    const id = 'Q1';

    service.delete(id).subscribe({
      next: () => {},
      complete: () => (completed = true)
    });

    const req = httpMock.expectOne(`${baseUrl}/${id}`);
    expect(req.request.method).toBe('DELETE');

    req.flush(null);

    expect(completed).toBeTrue();
  });
});

