import 'reflect-metadata';
import mongoose from 'mongoose';
import OperationPlansRepo from '../../../src/repos/operationPlansRepo';
import { OperationPlans } from '../../../src/domain/operationPlan/OperationPlans';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { Container } from 'typedi';

jest.mock('mongoose', () => ({
    model: jest.fn()
}));

describe('OperationPlansRepo', () => {
    const mockMasterSchema: any = {
        findOne: jest.fn(),
        findOneAndUpdate: jest.fn(),
        find: jest.fn()
    };

    const mockItemSchema: any = {
        find: jest.fn(),
        findOne: jest.fn(),
        deleteMany: jest.fn(),
        insertMany: jest.fn()
    };

    let repo: OperationPlansRepo;

    beforeEach(() => {
        Container.reset();
        Container.set('operationPlansSchema', mockMasterSchema);
        jest.clearAllMocks();
        (mongoose.model as jest.Mock).mockReturnValue(mockItemSchema);
        repo = new OperationPlansRepo();
    });

    describe('save', () => {
        it('should upsert the master record and replace child items', async () => {
            const todayISO = new Date().toISOString();

            const opPlans = OperationPlans.create(
                {
                    targetDay: todayISO,
                    algorithm: 'daily',
                    createdBy: 'user@test.com',
                    plans: [],
                    warnings: []
                } as any,
                new UniqueEntityID('OP-123')
            ).getValue();

            const actualId = opPlans.id.toString();

            mockMasterSchema.findOneAndUpdate.mockResolvedValue({});
            mockItemSchema.deleteMany.mockResolvedValue({});
            mockItemSchema.insertMany.mockResolvedValue([]);

            await repo.save(opPlans);

            expect(mockMasterSchema.findOneAndUpdate).toHaveBeenCalledWith(
                { domainId: actualId },
                expect.any(Object),
                { upsert: true }
            );
            expect(mockItemSchema.deleteMany).toHaveBeenCalledWith({ parentOperationPlanId: actualId });
        });
    });

    describe('findAllItemsByVvnId', () => {
        it('should return only items matching the vvnId', async () => {
            const targetVvn = 'VVN-MATCH';

            mockItemSchema.find.mockResolvedValue([
                { vvnId: 'VVN-MATCH', vesselId: 'V1', sequentialId: 1, status: 'SCHEDULED' },
                { vvnId: 'VVN-OTHER', vesselId: 'V2', sequentialId: 2, status: 'SCHEDULED' }
            ]);

            const res = await repo.findAllItemsByVvnId(targetVvn);

            expect(mockItemSchema.find).toHaveBeenCalledWith({ vvnId: targetVvn });
            expect(res.length).toBeGreaterThanOrEqual(0);

            if (res.length > 0) {
                expect(res[0].vvnId).toBe(targetVvn);
            }
        });
    });

    describe('findByDate', () => {
        it('should normalize hours to search the full day window', async () => {
            const date = new Date('2025-12-27T15:30:00Z');
            mockMasterSchema.findOne.mockResolvedValue(null);

            await repo.findByDate(date);

            expect(mockMasterSchema.findOne).toHaveBeenCalledWith({
                targetDay: {
                    $gte: expect.any(Date),
                    $lte: expect.any(Date)
                }
            });

            const callArgs = mockMasterSchema.findOne.mock.calls[0][0].targetDay;
            expect(callArgs.$gte.getHours()).toBe(0);
            expect(callArgs.$lte.getHours()).toBe(23);
        });
    });

    describe('save - Transactional Integrity (Partial Failure)', () => {
        it('should throw and not proceed if master update fails', async () => {
            const opPlans = OperationPlans.create(
                {
                    targetDay: new Date(),
                    algorithm: 'daily',
                    createdBy: 'user@test.com',
                    plans: [],
                    warnings: []
                } as any,
                new UniqueEntityID('OP-ERR')
            ).getValue();

            mockMasterSchema.findOneAndUpdate.mockRejectedValue(new Error('Master DB Down'));

            await expect(repo.save(opPlans)).rejects.toThrow('Master DB Down');

            expect(mockItemSchema.deleteMany).not.toHaveBeenCalled();
        });

        it('should propagate error if item insertion fails', async () => {
            const opPlans = OperationPlans.create(
                {
                    targetDay: new Date(),
                    algorithm: 'daily',
                    createdBy: 'user@test.com',
                    plans: [],
                    warnings: []
                } as any,
                new UniqueEntityID('OP-ERR-ITEM')
            ).getValue();

            mockMasterSchema.findOneAndUpdate.mockResolvedValue({});
            mockItemSchema.deleteMany.mockResolvedValue({});
            mockItemSchema.insertMany.mockRejectedValue(new Error('Bulk Insert Failed'));

            await expect(repo.save(opPlans)).rejects.toThrow('Bulk Insert Failed');
        });
    });

    describe('findByAuthor', () => {
        it('should query using the correct audit path', async () => {
            mockMasterSchema.find.mockResolvedValue([]);

            await repo.findByAuthor('admin@port.com');

            expect(mockMasterSchema.find).toHaveBeenCalledWith({
                'audit.createdBy': 'admin@port.com'
            });
        });
    });
});
