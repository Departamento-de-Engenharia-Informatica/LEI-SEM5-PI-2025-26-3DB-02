import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';

import {
  CargoManifestDto,
  ContainerDto,
  CreatingVesselVisitDto,
  SearchingVesselVisitDto,
  Status,
  UpdatingVesselVisitDto,
  VesselVisitDto
} from '../models/vessel-visit.dto';
import { VesselVisitService } from './vessel-visit.service';

describe('VesselVisitService', () => {
  let service: VesselVisitService;
  let httpMock: HttpTestingController;

  const baseUrl = '/api/VesselVisit';

  // Mock bruto vindo do backend (antes de normalizar)
  const rawVisit: any = {
    id: { entityID: 'Visit-1' },
    eta: '2025-10-20T08:00:00Z',
    etd: '2025-10-21T08:00:00Z',
    status: 1, // Submitted
    assignedDockId: 'Dock-NEO-1',
    representativeId: '900000001',
    vesselId: 1234567,
    justification: null,
    crewInfo: {
      captainName: 'Arnaldo',
      crewMembersNumber: 1,
      crewMembers: [
        {
          citizenId: '314897456',
          name: {
            firstName: 'Joao',
            lastName: 'Maria',
            entityID: '314897456'
          },
          nationality: 'Portugues'
        }
      ],
      securityOfficers: [
        {
          firstName: 'Guard',
          lastName: 'One',
          entityID: 'SEC-1'
        }
      ]
    },
    manifests: [
      {
        id: 'M-NEO-001',
        description: 'General beverages',
        cargoType: 0,
        containers: [
          {
            id: 'MSCU1234566',
            description: 'Coca Cola',
            space: {
              row: 10,
              bay: 20,
              tier: 30
            }
          }
        ]
      }
    ]
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [VesselVisitService]
    });

    service = TestBed.inject(VesselVisitService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // getAll
  // ---------------------------------------------------------------------------

  it('getAll should call GET and normalize vessel visits', () => {
    let result: VesselVisitDto[] | undefined;

    service.getAll().subscribe(res => (result = res));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');

    req.flush([rawVisit]);

    expect(result).toBeTruthy();
    expect(result!.length).toBe(1);

    const v = result![0];
    expect(v.id).toBe('Visit-1');
    expect(v.status).toBe('Submitted' as Status); // 1 -> Submitted
    expect(v.dockId.entityID).toBe('Dock-NEO-1');
    expect(v.vesselId).toBe(1234567);
    expect(v.crewInfo).toBeTruthy();
    expect(v.crewInfo!.crewMembersNumber).toBe(1);
    expect(v.manifests).toBeTruthy();
    expect(v.manifests![0].id).toBe('M-NEO-001');
    expect(v.manifests![0].containers![0].spaceStruct.row).toBe(10);
  });

  // ---------------------------------------------------------------------------
  // getById
  // ---------------------------------------------------------------------------

  it('getById should call correct URL and normalize response', () => {
    let result: VesselVisitDto | undefined;

    service.getById('Visit-1').subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/Visit-1`);
    expect(req.request.method).toBe('GET');

    req.flush(rawVisit);

    expect(result).toBeTruthy();
    expect(result!.id).toBe('Visit-1');
    expect(result!.status).toBe('Submitted' as Status);
  });

  // ---------------------------------------------------------------------------
  // listManifestTemplates
  // ---------------------------------------------------------------------------

  it('listManifestTemplates should deduplicate manifests by id', () => {
    let result: CargoManifestDto[] | undefined;

    const rawWithDupManifests = [
      {
        ...rawVisit,
        manifests: rawVisit.manifests
      },
      {
        ...rawVisit,
        manifests: [
          {
            id: 'M-NEO-001', // mesmo ID
            description: 'Duplicated desc',
            cargoType: 0,
            containers: []
          }
        ]
      }
    ];

    service.listManifestTemplates().subscribe(res => (result = res));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');

    req.flush(rawWithDupManifests);

    expect(result).toBeTruthy();
    // Deve usar Map por id -> apenas um manifest
    expect(result!.length).toBe(1);
    expect(result![0].id).toBe('M-NEO-001');
  });

  // ---------------------------------------------------------------------------
  // listContainerTemplates
  // ---------------------------------------------------------------------------

  it('listContainerTemplates should deduplicate containers by id', () => {
    let result: ContainerDto[] | undefined;

    const rawWithDupContainers = [
      rawVisit,
      {
        ...rawVisit,
        manifests: [
          {
            id: 'M-NEO-002',
            description: 'Other',
            cargoType: 1,
            containers: [
              {
                id: 'MSCU1234566', // mesmo ID do container
                description: 'Duplicated',
                space: { row: 1, bay: 2, tier: 3 }
              }
            ]
          }
        ]
      }
    ];

    service.listContainerTemplates().subscribe(res => (result = res));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');

    req.flush(rawWithDupContainers);

    expect(result).toBeTruthy();
    // Apenas 1 container (id único)
    expect(result!.length).toBe(1);
    expect(result![0].id).toBe('MSCU1234566');
  });

  // ---------------------------------------------------------------------------
  // search
  // ---------------------------------------------------------------------------

  it('search should send query params and normalize results', () => {
    let result: VesselVisitDto[] | undefined;

    const opts: SearchingVesselVisitDto = {
      callerRepId: '900000010',
      vesselImo: '1234567',
      status: 'Submitted',
      representativeId: '900000001',
      fromEtaUtc: '2025-10-01T00:00:00Z',
      toEtaUtc: '2025-10-31T23:59:59Z',
      fromEtdUtc: null,
      toEtdUtc: null
    };

    service.search(opts).subscribe(res => (result = res));

    const req = httpMock.expectOne(r => r.url === `${baseUrl}/search`);
    expect(req.request.method).toBe('GET');

    const params = req.request.params;
    expect(params.get('callerRepId')).toBe('900000010');
    expect(params.get('vesselImo')).toBe('1234567');
    expect(params.get('status')).toBe('Submitted');
    expect(params.get('representativeId')).toBe('900000001');
    expect(params.get('fromEtaUtc')).toBe('2025-10-01T00:00:00Z');
    expect(params.get('toEtaUtc')).toBe('2025-10-31T23:59:59Z');
    expect(params.get('fromEtdUtc')).toBeNull(); // null -> não enviado

    req.flush([rawVisit]);

    expect(result).toBeTruthy();
    expect(result!.length).toBe(1);
    expect(result![0].id).toBe('Visit-1');
  });

  // ---------------------------------------------------------------------------
  // create
  // ---------------------------------------------------------------------------

  it('create should POST and normalize result', () => {
    let result: VesselVisitDto | undefined;

    const body: CreatingVesselVisitDto = {
      id: 'Visit-NEW',
      etaUtc: '2025-11-01T08:00:00Z',
      etdUtc: '2025-11-02T08:00:00Z',
      dockId: 'Dock-NEW-1',
      representativeId: '900000002',
      crewInfo: null,
      manifests: null
    };

    service.create(body).subscribe(res => (result = res));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);

    // resposta bruta simulada
    const rawResponse = {
      ...rawVisit,
      id: body.id,
      assignedDockId: body.dockId
    };

    req.flush(rawResponse);

    expect(result).toBeTruthy();
    expect(result!.id).toBe('Visit-NEW');
    expect(result!.dockId.entityID).toBe('Dock-NEW-1');
  });

  // ---------------------------------------------------------------------------
  // editInProgress
  // ---------------------------------------------------------------------------

  it('editInProgress should PUT to /{id} and normalize result', () => {
    let result: VesselVisitDto | undefined;

    const patch: UpdatingVesselVisitDto = {
      etaUtc: '2025-11-03T08:00:00Z',
      etdUtc: '2025-11-04T08:00:00Z',
      crewInfo: null,
      manifests: null
    };

    service.editInProgress('Visit-1', patch).subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/Visit-1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(patch);

    req.flush(rawVisit);

    expect(result).toBeTruthy();
    expect(result!.id).toBe('Visit-1');
  });

  // ---------------------------------------------------------------------------
  // submit
  // ---------------------------------------------------------------------------

  it('submit should PUT to /{id}/submit and normalize result', () => {
    let result: VesselVisitDto | undefined;

    service.submit('Visit-1').subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/Visit-1/submit`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({});

    req.flush(rawVisit);

    expect(result).toBeTruthy();
    expect(result!.id).toBe('Visit-1');
  });

  // ---------------------------------------------------------------------------
  // approve (OfficerId na query string)
  // ---------------------------------------------------------------------------

  it('approve should PUT to /{id}/approve/{dockId} with OfficerId param', () => {
    let result: VesselVisitDto | undefined;

    service.approve('Visit-1', 'Dock-NEO-1', 'officer@test.com')
      .subscribe(res => (result = res));

    const req = httpMock.expectOne(
      r => r.url === `${baseUrl}/Visit-1/approve/Dock-NEO-1`
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({});

    const params = req.request.params;
    expect(params.get('OfficerId')).toBe('officer@test.com');

    req.flush(rawVisit);

    expect(result).toBeTruthy();
    expect(result!.id).toBe('Visit-1');
  });

  // ---------------------------------------------------------------------------
  // reject (OfficerId na query string)
  // ---------------------------------------------------------------------------

  it('reject should PUT to /{id}/reject with justification body and OfficerId param', () => {
    let result: VesselVisitDto | undefined;

    service.reject('Visit-1', 'Not acceptable', 'officer@test.com')
      .subscribe(res => (result = res));

    const req = httpMock.expectOne(
      r => r.url === `${baseUrl}/Visit-1/reject`
    );
    expect(req.request.method).toBe('PUT');

    // body é um JSON string com a justification
    expect(req.request.body).toBe(JSON.stringify('Not acceptable'));

    const params = req.request.params;
    expect(params.get('OfficerId')).toBe('officer@test.com');

    req.flush(rawVisit);

    expect(result).toBeTruthy();
    expect(result!.id).toBe('Visit-1');
  });

  // ---------------------------------------------------------------------------
  // cancel
  // ---------------------------------------------------------------------------

  it('cancel should PUT with reason JSON string when provided', () => {
    let result: VesselVisitDto | undefined;

    service.cancel('Visit-1', 'Some reason')
      .subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/Visit-1/cancel`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toBe(JSON.stringify('Some reason'));

    req.flush(rawVisit);

    expect(result).toBeTruthy();
    expect(result!.id).toBe('Visit-1');
  });

  it('cancel should PUT null body when reason is null/undefined', () => {
    let result: VesselVisitDto | undefined;

    service.cancel('Visit-1', null).subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/Visit-1/cancel`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toBeNull();

    req.flush(rawVisit);

    expect(result).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // delete
  // ---------------------------------------------------------------------------

  it('delete should send DELETE to /{id}', () => {
    let result: any;

    service.delete('Visit-1').subscribe(res => (result = res));

    const req = httpMock.expectOne(`${baseUrl}/Visit-1`);
    expect(req.request.method).toBe('DELETE');

    req.flush({ ok: true });

    expect(result).toEqual({ ok: true });
  });

  it('delete should propagate error via catchError', () => {
    let error: any;

    service.delete('Visit-1').subscribe({
      next: () => {},
      error: err => (error = err)
    });

    const req = httpMock.expectOne(`${baseUrl}/Visit-1`);
    expect(req.request.method).toBe('DELETE');

    req.flush(
      { message: 'Delete failed' },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(error).toBeTruthy();
  });
});

