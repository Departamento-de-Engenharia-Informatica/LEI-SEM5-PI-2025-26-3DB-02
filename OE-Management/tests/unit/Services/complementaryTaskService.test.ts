import 'reflect-metadata';
import ComplementaryTaskService from '../../../src/services/complementaryTaskService';
import { Result } from '../../../src/core/logic/Result';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { TaskStatus } from '../../../src/domain/complementaryTask/TaskStatus';
import { Container } from 'typedi';
import config from '../../../src/config';

describe('ComplementaryTaskService', () => {
    const taskRepoMock: any = { save: jest.fn(), findOverlappingForTeam: jest.fn(), findAllWithFilters: jest.fn(), findById: jest.fn() };
    const categoryRepoMock: any = { findByCode: jest.fn() };
    const vveRepoMock: any = { findByDomainId: jest.fn(), findAll: jest.fn() };

    let service: ComplementaryTaskService;
    const today = new Date();
    today.setHours(today.getHours() + 2); 
    const futureDateStr = today.toISOString();

    beforeEach(() => {
        Container.reset();
        Container.set(config.repos.complementaryTask.name, taskRepoMock);
        Container.set(config.repos.complementaryTaskCategory.name, categoryRepoMock);
        Container.set(config.repos.vve.name, vveRepoMock);
        jest.clearAllMocks();
        service = new ComplementaryTaskService();
    });

    describe('recordTask', () => {
        it('should fail if VVE is not found', async () => {
            vveRepoMock.findByDomainId.mockResolvedValue(null);
            const res = await service.recordTask({ vveId: 'VVE-NOT-FOUND' } as any);

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('not found');
        });

        it('should fail if start time is in the past', async () => {
            vveRepoMock.findByDomainId.mockResolvedValue({ status: 'IN_PROGRESS' });
            const pastDate = new Date();
            pastDate.setFullYear(2000);

            const res = await service.recordTask({ vveId: 'VVE-1', startTime: pastDate.toISOString() } as any);

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('cannot be in the past');
        });

        it('should fail if there is a schedule conflict for the team', async () => {
            vveRepoMock.findByDomainId.mockResolvedValue({ status: 'IN_PROGRESS', id: new UniqueEntityID('VVE-1') });
            categoryRepoMock.findByCode.mockResolvedValue({ duration: 60 });
            taskRepoMock.findOverlappingForTeam.mockResolvedValue({ id: 'existing-task' });

            const dto = {
                vveId: 'VVE-1',
                category: { code: 'CAT1' },
                responsibleTeam: 'Team Alpha',
                startTime: futureDateStr,
                status: 'ongoing'
            };

            const res = await service.recordTask(dto as any);

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('time conflict');
        });

        it('should successfully record a task and derive impactsOperations', async () => {
            vveRepoMock.findByDomainId.mockResolvedValue({ status: 'IN_PROGRESS', id: new UniqueEntityID('VVE-1') });
            categoryRepoMock.findByCode.mockResolvedValue({ duration: 60, code: 'CAT1' });
            taskRepoMock.findOverlappingForTeam.mockResolvedValue(null);
            taskRepoMock.save.mockResolvedValue(null);

            const dto = {
                vveId: 'VVE-1',
                category: { code: 'CAT1' },
                responsibleTeam: 'Team Alpha',
                startTime: futureDateStr,
                status: 'ongoing'
            };

            const res = await service.recordTask(dto as any);

            expect(res.isSuccess).toBe(true);
            expect(res.getValue().impactsOperations).toBe(true);
            expect(taskRepoMock.save).toHaveBeenCalled();
        });
    });

    describe('updateTask', () => {
        it('should fail if task id is missing', async () => {
            const res = await service.updateTask({ id: '' } as any);
            expect(res.isFailure).toBe(true);
            expect(res.error).toBe('Task id is required');
        });

        it('should successfully update an existing task', async () => {
            const existingTaskMock = {
                id: { toString: () => 'T1' },
                props: {
                    category: { duration: 30, code: 'CAT1' },
                    startTime: new Date()
                },
                get startTime() { return this.props.startTime; },
                get category() { return this.props.category; },
                get responsibleTeam() { return 'Team Alpha'; },
                get impactsOperations() { return true; },
                get vveId() { return 'VVE-1'; },
                status: 'ongoing',
                update: jest.fn().mockReturnValue(Result.ok())
            };

            taskRepoMock.findById.mockResolvedValue(existingTaskMock);
            taskRepoMock.findOverlappingForTeam.mockResolvedValue(null);
            taskRepoMock.save.mockResolvedValue(null);

            const res = await service.updateTask({ id: 'T1', status: 'completed' } as any);

            expect(res.isSuccess).toBe(true);
        });
    });
});