import { Service, Inject, Container } from 'typedi';
import config from '../config';
import { PlanningAlgorithm } from '../domain/operationPlan/PlanningAlgorithm';
import IOperationPlansService from './IServices/IOperationPlansService';
import { IOperationPlansRepo } from '../repos/IRepos/IOperationPlansRepo';
import { IOperationPlansDTO } from '../dto/IOperationPlansDTO';
import { IOperationPlanDTO } from '../dto/IOperationPlanDTO';
import { OperationPlansMap } from '../mappers/OperationPlansMap';
import { OperationPlanMap } from '../mappers/OperationPlanMap';
import { Result } from '../core/logic/Result';
import axios from 'axios';
import https from 'https';

/**
 * Service responsible for orchestrating Operation Plans logic.
 * Connects the OEM module with the external Planning API (C#).
 */
@Service({ name: config.services.operationPlans.name })
export default class OperationPlansService implements IOperationPlansService {
    
    /**
     * Parameterless constructor.
     * By utilizing an empty constructor, the service defers the resolution of its
     * dependencies. This is a strategic safeguard against circular dependency
     * loops and "undefined" reference errors that can occur during the
     * application's complex bootstrap sequence.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Operation Plans Repository.
     * * Instead of traditional constructor-based injection, this property dynamically
     * retrieves the repository instance from the TypeDI Container only when
     * business logic is executed.
     * * Key Advantages:
     * 1. Startup Resilience: Guarantees the service remains functional even if
     * the repository registration is delayed (e.g., waiting for database
     * schema compilation).
     * 2. Circularity Handling: Safely manages scenarios where the repository or
     * its mappers might indirectly reference this service.
     * 3. Scope Integrity: Ensures that the retrieved repository instance is
     * always the one currently registered in the active container.
     * * @returns {IOperationPlansRepo} The operation plans repository instance.
     * @private
     */
    private get operationPlansRepo(): IOperationPlansRepo {
        return Container.get(config.repos.operationPlans.name);
    }

    /**
     * Resolves the VVNID by looking up the vessel IMO and matching it against active visits.
     */
    private async resolveVvnId(vesselName: string): Promise<string> {
        try {
            // Criar o agente para ignorar erros de SSL em localhost
            const httpsAgent = new https.Agent({ rejectUnauthorized: false });

            // 1. Obter o IMO do navio pelo nome (Port Management API - 7096)
            const vesselUrl = `${config.portManagement.baseUrl}${config.portManagement.endpoints.vessels}/name/${vesselName}`;
            const vesselRes = await axios.get(vesselUrl, { httpsAgent });

            if (!vesselRes.data || !vesselRes.data.id) return "VVN-NOT-FOUND";
            const imo = vesselRes.data.id.number;

            // 2. Obter todas as visitas (Port Management API - 7096)
            const visitsUrl = `${config.portManagement.baseUrl}${config.portManagement.endpoints.vesselVisits}`;
            const visitsRes = await axios.get(visitsUrl, { httpsAgent });

            // 3. Filtrar a visita correspondente ao IMO
            const matchingVisit = visitsRes.data.find((v: any) => v.vesselId.toString() === imo.toString());

            return matchingVisit ? matchingVisit.id : "VVN-NOT-FOUND";
        } catch (error) {
            // Log para debug caso a conexão falhe mesmo com o agente
            console.error(`Error resolving VVN for ${vesselName}:`, error.message);
            return "VVN-RESOLUTION-ERROR";
        }
    }

