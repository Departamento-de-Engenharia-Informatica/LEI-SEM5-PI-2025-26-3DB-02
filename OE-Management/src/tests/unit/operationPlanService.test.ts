import axios from 'axios';
import OperationPlansService from '../../services/OperationPlansService';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

/**
 * Unit tests for OperationPlansService.
 *
 * Goal:
 * - Validate mapping from Planning assignments into internal DTOs
 * - Validate that saving calls the repository exactly once
 * - Validate that errors prevent persistence
 *
 * These are unit tests:
 * - Repository is mocked
 * - External REST calls (axios) are mocked
 */
describe('OperationPlansService', () => {
    const repoMock: any = {
        save: jest.fn(),
        findByDateRange: jest.fn(),
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('generateDailyPlans maps assignments into plans with sequentialId, vvnId and status', async () => {
        const svc = new OperationPlansService(repoMock);

        // Arrange: Planning "schedule" API result
        mockedAxios.mockResolvedValueOnce({
            data: {
                totalDelayMinutes: 0,
                scheduledVessels: 1,
                warnings: ['Algorithm used: Multiple resources'],
                assignments: [
                    {
                        vesselId: 'Feeder Alpha',
                        dockId: 'Dock-FDR-1',
                        craneId: 'RES-FDR-STS-01',
                        storageId: 'SA-YARD-A-NORTH',
                        staffIds: ['Ana Pereira'],
                        startHour: 0,
                        endHour: 26,
                        arrivalHour: 0,
                        desiredDepartureHour: 63,
                        delayMinutes: 0
                    }
                ]
            }
        } as any);

        // Arrange: Port Management API calls needed to compute VVN id
        mockedAxios.get.mockResolvedValueOnce({ data: { id: { number: 123 } } } as any);
        mockedAxios.get.mockResolvedValueOnce({ data: [{ vesselId: '123', id: 'Visit-FDR-001' }] } as any);

        // Act
        const res = await svc.generateDailyPlans('2025-12-26', 'daily' as any, 'user@email.com');
        expect(res.isSuccess).toBe(true);

        // Assert: top-level DTO fields
        const dto = res.getValue();
        expect(dto.targetDay).toBe('2025-12-26');
        expect(dto.algorithm).toBe('daily');
        expect(dto.createdBy).toBe('user@email.com');
        expect(dto.plans).toHaveLength(1);

        // Assert: mapped plan item fields
        const p0 = dto.plans[0];
        expect(p0.sequentialId).toBe(1);
        expect(p0.vvnId).toBe('Visit-FDR-001');
        expect(p0.status).toBe('SCHEDULED');
    });

    it('saveOperationPlansFromPlanning saves the generated aggregate in the repo', async () => {
        const svc = new OperationPlansService(repoMock);

        mockedAxios.mockResolvedValueOnce({
            data: {
                totalDelayMinutes: 0,
                scheduledVessels: 1,
                warnings: [],
                assignments: [
                    {
                        vesselId: 'Feeder Alpha',
                        dockId: 'Dock-FDR-1',
                        craneId: 'RES-FDR-STS-01',
                        storageId: 'SA-YARD-A-NORTH',
                        staffIds: ['Ana Pereira'],
                        startHour: 0,
                        endHour: 26,
                        arrivalHour: 0,
                        desiredDepartureHour: 63,
                        delayMinutes: 0
                    }
                ]
            }
        } as any);

        mockedAxios.get.mockResolvedValueOnce({ data: { id: { number: 123 } } } as any);
        mockedAxios.get.mockResolvedValueOnce({ data: [{ vesselId: '123', id: 'Visit-FDR-001' }] } as any);

        // Arrange: repository save does not throw and resolves
        repoMock.save.mockResolvedValueOnce({} as any);

        // Act
        const res = await svc.saveOperationPlansFromPlanning('2025-12-26', 'daily' as any, 'user@email.com');

        // Assert: save should succeed and call repo once
        expect(res.isSuccess).toBe(true);
        expect(repoMock.save).toHaveBeenCalledTimes(1);

        // Assert: returned DTO
        const dto = res.getValue();
        expect(dto.targetDay).toBe('2025-12-26');
        expect(dto.algorithm).toBe('daily');
        expect(dto.createdBy).toBe('user@email.com');
        expect(dto.plans.length).toBe(1);
    });

    it('saveOperationPlansFromPlanning does not save when generation fails', async () => {
        const svc = new OperationPlansService(repoMock);

        // Arrange: Planning call fails
        mockedAxios.mockRejectedValueOnce(new Error('ECONNREFUSED'));

        // Act
        const res = await svc.saveOperationPlansFromPlanning('2025-12-26', 'daily' as any, 'user@email.com');

        // Assert: failing result and no persistence
        expect(res.isFailure).toBe(true);
        expect(repoMock.save).not.toHaveBeenCalled();
    });
});

