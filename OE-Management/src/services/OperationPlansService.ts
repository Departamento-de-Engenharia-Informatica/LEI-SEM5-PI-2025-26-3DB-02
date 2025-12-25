import { Service, Inject } from 'typedi';
import config from '../config';
import { PlanningAlgorithm } from '../domain/operationPlan/PlanningAlgorithm';
import IOperationPlansService from './IServices/IOperationPlansService';
import { IOperationPlansRepo } from '../repos/IRepos/IOperationPlansRepo';
import { IOperationPlansDTO } from '../dto/IOperationPlansDTO';
import { OperationPlans } from '../domain/operationPlan/OperationPlans';
import { OperationPlansMap } from '../mappers/OperationPlansMap';
import { Result } from '../core/logic/Result';
import axios from 'axios';
import https from 'https';

/**
 * Service responsible for orchestrating Operation Plans logic.
 * Connects the OEM module with the external Planning API (C#).
 */
@Service({ name: config.services.operationPlans.name })
export default class OperationPlansService implements IOperationPlansService {
    constructor(
        @Inject(config.repos.operationPlans.name) private operationPlansRepo: IOperationPlansRepo
    ) {}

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
            // 1. Determine the endpoint based on the selected algorithm
            const route = config.planning.endpoints[algorithm] || config.planning.endpoints.optimal;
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
            // Extract detailed error messages from the Planning API (ValidationProblemDetails)
            if (e.response && e.response.data) {
                const detail = e.response.data.detail || e.response.data.title || JSON.stringify(e.response.data);
                return Result.fail<IOperationPlansDTO>(`Planning API Error: ${detail}`);
            }

            return Result.fail<IOperationPlansDTO>(`Network Error: ${e.message}`);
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
                return Result.fail<IOperationPlansDTO>(generationResult.errorValue);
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
            await this.operationPlansRepo.save(operationPlans);

            return Result.ok<IOperationPlansDTO>(OperationPlansMap.toDTO(operationPlans));

        } catch (e) {
            throw e;
        }
    }

    /**
     * Persists a given OperationPlans DTO into the database - JUST FOR BOOTSTRAP.
     * Useful for manual saves, confirmations, or bootstrapping data.
     */
    public async saveOperationPlans(plansDTO: IOperationPlansDTO): Promise<Result<IOperationPlansDTO>> {
        try {
            // 1. Check if a plan for this date and algorithm already exists
            const targetDay = new Date(plansDTO.targetDay);
            const existingPlan = await this.operationPlansRepo.findByDateAndAlgorithm(targetDay, plansDTO.algorithm);

            // 2. Map DTO to Domain Aggregate
            // We use the existing ID if found to trigger an update instead of a duplicate error
            const operationPlans = OperationPlansMap.toDomain({
                ...plansDTO,
                id: existingPlan ? existingPlan.id.toString() : plansDTO.id,
                author: plansDTO.createdBy
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Domain mapping failed.");
            }

            // 3. Persist via Repository
            await this.operationPlansRepo.save(operationPlans);

            // 4. Return the saved DTO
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

            let totalAllocatedHours = 0;
            let numberOfOperations = 0;
            const associatedPlans = [];
            const globalParentIds = new Set<string>();
            const globalVvnIds = new Set<string>();
            
            // 5. Aggregate metrics across all retrieved aggregates and their child plans
            allPlans.forEach(aggregate => {
                const parentId = aggregate.operationPlansId.value;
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
}