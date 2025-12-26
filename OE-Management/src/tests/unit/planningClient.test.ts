import axios from 'axios';
import OperationPlansService from '../../services/OperationPlansService';
import config from '../../config';

/**
 * We mock axios because this test file focuses on the "client side"
 * of the Planning API calls inside OperationPlansService.
 *
 * Goal:
 * - Validate that the service calls the correct Planning endpoint (URL + payload + headers)
 * - Validate that Planning errors are converted into a failing Result (without crashing)
 */
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Planning client behavior inside OperationPlansService', () => {
    /**
     * The service requires a repository in its constructor.
     * For these tests we do not want database access, so we mock the repo.
     */
    const repoMock: any = {
        save: jest.fn(),
        findByDateRange: jest.fn(),
    };

    /**
     * Helper that extracts an error message from a failing Result-like object.
     * The Result implementation may store the error in different properties.
     * We keep this helper defensive to avoid coupling tests to Result internals.
     */
    const pickError = (r: any) => {
        if (r == null) return undefined;
        if (typeof r.errorValue !== 'undefined') return r.errorValue;
        if (typeof r.error !== 'undefined') return r.error;
        if (typeof r.errorMessage !== 'undefined') return r.errorMessage;
        if (typeof r.message !== 'undefined') return r.message;
        return undefined;
    };

    /**
     * Reset all mocks before each test to avoid cross-test pollution.
     */
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('calls Planning API with the correct route for algorithm "daily"', async () => {
        // Arrange: create service instance with mocked repository
        const svc = new OperationPlansService(repoMock);

        // Arrange: mock Planning API schedule response (axios POST)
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

        /**
         * The service also calls the Port Management API to translate
         * a vessel name into an internal numeric vessel id, and then to a VVN id.
         * Those are axios GET calls, so we mock them here.
         */
        mockedAxios.get.mockResolvedValueOnce({ data: { id: { number: 123 } } } as any);
        mockedAxios.get.mockResolvedValueOnce({ data: [{ vesselId: '123', id: 'Visit-FDR-001' }] } as any);

        // Act: request plan generation
        const res = await svc.generateDailyPlans('2025-12-26', 'daily' as any, 'user@email.com');

        // Assert: result is success
        expect(res.isSuccess).toBe(true);

        // Assert: Planning URL must match config for the chosen algorithm
        const expectedUrl =
            `${config.planning.baseUrl}${config.planning.scheduleRoute}${config.planning.endpoints.daily}`;

        // Assert: axios POST called exactly once with expected request structure
        expect(mockedAxios).toHaveBeenCalledTimes(1);
        expect(mockedAxios).toHaveBeenCalledWith(expect.objectContaining({
            method: 'post',
            url: expectedUrl,
            data: { date: '2025-12-26' },
            headers: expect.objectContaining({
                Authorization: 'user@email.com',
            })
        }));
    });

    it('returns a failing Result when Planning API returns a structured error payload', async () => {
        const svc = new OperationPlansService(repoMock);

        // Arrange: Planning API rejects with a structured error (typical REST error response)
        mockedAxios.mockRejectedValueOnce({
            response: {
                data: {
                    detail: 'Invalid date format'
                }
            }
        });

        // Act
        const res = await svc.generateDailyPlans('bad-date', 'daily' as any, 'user@email.com');

        // Assert: service must fail but not crash
        expect(res.isFailure).toBe(true);

        // Assert: error message should contain the root reason returned by Planning
        const err = pickError(res);
        expect(String(err)).toContain('Invalid date format');
    });

    it('returns a failing Result when a network error occurs while calling Planning API', async () => {
        const svc = new OperationPlansService(repoMock);

        // Arrange: axios rejects with a network error (no response object)
        mockedAxios.mockRejectedValueOnce(new Error('ECONNREFUSED'));

        // Act
        const res = await svc.generateDailyPlans('2025-12-26', 'daily' as any, 'user@email.com');

        // Assert
        expect(res.isFailure).toBe(true);

        // Assert: error message should contain the low level network error for debugging
        const err = pickError(res);
        expect(String(err)).toContain('ECONNREFUSED');
    });
});


