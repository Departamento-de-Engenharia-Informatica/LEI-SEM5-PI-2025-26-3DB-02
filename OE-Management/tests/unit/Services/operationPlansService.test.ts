import axios from 'axios';
import { Container } from 'typedi';
import OperationPlansService from '../../../src/services/OperationPlansService';
import config from '../../../src/config';

/**
 * We mock axios because this test file focuses on the Planning API calls
 * inside OperationPlansService.
 *
 * This mock supports both:
 * - axios({ ... }) usage
 * - axios.get(...) usage
 */
jest.mock('axios', () => {
    const axiosFn: any = jest.fn();
    axiosFn.get = jest.fn();
    return {
        __esModule: true,
        default: axiosFn
    };
});

const mockedAxios = axios as unknown as jest.MockedFunction<any> & { get: jest.Mock };

describe('OperationPlansService, Planning client behavior', () => {
    const getTodayString = () => new Date().toISOString().split('T')[0];
    const today = getTodayString();

    const repoMock: any = {
        save: jest.fn(),
        findByDateRange: jest.fn(),
        findByDateAndAlgorithm: jest.fn()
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

    it('calls Planning with the correct route for algorithm "daily"', async () => {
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
        });

        mockedAxios.get.mockResolvedValueOnce({ data: { id: { number: 123 } } });
        mockedAxios.get.mockResolvedValueOnce({ data: [{ vesselId: '123', id: 'Visit-FDR-001' }] });

        const res = await svc.generateDailyPlans(today, 'daily' as any, 'user@email.com');

        expect(res.isSuccess).toBe(true);

        const expectedUrl =
            `${config.planning.baseUrl}${config.planning.scheduleRoute}${config.planning.endpoints.daily}`;

        expect(mockedAxios).toHaveBeenCalledWith(
            expect.objectContaining({
                method: 'post',
                url: expectedUrl,
                data: { date: today },
                headers: expect.objectContaining({
                    Authorization: 'user@email.com'
                })
            })
        );
    });

    it('returns failure when Planning returns an error payload', async () => {
        mockedAxios.mockRejectedValueOnce({
            message: 'Invalid date format'
        });

        const res = await svc.generateDailyPlans('bad-date', 'daily' as any, 'user@email.com');

        expect(res.isFailure).toBe(true);
        const err = pickError(res);
        expect(String(err)).toContain('Invalid date format');
    });

    it('returns failure when a network error occurs while calling Planning', async () => {
        mockedAxios.mockRejectedValueOnce(new Error('ECONNREFUSED'));

        const res = await svc.generateDailyPlans(today, 'daily' as any, 'user@email.com');

        expect(res.isFailure).toBe(true);
        const err = pickError(res);
        expect(String(err)).toContain('ECONNREFUSED');
    });
});
