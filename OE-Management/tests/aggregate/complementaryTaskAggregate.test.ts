import { Result } from '../../src/core/logic/Result';
import ComplementaryTaskService from '../../src/services/complementaryTaskService';
import { ComplementaryTask } from '../../src/domain/complementaryTask/ComplementaryTask';
import { TaskStatus } from '../../src/domain/complementaryTask/TaskStatus';
import { UniqueEntityID } from '../../src/core/domain/UniqueEntityID';
import { Container } from 'typedi';
import config from '../../src/config';
describe('ComplementaryTask Aggregate Integration', () => {
    let mockTaskRepo: any;
    let mockCategoryRepo: any;
    let mockVveRepo: any;
    let service: ComplementaryTaskService;

    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);

    const mockCategory = {
        code: 'HULL_CLEAN',
        description: 'Hull Cleaning',
        duration: 120
    };

    const mockVveInProgress = {
        id: new UniqueEntityID('VVE-001'),
        status: 'IN_PROGRESS',
        props: { vesselId: 'Queen Mary' }
    };

    beforeEach(() => {
        Container.reset();
        
        jest.clearAllMocks();

        mockTaskRepo = {
            save: jest.fn().mockResolvedValue(Result.ok()),
            findById: jest.fn(),
            findOverlappingForTeam: jest.fn().mockResolvedValue(null),
            findAllWithFilters: jest.fn()
        };

        mockCategoryRepo = {
            findByCode: jest.fn().mockResolvedValue(mockCategory)
        };

        mockVveRepo = {
            findByDomainId: jest.fn().mockResolvedValue(mockVveInProgress),
            findAll: jest.fn().mockResolvedValue([mockVveInProgress])
        };

        Container.set(config.repos.complementaryTask.name, mockTaskRepo);
        Container.set(config.repos.complementaryTaskCategory.name, mockCategoryRepo);
        Container.set(config.repos.vve.name, mockVveRepo);
        
        service = new ComplementaryTaskService();
    });

    describe('recordTask (Creation Logic)', () => {
        it('should successfully create a task and auto-derive impactsOperations as TRUE for IN_PROGRESS vessel', async () => {
            const taskDTO = {
                vveId: 'VVE-001',
                category: { code: 'HULL_CLEAN' },
                responsibleTeam: 'Team-Alpha',
                startTime: futureDate.toISOString(),
                status: 'ongoing'
            };

            const result = await service.recordTask(taskDTO as any);

            if (result.isFailure) console.error("Erro no recordTask:", result.error);

            expect(result.isSuccess).toBe(true);
            expect(result.getValue().impactsOperations).toBe(true);
        });

        it('should fail if there is a schedule conflict for the team', async () => {
            mockTaskRepo.findOverlappingForTeam.mockResolvedValue({ id: 'OTHER-TASK' });

            const taskDTO = {
                vveId: 'VVE-001',
                category: { code: 'HULL_CLEAN' },
                responsibleTeam: 'Team-Alpha',
                startTime: futureDate.toISOString(),
                status: 'ongoing' 
            };

            const result = await service.recordTask(taskDTO as any);

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain('Task time conflict');
        });
    });

    describe('updateTask (Invariants)', () => {
        it('should prevent setting impactsOperations to true if status is CANCELLED', async () => {
            const taskOrError = ComplementaryTask.create({
                category: mockCategory as any,
                responsibleTeam: 'Team-A',
                startTime: futureDate,
                endTime: new Date(futureDate.getTime() + 120 * 60000),
                status: TaskStatus.ONGOING, // Usar enum
                impactsOperations: false,
                vveId: 'VVE-001'
            });

            const existingTask = taskOrError.getValue();
            mockTaskRepo.findById.mockResolvedValue(existingTask);

            const updateDTO = {
                id: existingTask.id.toString(),
                status: 'cancelled',
                impactsOperations: true
            };

            const result = await service.updateTask(updateDTO as any);

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain('impactsOperations cannot be true');
        });
    });

    describe('listTasks (Data Enrichment)', () => {
        it('should enrich task DTO with Vessel Name from VVE repository', async () => {
            const taskOrError = ComplementaryTask.create({
                category: mockCategory as any,
                responsibleTeam: 'Team-A',
                startTime: futureDate,
                endTime: new Date(futureDate.getTime() + 120 * 60000),
                status: TaskStatus.ONGOING,
                impactsOperations: true,
                vveId: 'VVE-001'
            });

            mockTaskRepo.findAllWithFilters.mockResolvedValue([taskOrError.getValue()]);

            const result = await service.listTasks({});

            expect(result.isSuccess).toBe(true);
            expect(result.getValue()[0].vesselName).toBe('Queen Mary');
        });

        it('should fail to record a task if the start time is in the past', async () => {
            const pastDate = new Date();
            pastDate.setDate(pastDate.getDate() - 1);

            const taskDTO = {
                vveId: 'VVE-001',
                category: { code: 'HULL_CLEAN' },
                responsibleTeam: 'Team-Delta',
                startTime: pastDate.toISOString(), 
                status: 'ongoing'
            };

            const result = await service.recordTask(taskDTO as any);
            
            expect(result.isSuccess).toBe(false);
            expect(result.isFailure).toBe(true);
            expect(result.error).toContain("Task start time cannot be in the past");
            expect(mockTaskRepo.save).not.toHaveBeenCalled();
        });
    });
});