    /**
     * Fetch data from the C# Planning API and transform it into a DTO for SPA preview.
     */
    public async generateDailyPlans(date: string, algorithm: PlanningAlgorithm, authToken: string): Promise<Result<IOperationPlansDTO>> {
        try {
            const existingPlan = await this.operationPlansRepo.findByDateAndAlgorithm(new Date(date), algorithm);
            if (existingPlan) {
                return Result.fail<IOperationPlansDTO>("An operation plan already exists for this date and algorithm.");
            }
            
            // 1. Determine the endpoint based on the selected algorithm
            const algorithmKey = algorithm as PlanningAlgorithm;
            const route = config.planning.endpoints[algorithmKey];
            const url = `${config.planning.baseUrl}${config.planning.scheduleRoute}${route}`;

            const response = await axios({
                method: 'post',
                url: url,
                data: { date: date },
                // Disable SSL verification for development environments if necessary
                httpsAgent: new https.Agent({ rejectUnauthorized: false }),
                headers: {
                    'Authorization': String(authToken),
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });

            const rawData = response.data;

            // 4. Resolve VVNIDs for each assigned vessel
            const plans = await Promise.all(rawData.assignments.map(async (assignment: any, index: number) => {
                const vvnId = await this.resolveVvnId(assignment.vesselId);
                return {
                    ...assignment,
                    id: "Without ID just for preview",
                    sequentialId: index + 1,
                    vvnId: vvnId,
                    status: "SCHEDULED"
                };
            }));

            // Map raw Planning API response to the Domain Aggregate
            const operationPlans = OperationPlansMap.toDomain({
                id: "Without ID just for preview",
                targetDay: date,
                totalDelayMinutes: rawData.totalDelayMinutes,
                scheduledVessels: rawData.scheduledVessels,
                algorithm: algorithm,
                createdBy: authToken,
                plans: plans,
                warnings: rawData.warnings
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Error processing plan for preview.");
            }

            const resultDTO = OperationPlansMap.toDTO(operationPlans);
            resultDTO.id = "Without ID just for preview";
            resultDTO.plans = resultDTO.plans.map(plan => ({
                ...plan,
                id: "Item without ID for preview"
            }));
            return Result.ok<IOperationPlansDTO>(resultDTO);

        } catch (e) {
            return Result.fail<IOperationPlansDTO>(e.message || e.toString());
        }
    }

    /**
     * Generate and persist the plans into the OEM MongoDB database.
     */
    public async saveOperationPlansFromPlanning(date: string, algorithm: PlanningAlgorithm, userEmail: string): Promise<Result<IOperationPlansDTO>> {
        try {
            // Reuse the generation method to fetch data from C#
            const generationResult = await this.generateDailyPlans(date, algorithm, userEmail);

            if (generationResult.isFailure) {
                return Result.fail<IOperationPlansDTO>(generationResult.errorValue || generationResult.error);
            }

            const plansDTO = generationResult.getValue();

            // Map to Domain Aggregate
            const operationPlans = OperationPlansMap.toDomain({
                ...plansDTO,
                id: undefined,
                author: userEmail
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Domain mapping failed during persistence.");
            }

            // Save to Repository (handles both Master and Detail records)
            const saveResult = await this.operationPlansRepo.save(operationPlans);

            if (saveResult.isFailure) {
                return Result.fail<IOperationPlansDTO>(saveResult.errorValue || saveResult.error);
            }
            
            return Result.ok<IOperationPlansDTO>(OperationPlansMap.toDTO(operationPlans));

        } catch (e) {
            return Result.fail<IOperationPlansDTO>(e.message || e.toString());
        }
    }

    /**
     * Persists a given OperationPlans DTO into the database - BOOTSTRAP VERSION.
     * Forces the creation of a new aggregate even if one exists for the same date/algorithm.
     */
    public async saveOperationPlans(plansDTO: IOperationPlansDTO): Promise<Result<IOperationPlansDTO>> {
        try {
            const operationPlans = OperationPlansMap.toDomain({
                ...plansDTO,
                id: plansDTO.id,
                author: plansDTO.createdBy
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Domain mapping failed during bootstrap.");
            }

            await this.operationPlansRepo.save(operationPlans);
            const resultDTO = OperationPlansMap.toDTO(operationPlans);
            return Result.ok<IOperationPlansDTO>(resultDTO);
        } catch (e) {
            return Result.fail<IOperationPlansDTO>(e.message);
        }
    }

    /**
     * Calculates the total utilization metrics for a specific resource within a given time period.
     * Aggregates data from all persisted Operation Plans to determine workload distribution.
     * * @param resourceId - The unique identifier of the resource (Crane ID, Dock ID, or Staff ID).
     * @param resourceType - The category of the resource to filter by.
     * @param startDate - The start date of the analysis window (YYYY-MM-DD).
     * @param endDate - The end date of the analysis window (YYYY-MM-DD).
     * @returns A Result object containing the utilization DTO or an error message.
     */
    public async getResourceUtilization(
        resourceId: string,
        resourceType: 'crane' | 'dock' | 'staff',
        startDate: string,
        endDate: string
    ): Promise<Result<IResourceUtilizationDTO>> {
        try {
            // 1. Validate that both dates are provided
            if (!startDate || !endDate) {
                return Result.fail<IResourceUtilizationDTO>("Both startDate and endDate must be provided.");
            }

            const start = new Date(startDate);
            const end = new Date(endDate);

            // 2. Validate date format validity
            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return Result.fail<IResourceUtilizationDTO>("Invalid date format. Please use YYYY-MM-DD.");
            }

            // 3. Ensure chronological order of the period
            if (start > end) {
                return Result.fail<IResourceUtilizationDTO>("The start date cannot be later than the end date.");
            }

            // 4. Retrieve all persisted operation plans within the range
            const allPlans = await this.operationPlansRepo.findByDateRange(start, end);

            // Flags to track resource identifier validity and category compatibility
            let idExistsInAnyType = false;
            let idMatchesCorrectType = false;

            // Perform a deep scan across all retrieved aggregates and their child plans.
            // This ensures the Resource ID provided by the user is valid for the selected category.
            allPlans.forEach(aggregate => {
                aggregate.plans.forEach(plan => {
                    if (!plan || !plan.props) return;

                    // Condition A: Verify if the ID exists anywhere in the operational data
                    if (plan.props.craneId === resourceId ||
                        plan.props.dockId === resourceId ||
                        (plan.props.staffIds && plan.props.staffIds.includes(resourceId))) {
                        idExistsInAnyType = true;
                    }

                    // Condition B: Verify if the ID matches the specific Resource Type requested
                    if (resourceType === 'crane' && plan.props.craneId === resourceId) idMatchesCorrectType = true;
                    if (resourceType === 'dock' && plan.props.dockId === resourceId) idMatchesCorrectType = true;
                    if (resourceType === 'staff' && plan.props.staffIds && plan.props.staffIds.includes(resourceId)) idMatchesCorrectType = true;
                });
            });

            // Validation Result: Type Mismatch
            // Prevents returning empty metrics when the user provides a valid ID but selects the wrong category.
            if (idExistsInAnyType && !idMatchesCorrectType) {
                return Result.fail<IResourceUtilizationDTO>(
                    `Incompatibility detected: The resource ID '${resourceId}' is not registered as a '${resourceType}'.`
                );
            }

            // Validation Result: Data Absence
            // Informs the user that no operational records exist for the given ID in this time window.
            if (!idExistsInAnyType) {
                return Result.fail<IResourceUtilizationDTO>(
                    `Resource '${resourceId}' not found in any operation plans for the selected period.`
                );
            }
            
            let totalAllocatedHours = 0;
            let numberOfOperations = 0;
            const associatedPlans = [];
            const globalParentIds = new Set<string>();
            const globalVvnIds = new Set<string>();

            // 5. Aggregate metrics across all retrieved aggregates and their child plans
            allPlans.forEach(aggregate => {
                const parentId = aggregate.operationPlansId.value;
                const parentTargetDay = aggregate.targetDay.toISOString().split('T')[0];
                if (aggregate && aggregate.plans) {
                    aggregate.plans.forEach(plan => {
                        if (!plan || !plan.props) return;

                        let isMatch = false;

                        // Filter based on the requested resource type
                        if (resourceType === 'crane' && plan.props.craneId === resourceId) isMatch = true;
                        if (resourceType === 'dock' && plan.props.dockId === resourceId) isMatch = true;
                        if (resourceType === 'staff' && plan.props.staffIds && plan.props.staffIds.includes(resourceId)) isMatch = true;

                        if (isMatch) {
                            globalParentIds.add(parentId);

                            // Calculate duration (endHour - startHour) and increment count
                            const duration = (plan.props.endHour || 0) - (plan.props.startHour || 0);
                            totalAllocatedHours += duration;
                            numberOfOperations++;
                            if (plan.vvnId) globalVvnIds.add(plan.vvnId);

                            // Collect full operational details 
                            associatedPlans.push({
                                parentPlanId: parentId,
                                algorithm: aggregate.algorithm,
                                targetDay: parentTargetDay,
                                operationId: plan.id.toString(),
                                vvnId: plan.vvnId,
                                vesselId: plan.vesselId,
                                sequentialId: plan.props.sequentialId,
                                startHour: plan.props.startHour,
                                endHour: plan.props.endHour,
                                arrivalHour: plan.props.arrivalHour,
                                desiredDepartureHour: plan.props.desiredDepartureHour,
                                delayMinutes: plan.props.delayMinutes,
                                status: plan.props.status
                            });
                        }
                    });
                }
            });

            return Result.ok<IResourceUtilizationDTO>({
                resourceId,
                resourceType,
                period: { start: startDate, end: endDate },
                totalAllocatedHours,
                numberOfOperations,
                operationPlansIdList: Array.from(globalParentIds),
                associatedPlans,
                vvnIdsAssociated: Array.from(globalVvnIds),
            });

        } catch (e) {
            // Log the internal error for server-side auditing and return a failure result
            return Result.fail<IResourceUtilizationDTO>(e.message || String(e));
        }
    }

    /**
     * Returns a list of operation plans in the given date range.
     */
    public async listOperationPlans(
        startDate: Date,
        endDate: Date
    ): Promise<Result<IOperationPlansDTO[]>> {
        try {
            const plans = await this.operationPlansRepo.findByDateRange(startDate, endDate);

            const dtoList = plans.map(p => OperationPlansMap.toDTO(p));

            return Result.ok(dtoList);
        } catch (e) {
            return Result.fail<IOperationPlansDTO[]>(e.message || String(e));
        }
    }

    /**
     * Returns all operation plans in the database, regardless of date.
     */
    public async listAllOperationPlans(): Promise<Result<IOperationPlansDTO[]>> {
        try {
            // Use the repository's new findAll() method
            const plans = await this.operationPlansRepo.findAll();

            // Map each aggregate to DTO
            const dtoList = plans.map(plan => OperationPlansMap.toDTO(plan));

            return Result.ok<IOperationPlansDTO[]>(dtoList);
        } catch (e) {
            console.error('Error listing all operation plans:', e);
            return Result.fail<IOperationPlansDTO[]>(e.message || String(e));
        }
    }

    public async updateOperationPlan(
        operationalPlanId: string,
        vvnId: string,
        changes: Partial<IOperationPlanDTO>,
        reasonForChange: string,
        author: string
    ): Promise<Result<IOperationPlanDTO>> {
        try {
            if (!operationalPlanId) {
                return Result.fail("Operational Plan ID is required.");
            }
            
            if (!vvnId) {
                return Result.fail("VVN ID is required.");
            }

            if (!reasonForChange || reasonForChange.trim() === "") {
                return Result.fail("A reason for change is required.");
            }

            // 1. Load the aggregate (correct scope)
            const aggregate = await this.operationPlansRepo.findById(operationalPlanId);
            if (!aggregate) {
                return Result.fail(`Operational Plan '${operationalPlanId}' not found.`);
            }
            
            console.log(aggregate);
            
            // 2. Find the specific plan item
            const planItem = aggregate.plans.find(p => p.vvnId === vvnId);
            if (!planItem) {
                return Result.fail(`VVN '${vvnId}' not found in this Operational Plan.`);
            }

            console.log("I GOT INSIDE");
            // 3. Apply reordering if needed
            if (changes.sequentialId !== undefined) {
                aggregate.reorderPlanItem(vvnId, changes.sequentialId);
            }



            // 3a. Convert existing plan to a raw persistence object
            const rawPersistence = OperationPlanMap.toPersistence(planItem);

            // 3b. Merge the incoming changes
            const updatedRaw = { ...rawPersistence, ...changes };

            // 3c. Create a new OperationPlan domain entity
            const updatedPlan = OperationPlanMap.toDomain(updatedRaw);

            // 3d. Replace the old plan in the aggregate
            aggregate.replacePlan(planItem.vvnId, updatedPlan);

            
            aggregate.props.audit.updatedAt = new Date();
            aggregate.props.audit.updatedBy = author;
            aggregate.props.audit.reason = reasonForChange;

            // 6. Recalculate derived data at aggregate level
            //aggregate.recalculate();

            console.log("I GOT INSIDE");

            // 7. Persist
            await this.operationPlansRepo.save(aggregate);

            console.log("I GOT INSIDE");

            return Result.ok(OperationPlanMap.toDTO(planItem));
        } catch (e) {
            return Result.fail(e.message ?? String(e));
        }
    }



}