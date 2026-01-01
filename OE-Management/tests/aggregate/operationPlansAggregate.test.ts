import axios from 'axios';
import OperationPlansService from '../../src/services/operationPlansService';
import { Container } from 'typedi';
import config from '../../src/config';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('OperationPlans Aggregate Integration', () => {
    let mockRepo: any;
    let service: OperationPlansService;
    let todayStr: string;

    const SHARED_IMO = '1234567';
    const SHARED_VVN = 'VVN-001';
    const VESSEL_NAME = 'Queen Mary';

    const mockVesselResponse = { data: { id: { number: SHARED_IMO } } };
    const mockVisitsResponse = { data: [{ id: SHARED_VVN, vesselId: SHARED_IMO }] };

    const mockPlanningResponse = {
        data: {
            totalDelayMinutes: 10,
            scheduledVessels: 1,
            warnings: [],
            assignments: [
                {
                    vesselId: VESSEL_NAME,
                    craneId: 'CR1',
                    dockId: 'DK1',
                    storageId: 'SA-1',
                    staffIds: ['Ana'],
                    startHour: 10,
                    endHour: 12,
                    arrivalHour: 9,
                    desiredDepartureHour: 15,
                    delayMinutes: 0
                }
            ]
        }
    };

    const setupHappyPathExternalMocks = () => {
        // POST Planning
        (axios as unknown as jest.Mock).mockResolvedValueOnce(mockPlanningResponse as any);

        // GET Vessel by name, GET VesselVisits list
        mockedAxios.get.mockResolvedValueOnce(mockVesselResponse as any);
        mockedAxios.get.mockResolvedValueOnce(mockVisitsResponse as any);
    };

    beforeEach(() => {
        Container.reset();
        jest.clearAllMocks();

        todayStr = new Date().toISOString().split('T')[0];
        
        mockRepo = {
            findByDateAndAlgorithm: jest.fn().mockResolvedValue(null),
            save: jest.fn().mockResolvedValue(undefined),
            findByDateRange: jest.fn().mockResolvedValue([]),
            findAll: jest.fn().mockResolvedValue([])
        };

        Container.set(config.repos.operationPlans.name, mockRepo);

        service = new OperationPlansService();
    });

    it('should successfully resolve VVNID and create aggregate', async () => {
        setupHappyPathExternalMocks();

        const result = await service.generateDailyPlans(todayStr, 'genetic' as any, 'token');

        if (result.isFailure) console.error('Falha no Service:', result.error);

        expect(result.isSuccess).toBe(true);
        const dto = result.getValue();

        expect(dto.plans[0].vesselId).toBe('Queen Mary');
        expect(dto.plans[0].vvnId).toBe('VVN-001');
    });

    it('should persist the aggregate successfully', async () => {
        setupHappyPathExternalMocks();

        const result = await service.saveOperationPlansFromPlanning(todayStr, 'genetic' as any, 'author@port.com');

        expect(result.isSuccess).toBe(true);
        expect(mockRepo.save).toHaveBeenCalled();
    });

    describe('Edge Cases & Failure Scenarios', () => {
        it('should handle VVN resolution failure gracefully (VVN-NOT-FOUND)', async () => {
            // POST Planning ok
            (axios as unknown as jest.Mock).mockResolvedValueOnce(mockPlanningResponse as any);

            // GET Vessel by name ok
            mockedAxios.get.mockResolvedValueOnce(mockVesselResponse as any);

            // GET VesselVisits returns empty list, so no match, must be VVN-NOT-FOUND
            mockedAxios.get.mockResolvedValueOnce({ data: [] } as any);

            const result = await service.generateDailyPlans(todayStr, 'genetic' as any, 'token');

            expect(result.isSuccess).toBe(true);
            const dto = result.getValue();

            expect(dto.plans[0].vvnId).toBe('VVN-NOT-FOUND');
        });

        it('should fail if the Planning API (External) returns an error', async () => {
            // Make the Planning POST fail immediately
            (axios as unknown as jest.Mock).mockRejectedValueOnce(new Error('External Planning Engine Offline'));

            const result = await service.generateDailyPlans(todayStr, 'genetic' as any, 'token');

            expect(result.isFailure).toBe(true);
            expect(String(result.error)).toContain('External Planning Engine Offline');
        });

        it('should fail if the repository save operation fails during persistence', async () => {
            setupHappyPathExternalMocks();

            mockRepo.save.mockRejectedValueOnce(new Error('Database connection timeout'));

            const result = await service.saveOperationPlansFromPlanning(todayStr, 'genetic' as any, 'admin@port.com');

            expect(result.isFailure).toBe(true);
            expect(String(result.error)).toContain('Database connection timeout');
        });

        it('should prevent saving if a plan for that date/algorithm already exists', async () => {
            mockRepo.findByDateAndAlgorithm.mockResolvedValueOnce({ id: 'EXISTING-PLAN' });

            const result = await service.saveOperationPlansFromPlanning(todayStr, 'genetic' as any, 'admin@port.com');

            expect(result.isFailure).toBe(true);
            const errorMsg = (result as any).errorValue || (result as any).error || '';
            expect(String(errorMsg)).toContain('already exists');
        });
    });
});
