/**
 * ComplementaryTask Controller
 *
 * Handles HTTP requests related to the lifecycle of complementary tasks.
 * Supports:
 * - Task creation
 * - Task listing with optional filters
 * - Task updates
 * - Query for ongoing tasks that impact operations
 *
 * Note:
 * This project Result implementation does not expose errorValue() as a function.
 * Use readResultError() to extract the error payload safely.
 */

import { Request, Response, NextFunction } from 'express';
import { Inject, Service } from 'typedi';
import config from '../config';

import IComplementaryTaskController from './IControllers/IComplementaryTaskController';
import IComplementaryTaskService from '../services/IServices/IComplementaryTaskService';
import { IComplementaryTaskDTO } from '../dto/IComplementaryTaskDTO';
import { Result } from '../core/logic/Result';

@Service({ name: config.controllers.complementaryTask.name })
export default class ComplementaryTaskController implements IComplementaryTaskController {
    constructor(
        // Injects the service instance using TypeDI
        @Inject(config.services.complementaryTask.name)
        private taskServiceInstance: IComplementaryTaskService
    ) {}

    /**
     * Extracts the error payload from a Result instance in a safe way.
     *
     * @param r Result instance
     * @returns The error value (string/object) to be returned to the client
     */
    private readResultError(r: Result<any>): any {
        const anyR = r as any;
        return anyR.errorValue ?? anyR.error ?? 'Unknown error';
    }

    /**
     * POST /complementary-tasks
     * Records a new task in the system.
     */
    public async createTask(req: Request, res: Response, next: NextFunction) {
        try {
            const taskOrError = (await this.taskServiceInstance.recordTask(
                req.body as IComplementaryTaskDTO
            )) as Result<IComplementaryTaskDTO>;

            if (taskOrError.isFailure) {
                // Returns a 400 Bad Request
                return res.status(400).json({ error: taskOrError.error });
            }

            return res.status(201).json(taskOrError.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * GET /complementary-tasks
     * Lists tasks based on optional query filters (vveId, status, vesselName).
     */
    public async listTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                vveId: req.query.vveId as string,
                status: req.query.status as string,
                vesselName: req.query.vesselName as string
            };

            const tasksOrError = (await this.taskServiceInstance.listTasks(filters)) as Result<
                IComplementaryTaskDTO[]
            >;

            if (tasksOrError.isFailure) {
                return res.status(400).json({ error: tasksOrError.error });
            }

            const taskList = tasksOrError.getValue();

            // Check if the list is empty
            if (!taskList || taskList.length === 0) {
                return res.status(200).json({
                    message: "No complementary tasks have been found."
                });
            }

            return res.status(200).json(tasksOrError.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * PATCH /complementary-tasks
     * Updates an existing task.
     */
    public async updateTask(req: Request, res: Response, next: NextFunction) {
        try {
            const taskOrError = (await this.taskServiceInstance.updateTask(
                req.body as IComplementaryTaskDTO
            )) as Result<IComplementaryTaskDTO>;

            if (taskOrError.isFailure) {
                return res.status(404).json({ error: this.readResultError(taskOrError) });
            }

            return res.status(200).json(taskOrError.getValue());
        } catch (e) {
            return next(e);
        }
    }
}