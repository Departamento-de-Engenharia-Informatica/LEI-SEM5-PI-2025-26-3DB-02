import axios from 'axios';
import OperationPlansService from '../../../src/services/OperationPlansService';
import config from '../../../src/config';
import { Container } from 'typedi';
import config from '../../../src/config';

/**
 * We mock axios because this test file focuses on the "client side"
 * of the Planning API calls inside OperationPlansService.
 */
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Planning client behavior inside OperationPlansService', () => {

    const getTodayString = () => new Date().toISOString().split('T')[0];
    const today = getTodayString();

    const repoMock: any = {
        save: jest.fn(),
        findByDateRange: jest.fn(),
        findByDateAndAlgorithm: jest.fn(),
    };

    const pickError = (r: any) => {
        if (r == null) return undefined;
        if (typeof r.errorValue !== 'undefined') return r.errorValue;
        if (typeof r.error !== 'undefined') return r.error;
        if (typeof r.errorMessage !== 'undefined') return r.errorMessage;
        if (typeof r.message !== 'undefined') return r.message;
        return undefined;
    };

    let svc: OperationPlansService;
    
    beforeEach(() => {
        Container.reset();
        Container.set(config.repos.operationPlans.name, repoMock);
        jest.clearAllMocks();
        repoMock.findByDateAndAlgorithm.mockResolvedValue(null);
        svc = new OperationPlansService();
    });

    it('calls Planning API with the correct route for algorithm "daily"', async () => {
        const svc = new OperationPlansService(repoMock);

        // Mock POST (Planning API)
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
                        startHour: 0, endHour: 26, arrivalHour: 0,
                        desiredDepartureHour: 63, delayMinutes: 0
                    }
                ]
            }
        } as any);

        // Mocks GETs (Port Management API)
        mockedAxios.get.mockResolvedValueOnce({ data: { id: { number: 123 } } } as any);
        mockedAxios.get.mockResolvedValueOnce({ data: [{ vesselId: '123', id: 'Visit-FDR-001' }] } as any);

        const res = await svc.generateDailyPlans(today, 'daily' as any, 'user@email.com');

        expect(res.isSuccess).toBe(true);

        const expectedUrl =
            `${config.planning.baseUrl}${config.planning.scheduleRoute}${config.planning.endpoints.daily}`;

        expect(mockedAxios).toHaveBeenCalledWith(expect.objectContaining({
            method: 'post',
            url: expectedUrl,
            data: { date: today },
            headers: expect.objectContaining({
                Authorization: 'user@email.com',
            })
        }));
    });

    it('returns a failing Result when Planning API returns a structured error payload', async () => {
        const svc = new OperationPlansService(repoMock);

        mockedAxios.mockRejectedValueOnce({
            message: 'Invalid date format'
        });

        const res = await svc.generateDailyPlans('bad-date', 'daily' as any, 'user@email.com');

        expect(res.isFailure).toBe(true);
        const err = pickError(res);
        expect(String(err)).toContain('Invalid date format');
    });

    it('returns a failing Result when a network error occurs while calling Planning API', async () => {
        const svc = new OperationPlansService(repoMock);

        mockedAxios.mockRejectedValueOnce(new Error('ECONNREFUSED'));

        const res = await svc.generateDailyPlans(today, 'daily' as any, 'user@email.com');

        expect(res.isFailure).toBe(true);
        const err = pickError(res);
        expect(String(err)).toContain('ECONNREFUSED');
    });
});