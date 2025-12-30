import 'reflect-metadata';
import ComplementaryTaskRepo from '../../../src/repos/complementaryTaskRepo';
import {ComplementaryTask} from '../../../src/domain/complementaryTask/ComplementaryTask';
import {UniqueEntityID} from '../../../src/core/domain/UniqueEntityID';
import { Container } from 'typedi';
describe('ComplementaryTaskRepo', () => {
    const mockTaskSchema: any = {
        findOne: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
    };

    let repo: ComplementaryTaskRepo;

    const validTaskData = {
        domainId: 'TASK-001',
        category: {
            domainId: 'CAT-01',
            name: 'Cleaning',
            duration: 60
        },
        responsibleTeam: 'Team Alpha',
        startTime: new Date('2025-12-27T10:00:00Z'),
        endTime: new Date('2025-12-27T11:00:00Z'),
        status: 'ongoing',
        impactsOperations: true,
        vveId: 'VVE-EXE-01'
    };

    beforeEach(() => {
        Container.reset();
        Container.set('complementaryTaskSchema', mockTaskSchema);
        jest.clearAllMocks();
        repo = new ComplementaryTaskRepo();
    });

    describe('save', () => {
        it('should create a new task if it does not exist', async () => {
            const task = ComplementaryTask.create({
                category: {props: {name: 'Cleaning'}, code: {value: 'CAT-01'}} as any,
                responsibleTeam: 'Team Alpha',
                startTime: validTaskData.startTime,
                endTime: validTaskData.endTime,
                status: 'ongoing' as any,
                impactsOperations: true,
                vveId: 'VVE-EXE-01'
            }, new UniqueEntityID('TASK-001')).getValue();

            mockTaskSchema.findOne.mockResolvedValue(null);
            mockTaskSchema.create.mockResolvedValue(validTaskData);

            const result = await repo.save(task);
            
            if (!result) {
                console.log("Mapper falhou! Verifique se 'ongoing' está no Enum e se a categoria está correta.");
            }

            expect(mockTaskSchema.create).toHaveBeenCalled();
            expect(result).not.toBeNull();
            expect(result.id.toString()).toBe('TASK-001');
        });
    });

    describe('findOverlappingForTeam', () => {
        it('should return a task if a time conflict exists', async () => {
            mockTaskSchema.findOne.mockResolvedValue(validTaskData);

            const start = new Date('2025-12-27T10:30:00Z');
            const end = new Date('2025-12-27T11:30:00Z');

            const res = await repo.findOverlappingForTeam('Team Alpha', start, end);

            expect(res).not.toBeNull();
        });
    });

    describe('findAllWithFilters', () => {
        it('should use $in operator when multiple vveIds are provided', async () => {
            mockTaskSchema.find.mockResolvedValue([validTaskData]);

            const filters = {vveIds: ['VVE-1', 'VVE-2'], status: 'ongoing'};
            await repo.findAllWithFilters(filters);

            expect(mockTaskSchema.find).toHaveBeenCalledWith({
                vveId: {$in: ['VVE-1', 'VVE-2']},
                status: 'ongoing'
            });
        });

        it('should prioritize single vveId over vveIds array', async () => {
            mockTaskSchema.find.mockResolvedValue([]);

            const filters = {vveId: 'VVE-SINGLE', vveIds: ['VVE-ARRAY']};
            await repo.findAllWithFilters(filters);

            expect(mockTaskSchema.find).toHaveBeenCalledWith({
                vveId: 'VVE-SINGLE'
            });
        });
    });

    describe('findOngoingImpacting', () => {
        it('should query for ongoing and impacting tasks', async () => {
            mockTaskSchema.find.mockResolvedValue([]);

            await repo.findOngoingImpacting();

            expect(mockTaskSchema.find).toHaveBeenCalledWith({
                status: 'ongoing',
                impactsOperations: true
            });
        });
    });
});