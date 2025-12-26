import { Service, Inject } from 'typedi';
import config from '../config';
import IVVEService from './IServices/IVVEService';
import { IVVERepo } from '../repos/IRepos/IVVERepo';
import { IOperationPlansRepo } from '../repos/IRepos/IOperationPlansRepo';
import { IVVEDTO } from '../dto/IVVEDTO';
import { ICreateVVEDTO } from '../dto/ICreateVVEDTO';
import { VesselVisitExecution } from '../domain/vesselVisitExecution/VesselVisitExecution';
import { VVEMap } from '../mappers/VVEMap';
import { Result } from '../core/logic/Result';
import { AuditInfo } from '../domain/AuditInfo';
import { UniqueEntityID } from "../core/domain/UniqueEntityID";

@Service({ name: config.services.vve.name })
export default class VVEService implements IVVEService {
    constructor(
        @Inject(config.repos.vve.name) private vveRepo: IVVERepo,
        @Inject(config.repos.operationPlans.name) private opPlanRepo: IOperationPlansRepo
    ) {}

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
            vve.recordBerthing(berthTime, dockId);

            // Update audit information using the immutable update pattern
            vve.props.audit = vve.props.audit.update(
                userEmail,
                `Recorded actual berth time at ${dockId}`
            );

            await this.vveRepo.save(vve);

            return Result.ok<IVVEDTO>(VVEMap.toDTO(vve));
        } catch (e) {
            return Result.fail<IVVEDTO>(e.message);
        }
    }

    /**
     * Retrieves all VVE records for system monitoring.
     */
    public async getAllVVEs(): Promise<Result<IVVEDTO[]>> {
        try {
            const vves = await this.vveRepo.findAll();
            const vveDTOs = (vves || []).map(vve => VVEMap.toDTO(vve));
            return Result.ok<IVVEDTO[]>(vveDTOs);
        } catch (e) {
            return Result.fail<IVVEDTO[]>(e.message);
        }
    }
}