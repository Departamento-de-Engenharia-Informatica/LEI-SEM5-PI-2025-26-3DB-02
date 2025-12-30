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
import { Inject, Service, Container } from 'typedi';
import config from '../config';

import IComplementaryTaskController from './IControllers/IComplementaryTaskController';
import IComplementaryTaskService from '../services/IServices/IComplementaryTaskService';
import { IComplementaryTaskDTO } from '../dto/IComplementaryTaskDTO';
import { Result } from '../core/logic/Result';

@Service({ name: config.controllers.complementaryTask.name })
export default class ComplementaryTaskController implements IComplementaryTaskController {
    
    /**
     * Parameterless constructor.
     * By keeping the constructor empty, we bypass eager dependency injection.
     * This prevents the "not a function" errors typically caused by circular
     * dependencies or services being accessed before they are fully initialized
     * during the application's startup sequence.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Complementary Task Service.
     * * This implementation resolves the dependency on-demand from the TypeDI Container
     * only when a specific method is invoked. This ensures that:
     * 1. The service instance is always fully hydrated before use.
     * 2. Execution-time binding is used instead of instantiation-time binding.
     * * @returns {IComplementaryTaskService} The service instance registered in the container.
     * @private
     */
    private get taskService(): IComplementaryTaskService {
        return Container.get(config.services.complementaryTask.name);
    }
    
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
    public createTask = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const taskOrError = (await this.taskService.recordTask(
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
    public listTasks = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const filters = {
                vveId: req.query.vveId as string,
                status: req.query.status as string,
                vesselName: req.query.vesselName as string
            };

            const tasksOrError = (await this.taskService.listTasks(filters)) as Result<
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
    public updateTask = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const taskOrError = (await this.taskService.updateTask(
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