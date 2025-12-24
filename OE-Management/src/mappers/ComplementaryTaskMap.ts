/**
 * ComplementaryTaskMap
 * * This Mapper is responsible for transforming the ComplementaryTask Aggregate
 * between different architectural layers: Data Transfer Objects (DTO),
 * Domain Entities, and Persistence (Database) schemas.
 */

import { Mapper } from "../core/infra/Mapper";
import { ComplementaryTask } from "../domain/complementaryTask/ComplementaryTask";
import { IComplementaryTaskDTO } from "../dto/IComplementaryTaskDTO";
import { ComplementaryTaskCategoryMap } from "./ComplementaryTaskCategoryMap";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";

export class ComplementaryTaskMap extends Mapper<ComplementaryTask> {

    /**
     * Converts a Domain Entity into a DTO for API responses.
     */
    public static toDTO(task: ComplementaryTask): IComplementaryTaskDTO {
        return {
            id: task.id.toString(),
            category: ComplementaryTaskCategoryMap.toDTO(task.props.category),
            responsibleTeam: task.responsibleTeam,
            startTime: task.startTime.toISOString(),
            endTime: task.endTime ? task.endTime.toISOString() : undefined,
            status: task.status,
            impactsOperations: task.impactsOperations,
            vveId: task.vveId
        };
    }

    /**
     * Converts raw data (from database or request) into a Domain Entity.
     */
    public static toDomain(raw: any): ComplementaryTask {
        const category = ComplementaryTaskCategoryMap.toDomain(raw.category);

        const taskOrError = ComplementaryTask.create({
            category: category,
            responsibleTeam: raw.responsibleTeam,
            startTime: new Date(raw.startTime),
            endTime: raw.endTime ? new Date(raw.endTime) : undefined,
            status: raw.status,
            impactsOperations: raw.impactsOperations,
            vveId: raw.vveId
        }, new UniqueEntityID(raw.domainId || raw._id));

        return taskOrError.isSuccess ? taskOrError.getValue() : null;
    }

    /**
     * Converts a Domain Entity into a persistence format for MongoDB.
     */
    public static toPersistence(task: ComplementaryTask): any {
        return {
            domainId: task.id.toString(),
            category: ComplementaryTaskCategoryMap.toPersistence(task.props.category),
            responsibleTeam: task.responsibleTeam,
            startTime: task.startTime,
            endTime: task.endTime,
            status: task.status,
            impactsOperations: task.impactsOperations,
            vveId: task.vveId
        };
    }
}