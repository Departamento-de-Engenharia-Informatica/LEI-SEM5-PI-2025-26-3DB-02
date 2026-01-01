import { Service, Inject, Container } from 'typedi';
import config from '../config';
import IVVEService from './IServices/IVVEService';
import { IVVERepo } from '../repos/IRepos/IVVERepo';
import { IOperationPlansRepo } from '../repos/IRepos/IOperationPlansRepo';
import { IComplementaryTaskRepo } from '../repos/IRepos/IComplementaryTaskRepo';
import { IVVEDTO } from '../dto/IVVEDTO';
import { ICreateVVEDTO } from '../dto/ICreateVVEDTO';
import { VesselVisitExecution } from '../domain/vesselVisitExecution/VesselVisitExecution';
import { VVEMap } from '../mappers/VVEMap';
import { Result } from '../core/logic/Result';
import { AuditInfo } from '../domain/AuditInfo';
import { UniqueEntityID } from "../core/domain/UniqueEntityID";
import { IListVVEDTO } from '../dto/IListVVEDTO';
import { ExecutedOperation } from "../domain/vesselVisitExecution/ExecutedOperation";
import {OperationPlan} from "../domain/operationPlan/OperationPlan"
import {OperationPlans} from "../domain/operationPlan/OperationPlans"



@Service({ name: config.services.vve.name })
export default class VVEService implements IVVEService {

    /**
     * Parameterless constructor.
     * By maintaining an empty constructor, the service bypasses eager dependency
     * injection during the application's bootstrap phase. This architectural
     * choice eliminates initialization-order conflicts and prevents "circular
     * dependency" deadlocks between interrelated modules.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Vessel Visit Execution (VVE) Repository.
     * Resolves the IVVERepo instance from the TypeDI Container on-demand.
     * This ensures that the VVE persistence layer is fully initialized and
     * its Mongoose schemas are compiled before any execution logic is performed.
     * @private
     * @returns {IVVERepo} The resolved VVE repository.
     */
    private get vveRepo(): IVVERepo {
        return Container.get(config.repos.vve.name);
    }

    /**
     * Lazy-loaded getter for the Operation Plans Repository.
     * Dynamically retrieves the repository responsible for managing operational
     * schedules. This "Just-In-Time" resolution allows the service to cross-validate
     * execution data against master plans without risk of 'undefined' references
     * during startup.
     * @private
     * @returns {IOperationPlansRepo} The resolved Operation Plans repository.
     */
    private get opPlanRepo(): IOperationPlansRepo {
        return Container.get(config.repos.operationPlans.name);
    }

    /**
     * Lazy-loaded getter for the Complementary Task Repository.
     * Resolves the repository used to verify cargo operations and task status.
     * Using a getter here is critical for the VVE lifecycle, as it prevents
     * instantiation-time timing issues when checking for pending tasks.
     * @private
     * @returns {IComplementaryTaskRepo} The resolved Task repository.
     */
    private get taskRepo(): IComplementaryTaskRepo {
        return Container.get(config.repos.complementaryTask.name);
    }

