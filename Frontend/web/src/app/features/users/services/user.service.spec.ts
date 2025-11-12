import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { UserService } from './user.service';
import { UserDto, CreateUserDto } from '../models/user.dto';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule],
      providers: [UserService],
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify(); // garante que não há requests pendentes
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should GET all users', () => {
    const mockUsers: UserDto[] = [
      {
        id: '1',
        username: 'user1',
        email: 'a@test.com',
        roles: ['Administrator'],
        isActive: true,
        activatedAtUtc: '2024-01-01T00:00:00Z',
      },
    ];

    service.listAll().subscribe(res => {
      expect(res).toEqual(mockUsers);
    });

    const req = httpMock.expectOne('/api/User');
    expect(req.request.method).toBe('GET');
    req.flush(mockUsers);
  });

  it('should GET user by ID', () => {
    const mockUser: UserDto = {
      id: '2',
      username: 'john',
      email: 'john@example.com',
      roles: ['PortAuthorityOfficer'],
      isActive: true,
      activatedAtUtc: '2024-05-10T10:00:00Z',
    };

    service.getById('2').subscribe(res => {
      expect(res).toEqual(mockUser);
    });

    const req = httpMock.expectOne('/api/User/2');
    expect(req.request.method).toBe('GET');
    req.flush(mockUser);
  });

  it('should POST to create a new user', () => {
    const dto: CreateUserDto = {
      email: 'new@example.com',
      username: 'newUser',
      roles: ['Administrator'],
      deactivationReason: null,
    };

    const mockResponse: UserDto = {
      id: '3',
      username: 'newUser',
      email: 'new@example.com',
      roles: ['Administrator'],
      isActive: true,
      activatedAtUtc: '2024-06-01T10:00:00Z',
    };

    service.create(dto).subscribe(res => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('/api/User');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(mockResponse);
  });

  it('should PATCH to activate user', () => {
    const mockResponse: UserDto = {
      id: '4',
      username: 'alice',
      email: 'alice@test.com',
      roles: ['LogisticsOperator'],
      isActive: true,
      activatedAtUtc: '2024-07-01T12:00:00Z',
    };

    service.activate('4').subscribe(res => {
      expect(res).toEqual(mockResponse);
      expect(res.isActive).toBeTrue();
    });

    const req = httpMock.expectOne('/api/User/4/activate');
    expect(req.request.method).toBe('PATCH');
    req.flush(mockResponse);
  });

  it('should PATCH to deactivate user with reason', () => {
    const reason = 'User requested deactivation';
    const mockResponse: UserDto = {
      id: '5',
      username: 'bob',
      email: 'bob@test.com',
      roles: ['Administrator'],
      isActive: false,
      deactivatedAtUtc: '2024-08-01T10:00:00Z',
      deactivationReason: reason,
    };

    service.deactivate('5', reason).subscribe(res => {
      expect(res).toEqual(mockResponse);
      expect(res.isActive).toBeFalse();
      expect(res.deactivationReason).toBe(reason);
    });

    const req = httpMock.expectOne('/api/User/5/deactivate');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ reason });
    req.flush(mockResponse);
  });

  it('should PUT to replace roles', () => {
    const roles = ['Administrator', 'ShippingAgentRepresentative'];
    const mockResponse: UserDto = {
      id: '6',
      username: 'charlie',
      email: 'charlie@test.com',
      roles,
      isActive: true,
      activatedAtUtc: '2024-09-01T10:00:00Z',
    };

    service.replaceRoles('6', roles).subscribe(res => {
      expect(res).toEqual(mockResponse);
      expect(res.roles).toEqual(roles);
    });

    const req = httpMock.expectOne('/api/User/6/roles');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ roles });
    req.flush(mockResponse);
  });

  it('should POST to add role', () => {
    const mockResponse: UserDto = {
      id: '7',
      username: 'dave',
      email: 'dave@test.com',
      roles: ['Administrator'],
      isActive: true,
      activatedAtUtc: '2024-10-01T10:00:00Z',
    };

    service.addRole('7', 'Administrator').subscribe(res => {
      expect(res).toEqual(mockResponse);
      expect(res.roles).toContain('Administrator');
    });

    const req = httpMock.expectOne('/api/User/7/roles');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ role: 'Administrator' });
    req.flush(mockResponse);
  });

  it('should DELETE to remove role', () => {
    const mockResponse: UserDto = {
      id: '8',
      username: 'eve',
      email: 'eve@test.com',
      roles: [],
      isActive: true,
      activatedAtUtc: '2024-11-01T10:00:00Z',
    };

    service.removeRole('8', 'Administrator').subscribe(res => {
      expect(res).toEqual(mockResponse);
      expect(res.roles.length).toBe(0);
    });

    const req = httpMock.expectOne('/api/User/8/roles/Administrator');
    expect(req.request.method).toBe('DELETE');
    req.flush(mockResponse);
  });
});
