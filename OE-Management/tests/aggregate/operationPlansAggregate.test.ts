import axios from 'axios';
import OperationPlansService from '../../src/services/operationPlansService';
import { Result } from '../../src/core/logic/Result';
import { Container } from 'typedi';
import config from '../../src/config';
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('OperationPlans Aggregate Integration', () => {
    let mockRepo: any;
    let service: OperationPlansService;

    beforeEach(() => {
        Container.reset();
        
        jest.clearAllMocks();

        mockRepo = {
            findByDateAndAlgorithm: jest.fn().mockResolvedValue(null),
            save: jest.fn().mockResolvedValue(Result.ok())
        };

        Container.set(config.repos.operationPlans.name, mockRepo);
        
        const SHARED_IMO = "1234567";
        const SHARED_VVN = "VVN-001";
        const VESSEL_NAME = "Queen Mary";

        const mockVesselResponse = { data: { id: { number: SHARED_IMO } } };
        const mockVisitsResponse = { data: [{ id: SHARED_VVN, vesselId: SHARED_IMO }] };
        const mockPlanningResponse = {
            data: {
                totalDelayMinutes: 10,
                scheduledVessels: 1,
                warnings: [],
                assignments: [{
                    vesselId: VESSEL_NAME,
                    craneId: 'CR1',
                    dockId: 'DK1',
                    startHour: 10,
                    endHour: 12,
                    arrivalHour: 9,
                    desiredDepartureHour: 15,
                    delayMinutes: 0
                }]
            }
        };

        mockedAxios.get.mockImplementation((url: string) => {
            if (url.includes('/Vessels/name/')) return Promise.resolve(mockVesselResponse);
            if (url.includes('/VesselVisits')) return Promise.resolve(mockVisitsResponse);
            return Promise.resolve({ data: {} });
        });

        (mockedAxios as unknown as jest.Mock).mockImplementation((config: any) => {
            if (config.method === 'post' || config.url?.includes('/schedule')) {
                return Promise.resolve(mockPlanningResponse);
            }
            return Promise.resolve({ data: {} });
        });
        
        service = new OperationPlansService();
    });

    it('should successfully resolve VVNID and create aggregate', async () => {
        const result = await service.generateDailyPlans('2025-12-30', 'genetic' as any, 'token');

        if (result.isFailure) console.error("Falha no Service:", result.error);

        expect(result.isSuccess).toBe(true);
        const dto = result.getValue();

        expect(dto.plans[0].vesselId).toBe('Queen Mary');
    });

    it('should persist the aggregate successfully', async () => {
        const result = await service.saveOperationPlansFromPlanning('2025-12-30', 'genetic' as any, 'author@port.com');

        expect(result.isSuccess).toBe(true);
        expect(mockRepo.save).toHaveBeenCalled();
    });

    describe('Edge Cases & Failure Scenarios', () => {

        it('should handle VVN resolution failure gracefully (VVN-NOT-FOUND)', async () => {
            mockedAxios.get.mockImplementation((url: string) => {
                if (url.includes('/Vessels/name/')) return Promise.resolve({ data: { id: { number: '999999' } } });
                if (url.includes('/VesselVisits')) return Promise.resolve({ data: [] }); 
                return Promise.resolve({ data: {} });
            });

            const result = await service.generateDailyPlans('2025-12-30', 'genetic' as any, 'token');

            expect(result.isSuccess).toBe(true);
            const dto = result.getValue();
            
            expect(dto.plans[0].vvnId).toBe('VVN-NOT-FOUND');
        });

        it('should fail if the Planning API (External) returns an error', async () => {
            (mockedAxios as unknown as jest.Mock).mockImplementation(() =>
                Promise.reject(new Error("External Planning Engine Offline"))
            );

            const result = await service.generateDailyPlans('2025-12-30', 'genetic' as any, 'token');

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain("External Planning Engine Offline");
        });

        it('should fail if the repository save operation fails during persistence', async () => {
            mockRepo.save.mockResolvedValue(Result.fail("Database connection timeout"));

            const result = await service.saveOperationPlansFromPlanning('2025-12-30', 'genetic' as any, 'admin@port.com');

            expect(result.isFailure).toBe(true);
            const errorMsg = result.errorValue || (result as any).error;
            expect(errorMsg).toBe("Database connection timeout");
        });

        it('should prevent saving if a plan for that date/algorithm already exists', async () => {
            mockRepo.findByDateAndAlgorithm.mockResolvedValue({ id: 'EXISTING-PLAN' });

            const result = await service.saveOperationPlansFromPlanning('2025-12-30', 'genetic' as any, 'admin@port.com');

            expect(result.isFailure).toBe(true);
            const errorMsg = result.errorValue || (result as any).error || "";
            expect(errorMsg).toContain("already exists");
        });
    });
});