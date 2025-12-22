/**
 * ComplementaryTask Controller
 * * Handles HTTP requests related to the lifecycle of complementary tasks.
 * It manages task creation, filtering, updates, and specific queries for impactful tasks.
 */
import { Request, Response, NextFunction } from 'express';
import { Inject, Service } from 'typedi';
import config from "../config";
import IComplementaryTaskController from "./IControllers/IComplementaryTaskController";
import IComplementaryTaskService from '../services/IServices/IComplementaryTaskService';
import { IComplementaryTaskDTO } from '../dto/IComplementaryTaskDTO';
import { Result } from "../core/logic/Result";

@Service({ name: config.controllers.complementaryTask.name })
export default class ComplementaryTaskController implements IComplementaryTaskController {
    constructor(
        // Injects the service instance using TypeDI
        @Inject(config.services.complementaryTask.name) private taskServiceInstance : IComplementaryTaskService
    ) {}

    /**
     * POST /complementary-tasks
     * Records a new task in the system.
     */
    public async createTask(req: Request, res: Response, next: NextFunction) {
        try {
            const taskOrError = await this.taskServiceInstance.recordTask(req.body as IComplementaryTaskDTO) as Result<IComplementaryTaskDTO>;

            if (taskOrError.isFailure) {
                return res.status(402).send(taskOrError.errorValue()); // Returns error if validation or logic fails
            }

            const taskDTO = taskOrError.getValue();
            return res.json(taskDTO).status(201); // Returns the created task DTO
        }
        catch (e) {
            return next(e); // Forwards error to Express global error handler
        }
    };

    /**
     * GET /complementary-tasks
     * Lists tasks based on query filters (vveId, status, vesselId).
     */
    public async listTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                vveId: req.query.vveId as string,
                status: req.query.status as string,
                vesselId: req.query.vesselId as string
            };

            const tasksOrError = await this.taskServiceInstance.listTasks(filters) as Result<IComplementaryTaskDTO[]>;

            if (tasksOrError.isFailure) {
                return res.status(404).send(tasksOrError.errorValue());
            }

            return res.json(tasksOrError.getValue()).status(200);
        }
        catch (e) {
            return next(e);
        }
    };

    /**
     * PATCH /complementary-tasks
     * Updates an existing task's information.
     */
    public async updateTask(req: Request, res: Response, next: NextFunction) {
        try {
            const taskOrError = await this.taskServiceInstance.updateTask(req.body as IComplementaryTaskDTO) as Result<IComplementaryTaskDTO>;

            if (taskOrError.isFailure) {
                return res.status(404).send(taskOrError.errorValue());
            }

            return res.json(taskOrError.getValue()).status(200);
        }
        catch (e) {
            return next(e);
        }
    };

    /**
     * GET /complementary-tasks/ongoing-impactful
     * Specialized query to fetch tasks that are currently active and impact operations.
     */
    public async getOngoingImpactful(req: Request, res: Response, next: NextFunction) {
        try {
            const tasksOrError = await this.taskServiceInstance.getOngoingImpactingTasks() as Result<IComplementaryTaskDTO[]>;

            if (tasksOrError.isFailure) {
                return res.status(400).send(tasksOrError.errorValue());
            }

            return res.json(tasksOrError.getValue()).status(200);
        } catch (e) {
            return next(e);
        }
    }
}