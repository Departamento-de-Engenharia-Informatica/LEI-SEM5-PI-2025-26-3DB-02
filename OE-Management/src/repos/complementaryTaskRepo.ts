/**
 * Mongoose implementation of the ComplementaryTask Repository.
 * Manages the lifecycle and queries for complementary task documents.
 */
import { Service, Inject } from 'typedi';
import { IComplementaryTaskRepo } from './IRepos/IComplementaryTaskRepo';
import { ComplementaryTask } from '../domain/complementaryTask/ComplementaryTask';
import { ComplementaryTaskId } from '../domain/complementaryTask/ComplementaryTaskId';
import { ComplementaryTaskMap } from '../mappers/ComplementaryTaskMap';
import { Model, Document } from 'mongoose';
import { IComplementaryTaskPersistence } from '../dataschema/IComplementaryTaskPersistence';
import config from '../config';

@Service({ name: config.services.complementaryTask.name })
export default class ComplementaryTaskRepo implements IComplementaryTaskRepo {
    constructor(
        @Inject('complementaryTaskSchema') private taskSchema : Model<IComplementaryTaskPersistence & Document>
    ) {}

    public async exists(task: ComplementaryTask): Promise<boolean> {
        const idX = task.id instanceof ComplementaryTaskId ? (<ComplementaryTaskId>task.id).id.toValue() : task.id;
        const res = await this.taskSchema.findOne({ domainId: idX });
        return !!res;
    }

    public async save(task: ComplementaryTask): Promise<ComplementaryTask> {
        const query = { domainId: task.id.toString() };
        const rawTask = ComplementaryTaskMap.toPersistence(task);

        const taskDocument = await this.taskSchema.findOne(query);

        if (taskDocument) {
            // Update existing document fields
            taskDocument.category = rawTask.category;
            taskDocument.responsibleTeam = rawTask.responsibleTeam;
            taskDocument.startTime = rawTask.startTime;
            taskDocument.endTime = rawTask.endTime;
            taskDocument.status = rawTask.status;
            taskDocument.impactsOperations = rawTask.impactsOperations;
            taskDocument.vveId = rawTask.vveId;

            await taskDocument.save();
            return ComplementaryTaskMap.toDomain(taskDocument);
        } else {
            // Create new document
            const created = await this.taskSchema.create(rawTask);
            return ComplementaryTaskMap.toDomain(created);
        }
    }

    public async findById(id: ComplementaryTaskId | string): Promise<ComplementaryTask | null> {
        const domainId = id instanceof ComplementaryTaskId ? id.id.toValue() : id;
        const record = await this.taskSchema.findOne({ domainId });

        return record ? ComplementaryTaskMap.toDomain(record) : null;
    }

    public async findByVveId(vveId: string): Promise<ComplementaryTask[]> {
        const records = await this.taskSchema.find({ vveId: vveId });
        return records.map(record => ComplementaryTaskMap.toDomain(record));
    }

    public async findOngoingImpacting(): Promise<ComplementaryTask[]> {
        const records = await this.taskSchema.find({
            status: 'ongoing',
            impactsOperations: true
        });
        return records.map(record => ComplementaryTaskMap.toDomain(record));
    }

    public async findAll(): Promise<ComplementaryTask[]> {
        const records = await this.taskSchema.find({});
        return records.map(record => ComplementaryTaskMap.toDomain(record));
    }
}