    /**
     * Creates a VVE by matching arrival data against available operation plans.
     * Validates capacity across all existing plan aggregates for the specified VVN.
     */
    public async createVVE(vveDTO: ICreateVVEDTO, userEmail: string): Promise<Result<IVVEDTO>> {
        try {
            // Retrieve all planned items for the VVN across all plan aggregates
            const plannedItems = await this.opPlanRepo.findAllItemsByVvnId(vveDTO.vvnId);

            if (plannedItems.length === 0) {
                return Result.fail<IVVEDTO>(`No operation plans found for the provided VVN ID.`);
            }

            // Fetch existing executions to determine the next sequential index
            const existingExecutions = await this.vveRepo.findAllByVvnId(vveDTO.vvnId);
            const countExec = existingExecutions.length;
            const countPlan = plannedItems.length;

            // Capacity validation: Ensure we do not exceed the number of planned operations
            if (countExec >= countPlan) {
                return Result.fail<IVVEDTO>(
                    `Capacity exhausted: ${countExec}/${countPlan} plans already executed for VVN ${vveDTO.vvnId}.`
                );
            }

            // Select the next sequential plan item
            const nextPlanItem = plannedItems[countExec];

            const parentId = nextPlanItem.props.parentOperationPlanId;
            const parentAggregate = await this.opPlanRepo.findById(parentId);

            if (!parentAggregate) {
                return Result.fail<IVVEDTO>(`Critical error: Master plan aggregate ${parentId} not found.`);
            }

            // Generate a standardized sequential execution ID
            const executionId = `${vveDTO.vvnId}-EXE-0${countExec + 1}`;
            const audit = new AuditInfo(userEmail, "Initial execution record creation");

            const vveOrError = VesselVisitExecution.create({
                vvnId: vveDTO.vvnId,
                vesselId: nextPlanItem.props.vesselId,
                operationPlanId: nextPlanItem.id.toString(),
                parentOperationPlanId: parentAggregate.id.toString(),
                actualArrivalTime: new Date(vveDTO.actualArrivalTime),
                actualDockId: nextPlanItem.props.dockId,
                actualCraneId: nextPlanItem.props.craneId,
                actualStorageId: nextPlanItem.props.storageId,
                actualStaffIds: nextPlanItem.props.staffIds,
                audit: audit
            }, new UniqueEntityID(executionId));

            if (vveOrError.isFailure) {
                return Result.fail<IVVEDTO>(vveOrError.error);
            }

            const vveResult = vveOrError.getValue();
            await this.vveRepo.save(vveResult);

            return Result.ok<IVVEDTO>(VVEMap.toDTO(vveResult));

        } catch (e) {
            return Result.fail<IVVEDTO>(e.message || "An unexpected error occurred during VVE creation.");
        }
    }

    /**
     * Records actual berthing details.
     * Updates the execution record and refreshes audit metadata.
     */
    public async recordBerthing(vveId: string, berthTime: Date, dockId: string, userEmail: string): Promise<Result<IVVEDTO>> {
        try {
            const vve = await this.vveRepo.findByDomainId(vveId);
            if (!vve) {
                return Result.fail<IVVEDTO>("Execution record not found.");
            }

            // Update domain properties including discrepancy logic
            vve.recordBerthing(berthTime, dockId, userEmail);

          
            await this.vveRepo.save(vve);

            return Result.ok<IVVEDTO>(VVEMap.toDTO(vve));
        } catch (e) {
            return Result.fail<IVVEDTO>(e.message);
        }
    }

    /**
     * Retrieves all VVE records for system monitoring.
     */
    /**
     * Retrieves all VVE records for system monitoring.
     * @returns Result.ok with the list of DTOs or Result.fail if none are found.
     */
    public async getAllVVEs(): Promise<Result<IVVEDTO[]>> {
        try {
            const vves = await this.vveRepo.findAll();
            
            if (!vves || vves.length === 0) {
                return Result.fail<IVVEDTO[]>("No vessel visit executions found.");
            }

            const vveDTOs = vves.map(vve => VVEMap.toDTO(vve));
            return Result.ok<IVVEDTO[]>(vveDTOs);
        } catch (e) {
            return Result.fail<IVVEDTO[]>(e.message || "An error occurred while fetching VVEs.");
        }
    }

    /**
     * Finalizes the Vessel Visit Execution lifecycle.
     * * Workflow:
     * 1. Validates the existence of the execution record.
     * 2. Cross-checks with the Task Repository to ensure all associated cargo operations
     * are in a 'completed' state.
     * 3. Invokes domain logic to record unberth/departure times and transition status to COMPLETED.
     * 4. Persists the updated aggregate and returns the result.
     * * @param vveId - Unique identifier of the VVE.
     * @param unberthTime - Actual time the vessel left the berth.
     * @param departureTime - Actual time the vessel exited port limits.
     * @param userEmail - Identifier of the operator performing the action.
     * @returns Result object with the completed VVE DTO or a descriptive error.
     */
    public async completeVVE(
        vveId: string,
        unberthTime: Date,
        departureTime: Date,
        userEmail: string
    ): Promise<Result<IVVEDTO>> {
        try {
            // 1. Verify VVE existence
            const vve = await this.vveRepo.findByDomainId(vveId);
            if (!vve) return Result.fail<IVVEDTO>("Execution record not found.");

            // 2. CARGO OPERATIONS VALIDATION
            // Retrieve all tasks linked to this specific execution
            const associatedTasks = await this.taskRepo.findByVveId(vveId);

            // Filter for tasks that are not yet 'completed' (e.g., 'ongoing' or 'cancelled')
            // Requirement: Completion is only allowed if all operations are finished.
            const pendingTasks = associatedTasks.filter(task => task.status !== "completed");

            if (pendingTasks.length > 0) {
                return Result.fail<IVVEDTO>(
                    `Cannot complete VVE: There are ${pendingTasks.length} pending cargo operations (tasks) that are not finished.`
                );
            }

            // 3. Domain Logic Execution
            // This validates chronology and locks the aggregate state
            vve.completeExecution(unberthTime, departureTime, userEmail);

            // 4. Persistence
            await this.vveRepo.save(vve);

            return Result.ok<IVVEDTO>(VVEMap.toDTO(vve));
        } catch (e) {
            return Result.fail<IVVEDTO>(e.message);
        }
    }

    /**
     * Places an active Vessel Visit Execution into a SUSPENDED state.
     * * This is used for temporary operational halts (e.g., equipment failure or weather conditions).
     * While suspended, the system can automatically adjust the impact rules for new tasks.
     * * @param vveId - Unique identifier of the VVE.
     * @param reason - Justification for the suspension.
     * @param userEmail - Operator performing the suspension.
     * @returns Result object with the updated VVE DTO.
     */
    public async suspendVVE(vveId: string, reason: string, userEmail: string): Promise<Result<IVVEDTO>> {
        try {
            const vve = await this.vveRepo.findByDomainId(vveId);
            if (!vve) {
                return Result.fail<IVVEDTO>("Execution record not found.");
            }

            // Apply domain logic for state transition
            vve.suspendExecution(reason, userEmail);

            // Save updated state
            await this.vveRepo.save(vve);

            return Result.ok<IVVEDTO>(VVEMap.toDTO(vve));
        } catch (e) {
            return Result.fail<IVVEDTO>(e.message);
        }
    }

    /**
     * Retrieves Vessel Visit Executions using optional filters and returns
     * a list of summaries including computed metrics required by US 4.1.10.
     *
     * Supported filters:
     * - from/to: date range applied to actualArrivalTime
     * - vesselId: exact vessel match
     * - status: execution status match
     *
     * Metrics returned (in minutes):
     * - waitingForBerthingMinutes
     * - berthOccupancyMinutes
     * - turnaroundMinutes
     *
     * @param filters Search criteria.
     * @returns Result.ok with list of IVVEListDTO or Result.fail if none are found.
     */
    public async searchVVEs(filters: {
        from?: Date;
        to?: Date;
        vesselId?: string;
        status?: string;
    }): Promise<Result<IVVEListDTO[]>> {
        try {
            if (filters.from && filters.to && filters.from > filters.to) {
                return Result.fail<IVVEListDTO[]>("The 'from' date cannot be after the 'to' date.");
            }
            
            const vves = await this.vveRepo.findByFilters(filters);

            if (!vves || vves.length === 0) {
                return Result.fail<IVVEListDTO[]>("No vessel visit executions found.");
            }

            const dtos: IVVEListDTO[] = vves.map(vve => {
                const dto = VVEMap.toDTO(vve);

                const arrival = dto.actualArrivalTime ? new Date(dto.actualArrivalTime) : undefined;
                const berth = dto.actualBerthTime ? new Date(dto.actualBerthTime) : undefined;
                const unberth = dto.actualUnberthTime ? new Date(dto.actualUnberthTime) : undefined;
                const departure = dto.actualDepartureTime ? new Date(dto.actualDepartureTime) : undefined;

                return {
                    id: dto.id,
                    vvnId: dto.vvnId,
                    vesselId: dto.vesselId,
                    status: dto.status,
                    actualArrivalTime: dto.actualArrivalTime,
                    actualBerthTime: dto.actualBerthTime,
                    actualUnberthTime: dto.actualUnberthTime,
                    actualDepartureTime: dto.actualDepartureTime,
                    actualDockId: dto.actualDockId,
                    waitingForBerthingMinutes: this.diffMinutes(arrival, berth),
                    berthOccupancyMinutes: this.diffMinutes(berth, unberth),
                    turnaroundMinutes: this.diffMinutes(arrival, departure),
                    createdAt: dto.createdAt,
                    updatedAt: dto.updatedAt
                };
            });

            return Result.ok<IVVEListDTO[]>(dtos);
        } catch (e) {
            return Result.fail<IVVEListDTO[]>(
                e.message || "An error occurred while searching VVEs with metrics."
            );
        }
    }

    /**
     * Computes the difference in minutes between two timestamps.
     * Returns null if any date is missing or if chronology is invalid.
     *
     * @param start Start date.
     * @param end End date.
     * @returns Rounded minute difference or null.
     */
    private diffMinutes(start?: Date, end?: Date): number | null {
        if (!start || !end) return null;

        const ms = end.getTime() - start.getTime();
        if (ms < 0) return null;

        return Math.round(ms / 60000);
    }


    public async getParentOperationPlanFromVVE(
        vveId: string
    ): Promise<Result<OperationPlans>> {

        const vve = await this.vveRepo.findByDomainId(vveId);
        if (!vve) return Result.fail("VVE not found.");

        const parentId = vve.props.parentOperationPlanId;

        const parentPlan = await this.opPlanRepo.findById(parentId);
        if (!parentPlan) {
            return Result.fail("Parent OperationPlan not found.");
        }

        return Result.ok(parentPlan);
    }

    public async addExecutedOperationToVVE(
        vveId: string,
        operationPlanId: string | undefined,
        overrides: ExecutedOperationOverrides | undefined,
        unplannedData: {
            dockId: string;
            craneId: string;
            storageId?: string;
            staffIds: string[];
            executionNotes?: string;
        } | undefined,
        userEmail: string
    ): Promise<Result<IVVEDTO>> {

        const vve = await this.vveRepo.findByDomainId(vveId);
        if (!vve) return Result.fail("VVE not found.");

        let executedOperation: ExecutedOperation;

        /** ✅ Guard clauses first */
        if (operationPlanId && unplannedData) {
            return Result.fail(
                "Provide either operationPlanId OR unplannedData, not both."
            );
        }

        if (!operationPlanId && !unplannedData) {
            return Result.fail(
                "Either operationPlanId or unplannedData must be provided."
            );
        }

        if (operationPlanId) {
            const parentPlanResult = await this.getParentOperationPlanFromVVE(vveId);
            if (parentPlanResult.isFailure) return Result.fail(parentPlanResult.error);

            const parentPlan = parentPlanResult.getValue();

            // Search child inside parent
            const operationPlan = this.findChildInParent(parentPlan, operationPlanId);
            if (!operationPlan) return Result.fail("OperationPlan not found inside parent.");

            // Mark as executed
            operationPlan.markAsExecuted(userEmail);

            // Save parent (with updated child)
            await this.opPlanRepo.save(parentPlan);

            // Create executed operation for VVE
            executedOperation = ExecutedOperation.createFromOperationPlan(operationPlan, overrides);
        } else {
            executedOperation = ExecutedOperation.createUnplanned(unplannedData!);
        }


        vve.addExecutedOperation(executedOperation, userEmail);
        await this.vveRepo.save(vve);

        return Result.ok(VVEMap.toDTO(vve));
    }
// In your service or repo
    private findChildInParent(parent: OperationPlans, childId: string): OperationPlan | null {
        return parent.plans.find(p => p.operationPlanId.value === childId) || null;
    }

}