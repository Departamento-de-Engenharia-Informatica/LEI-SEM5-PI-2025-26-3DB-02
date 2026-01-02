import { Service, Container } from 'typedi';
import config from '../config';
import { PlanningAlgorithm } from '../domain/operationPlan/PlanningAlgorithm';
import {IOperationPlansService } from './IServices/IOperationPlansService';
import { IOperationPlansRepo } from '../repos/IRepos/IOperationPlansRepo';
import { IOperationPlansDTO } from '../dto/IOperationPlansDTO';
import { IOperationPlanDTO } from '../dto/IOperationPlanDTO';
import { IResourceUtilizationDTO } from '../dto/IResourceUtilizationDTO';
import { OperationPlansMap } from '../mappers/OperationPlansMap';
import { OperationPlanMap } from '../mappers/OperationPlanMap';
import { Result } from '../core/logic/Result';
import { IMissingPlanVVNDTO } from '../dto/IMissingPlanVVNDTO';
import { IRegeneratePlansRequestDTO, IRegeneratePlansResponseDTO } from '../dto/IRegeneratePlansDTO';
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
     * Instead of traditional constructor-based injection, this property dynamically
     * retrieves the repository instance from the TypeDI Container only when
     * business logic is executed.
     */
    private get operationPlansRepo(): IOperationPlansRepo {
        return Container.get(config.repos.operationPlans.name);
    }

    /**
     * Resolves the VVNID by looking up the vessel IMO and matching it against active visits.
     * @param vesselName The vessel name coming from the Planning module assignment.
     * @returns The matching VVN id if found, otherwise a sentinel string.
     */
    private async resolveVvnId(vesselName: string): Promise<string> {
        try {
            const httpsAgent = new https.Agent({ rejectUnauthorized: false });

            const vesselUrl = `${config.portManagement.baseUrl}${config.portManagement.endpoints.vessels}/name/${vesselName}`;
            const vesselRes = await axios.get(vesselUrl, { httpsAgent });

            if (!vesselRes.data || !vesselRes.data.id) return "VVN-NOT-FOUND";
            const imo = vesselRes.data.id.number;

            const visitsUrl = `${config.portManagement.baseUrl}${config.portManagement.endpoints.vesselVisits}`;
            const visitsRes = await axios.get(visitsUrl, { httpsAgent });

            const matchingVisit = visitsRes.data.find((v: any) => v.vesselId.toString() === imo.toString());

            return matchingVisit ? matchingVisit.id : "VVN-NOT-FOUND";
        } catch (error: any) {
            console.error(`Error resolving VVN for ${vesselName}:`, error?.message ?? error);
            return "VVN-RESOLUTION-ERROR";
        }
    }
    
    /**
     * Extracts the effective algorithm used by the Planning module from its warnings.
     * Planning applies an automatic selection policy in the /daily endpoint.
     * We persist the effective algorithm for audit and traceability.
     */
    private extractEffectiveAlgorithmFromWarnings(warnings: any): PlanningAlgorithm {
        const lines: string[] = Array.isArray(warnings) ? warnings.map(String) : [];
        const joined = lines.join(" ").toUpperCase();

        if (joined.includes("SELECTED ALGORITHM: MULTIPLE_RESOURCES")) return "multiple_resources" as any;
        if (joined.includes("SELECTED ALGORITHM: BRUTE_FORCE")) return "daily" as any;

        if (joined.includes("GENETIC")) return "genetic" as any;
        if (joined.includes("HEURISTICS") || joined.includes("ATC")) return "heuristics" as any;

        return "daily" as any;
    }

    /**
     * Normalizes a YYYY-MM-DD to a local Date at midnight, to avoid timezone drift.
     */
    private toLocalMidnight(date: string): Date {
        return new Date(`${date}T00:00:00`);
    }

    /**
     * Planning endpoint routing helper.
     * If the client selects "auto", we call the Planning /daily endpoint, because that endpoint
     * is the one that applies the automatic selection policy.
     */
    private normalizeAlgorithmForPlanningEndpoint(algorithm: PlanningAlgorithm): PlanningAlgorithm {
        const a = String(algorithm || "").toLowerCase();
        if (a === "auto") return "daily" as any;
        return algorithm;
    }

    /**
     * Resolves which Planning API endpoint should be called for a given algorithm.
     * "auto" must call /daily because Planning will choose internally.
     */
    private getPlanningEndpointAlgorithm(algorithm: PlanningAlgorithm): PlanningAlgorithm {
        return algorithm === ("auto" as any) ? ("daily" as any) : algorithm;
    }

    /**
     * Fetch data from the C# Planning API and transform it into a DTO for SPA preview.
     * This method does not persist anything to the database.
     * @param date Target day (YYYY-MM-DD).
     * @param algorithm Selected scheduling algorithm, can be "auto".
     * @param authToken Current user identifier passed to Planning (usually email).
     * @returns A Result containing the preview DTO or an error message.
     */
    public async generateDailyPlans(
        date: string,
        algorithm: PlanningAlgorithm,
        authToken: string
    ): Promise<Result<IOperationPlansDTO>> {
        try {
            const algorithmForEndpoint = this.normalizeAlgorithmForPlanningEndpoint(algorithm);

            /**
             * If algorithm is "auto", the effective algorithm is only known after the Planning response.
             * For preview generation we allow the call to happen first, then we compute the effective algorithm,
             * and only then we check for conflicts using the effective algorithm.
             */
            if (String(algorithm || "").toLowerCase() !== "auto") {
                const existingPlan = await this.operationPlansRepo.findByDateAndAlgorithm(new Date(date), algorithm);
                if (existingPlan) {
                    return Result.fail<IOperationPlansDTO>("An operation plan already exists for this date and algorithm.");
                }
            }

            // 1. Determine the endpoint based on the selected algorithm
            const algorithmKey = algorithmForEndpoint as PlanningAlgorithm;
            const route = config.planning.endpoints[algorithmKey];
            const url = `${config.planning.baseUrl}${config.planning.scheduleRoute}${route}`;

            // 2. Request a plan from the Planning module
            const response = await axios({
                method: 'post',
                url,
                data: { date },
                httpsAgent: new https.Agent({ rejectUnauthorized: false }),
                headers: {
                    Authorization: String(authToken),
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                }
            });

            const rawData = response.data;

            // 2.1 Compute effective algorithm for audit if "auto" was selected
            const requestedIsAuto = String(algorithm || "").toLowerCase() === "auto";
            const effectiveAlgorithm: PlanningAlgorithm = requestedIsAuto
                ? this.extractEffectiveAlgorithmFromWarnings(rawData?.warnings)
                : algorithm;

            // 2.2 Conflict check for "auto", now that we know the effective algorithm
            if (requestedIsAuto) {
                const existingPlan = await this.operationPlansRepo.findByDateAndAlgorithm(new Date(date), effectiveAlgorithm);
                if (existingPlan) {
                    return Result.fail<IOperationPlansDTO>("An operation plan already exists for this date and algorithm.");
                }
            }

            // 3. Resolve VVN IDs for each assigned vessel
            const plans = await Promise.all(rawData.assignments.map(async (assignment: any, index: number) => {
                const vvnId = await this.resolveVvnId(assignment.vesselId);
                return {
                    ...assignment,
                    id: "Without ID just for preview",
                    sequentialId: index + 1,
                    vvnId,
                    status: "SCHEDULED"
                };
            }));

            // 4. Map raw Planning API response to the Domain Aggregate
            const operationPlans = OperationPlansMap.toDomain({
                id: "Without ID just for preview",
                targetDay: date,
                totalDelayMinutes: rawData.totalDelayMinutes,
                scheduledVessels: rawData.scheduledVessels,
                algorithm: effectiveAlgorithm,
                createdBy: authToken,
                plans,
                warnings: rawData.warnings
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Error processing plan for preview.");
            }

            // 5. Convert domain to DTO and override ids for preview-only payload
            const resultDTO = OperationPlansMap.toDTO(operationPlans);
            resultDTO.id = "Without ID just for preview";
            resultDTO.plans = resultDTO.plans.map(plan => ({
                ...plan,
                id: "Item without ID for preview"
            }));

            return Result.ok<IOperationPlansDTO>(resultDTO);

        } catch (e: any) {
            return Result.fail<IOperationPlansDTO>(e?.message || e?.toString());
        }
    }

    /**
     * Generate and persist the plans into the OEM MongoDB database.
     * This method fetches data from Planning and then stores the aggregate locally.
     * @param date Target day (YYYY-MM-DD).
     * @param algorithm Selected scheduling algorithm, can be "auto".
     * @param userEmail Current user identifier (used for audit trail).
     * @returns A Result containing the persisted DTO or an error message.
     */
    public async saveOperationPlansFromPlanning(
        date: string,
        algorithm: PlanningAlgorithm,
        userEmail: string
    ): Promise<Result<IOperationPlansDTO>> {
        try {
            // 1. Reuse the generation method to fetch data from Planning
            const generationResult = await this.generateDailyPlans(date, algorithm, userEmail);

            if (generationResult.isFailure) {
                return Result.fail<IOperationPlansDTO>(generationResult.errorValue || generationResult.error);
            }

            const plansDTO = generationResult.getValue();

            // 2. Map DTO to Domain Aggregate (persistence-ready)
            const operationPlans = OperationPlansMap.toDomain({
                ...plansDTO,
                id: undefined,
                author: userEmail
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Domain mapping failed during persistence.");
            }

            // 3. Save to Repository (handles both master and detail records)
            await this.operationPlansRepo.save(operationPlans);

            return Result.ok<IOperationPlansDTO>(OperationPlansMap.toDTO(operationPlans));
        } catch (e: any) {
            return Result.fail<IOperationPlansDTO>(e?.message || e?.toString());
        }
    }

    /**
     * Persists a given OperationPlans DTO into the database, bootstrap version.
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
        } catch (e: any) {
            return Result.fail<IOperationPlansDTO>(e?.message || String(e));
        }
    }
    public async getPlansByVvn(vvnId: string, authToken: string): Promise<Result<IOperationPlansDTO[]>> {
        try {
            // 1. Use the repository method to find all items for this VVN
            const planItems = await this.operationPlansRepo.

            if (!planItems || planItems.length === 0); {
                return Result.fail<IOperationPlansDTO[]>(`No plans found for VVN: ${vvnId}`);
            }

            // 2. Group plan items by parent OperationPlans aggregate (if needed)
            //    or just wrap each individual item in a "mini-plan" DTO
            const plansDTOs: IOperationPlansDTO[] = planItems.map(item => {
                const dto = OperationPlansMap.toDTO({
                    id: item.parentOperationPlanId || "Without ID",
                    targetDay: item.targetDay,
                    totalDelayMinutes: item.totalDelayMinutes || 0,
                    scheduledVessels: 1, // this could be just 1 for this item
                    algorithm: item.algorithm || "unknown",
                    createdBy: authToken,
                    plans: [item], // only include the single plan item
                    warnings: []
                });
                // Optional: override IDs for preview
                dto.id = "Without ID just for preview";
                dto.plans = dto.plans.map(p => ({
                    ...p,
                    id: "Item without ID for preview"
                }));
                return dto;
            });

            return Result.ok<IOperationPlansDTO[]>(plansDTOs);

        } catch (e) {
            return Result.fail<IOperationPlansDTO[]>(e.message || e.toString());
        }
    }
    
    public async updatePlans (vvnId: string, authToken: string)


    /**
     * Calculates the total utilization metrics for a specific resource within a given time period.
     * Aggregates data from all persisted Operation Plans to determine workload distribution.
     */
    public async getResourceUtilization(
        resourceId: string,
        resourceType: 'crane' | 'dock' | 'staff',
        startDate: string,
        endDate: string
    ): Promise<Result<IResourceUtilizationDTO>> {
        try {
            if (!startDate || !endDate) {
                return Result.fail<IResourceUtilizationDTO>("Both startDate and endDate must be provided.");
            }

            const start = new Date(startDate);
            const end = new Date(endDate);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return Result.fail<IResourceUtilizationDTO>("Invalid date format. Please use YYYY-MM-DD.");
            }

            if (start > end) {
                return Result.fail<IResourceUtilizationDTO>("The start date cannot be later than the end date.");
            }

            const allPlans = await this.operationPlansRepo.findByDateRange(start, end);

            let idExistsInAnyType = false;
            let idMatchesCorrectType = false;

            allPlans.forEach(aggregate => {
                aggregate.plans.forEach(plan => {
                    if (!plan || !plan.props) return;

                    if (
                        plan.props.craneId === resourceId ||
                        plan.props.dockId === resourceId ||
                        (plan.props.staffIds && plan.props.staffIds.includes(resourceId))
                    ) {
                        idExistsInAnyType = true;
                    }

                    if (resourceType === 'crane' && plan.props.craneId === resourceId) idMatchesCorrectType = true;
                    if (resourceType === 'dock' && plan.props.dockId === resourceId) idMatchesCorrectType = true;
                    if (resourceType === 'staff' && plan.props.staffIds && plan.props.staffIds.includes(resourceId)) idMatchesCorrectType = true;
                });
            });

            if (idExistsInAnyType && !idMatchesCorrectType) {
                return Result.fail<IResourceUtilizationDTO>(
                    `Incompatibility detected: The resource ID '${resourceId}' is not registered as a '${resourceType}'.`
                );
            }

            if (!idExistsInAnyType) {
                return Result.fail<IResourceUtilizationDTO>(
                    `Resource '${resourceId}' not found in any operation plans for the selected period.`
                );
            }

            let totalAllocatedHours = 0;
            let numberOfOperations = 0;
            const associatedPlans: any[] = [];
            const globalParentIds = new Set<string>();
            const globalVvnIds = new Set<string>();

            allPlans.forEach(aggregate => {
                const parentId = aggregate.operationPlansId.value;
                const parentTargetDay = aggregate.targetDay.toISOString().split('T')[0];

                aggregate.plans?.forEach(plan => {
                    if (!plan || !plan.props) return;

                    let isMatch = false;

                    if (resourceType === 'crane' && plan.props.craneId === resourceId) isMatch = true;
                    if (resourceType === 'dock' && plan.props.dockId === resourceId) isMatch = true;
                    if (resourceType === 'staff' && plan.props.staffIds && plan.props.staffIds.includes(resourceId)) isMatch = true;

                    if (!isMatch) return;

                    globalParentIds.add(parentId);

                    const duration = (plan.props.endHour || 0) - (plan.props.startHour || 0);
                    totalAllocatedHours += duration;
                    numberOfOperations++;

                    if (plan.vvnId) globalVvnIds.add(plan.vvnId);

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
                });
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

        } catch (e: any) {
            return Result.fail<IResourceUtilizationDTO>(e?.message || String(e));
        }
    }

    /**
     * Returns a list of operation plans in the given date range.
     */
    public async listOperationPlans(startDate: Date, endDate: Date): Promise<Result<IOperationPlansDTO[]>> {
        try {
            const plans = await this.operationPlansRepo.findByDateRange(startDate, endDate);
            const dtoList = plans.map(p => OperationPlansMap.toDTO(p));
            return Result.ok(dtoList);
        } catch (e: any) {
            return Result.fail<IOperationPlansDTO[]>(e?.message || String(e));
        }
    }

    /**
     * Returns all operation plans in the database, regardless of date.
     */
    public async listAllOperationPlans(): Promise<Result<IOperationPlansDTO[]>> {
        try {
            const plans = await this.operationPlansRepo.findAll();
            const dtoList = plans.map(plan => OperationPlansMap.toDTO(plan));
            return Result.ok<IOperationPlansDTO[]>(dtoList);
        } catch (e: any) {
            console.error('Error listing all operation plans:', e);
            return Result.fail<IOperationPlansDTO[]>(e?.message || String(e));
        }
    }

    /**
     * Updates an existing operation plan item inside a given OperationPlans aggregate.
     * Requires a reason for change for audit purposes.
     */
    public async updateOperationPlan(
        operationalPlanId: string,
        vvnId: string,
        changes: Partial<IOperationPlanDTO>,
        reasonForChange: string,
        author: string
    ): Promise<Result<IOperationPlanDTO>> {
        try {
            if (!operationalPlanId) return Result.fail("Operational Plan ID is required.");
            if (!vvnId) return Result.fail("VVN ID is required.");
            if (!reasonForChange || reasonForChange.trim() === "") return Result.fail("A reason for change is required.");

            const aggregate = await this.operationPlansRepo.findById(operationalPlanId);
            if (!aggregate) {
                return Result.fail(`Operational Plan '${operationalPlanId}' not found.`);
            }

            const planItem = aggregate.plans.find(p => p.vvnId === vvnId);
            if (!planItem) {
                return Result.fail(`VVN '${vvnId}' not found in this Operational Plan.`);
            }

            if (changes.sequentialId !== undefined) {
                aggregate.reorderPlanItem(vvnId, changes.sequentialId);
            }

            const rawPersistence = OperationPlanMap.toPersistence(planItem);
            const updatedRaw = { ...rawPersistence, ...changes };

            const updatedPlan = OperationPlanMap.toDomain(updatedRaw);
            if (!updatedPlan) {
                return Result.fail("Invalid update payload for operation plan item.");
            }

            aggregate.replacePlan(planItem.vvnId, updatedPlan);

            aggregate.props.audit.updatedAt = new Date();
            aggregate.props.audit.updatedBy = author;
            aggregate.props.audit.reason = reasonForChange;

            await this.operationPlansRepo.save(aggregate);

            return Result.ok(OperationPlanMap.toDTO(updatedPlan));
        } catch (e: any) {
            return Result.fail(e?.message ?? String(e));
        }
    }

    /**
     * Lists VVNs of a given day that do not have an Operation Plan in OEM.
     */
    public async getMissingPlanVVNs(date: string, userEmail: string): Promise<Result<IMissingPlanVVNDTO[]>> {
        try {
            if (!date) return Result.fail<IMissingPlanVVNDTO[]>("date is required (YYYY-MM-DD).");

            const start = new Date(`${date}T00:00:00`);
            const end = new Date(`${date}T23:59:59.999`);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return Result.fail<IMissingPlanVVNDTO[]>("Invalid date format. Please use YYYY-MM-DD.");
            }

            const httpsAgent = new https.Agent({ rejectUnauthorized: false });

            const visitsUrl = `${config.portManagement.baseUrl}${config.portManagement.endpoints.vesselVisits}`;
            const visitsRes = await axios.get(visitsUrl, {
                httpsAgent,
                headers: { Authorization: String(userEmail) }
            });

            const visits: any[] = Array.isArray(visitsRes.data) ? visitsRes.data : [];

            const visitsForDay = visits.filter(v => {
                const eta = v?.eta ? new Date(v.eta) : null;
                if (!eta || isNaN(eta.getTime())) return false;
                return eta >= start && eta <= end;
            });

            const persistedPlans = await this.operationPlansRepo.findByDateRange(start, end);

            const plannedVvnIds = new Set<string>();
            persistedPlans.forEach(agg => {
                (agg.plans || []).forEach(p => {
                    if (p?.vvnId) plannedVvnIds.add(String(p.vvnId));
                });
            });

            const missing: IMissingPlanVVNDTO[] = visitsForDay
                .filter(v => {
                    const vvnId = String(v?.id ?? '');
                    return vvnId && !plannedVvnIds.has(vvnId);
                })
                .map(v => ({
                    vvnId: String(v.id),
                    vesselId: v.vesselId,
                    eta: v.eta,
                    etd: v.etd,
                    status: v.status
                }));

            return Result.ok<IMissingPlanVVNDTO[]>(missing);
        } catch (e: any) {
            return Result.fail<IMissingPlanVVNDTO[]>(e?.message || String(e));
        }
    }

    /**
     * Regenerates all Operation Plans for a given day.
     * Supports explicit algorithms plus the "auto" option.
     * Overwrites any existing plans for that day.
     */
    public async regeneratePlans(
        req: IRegeneratePlansRequestDTO,
        userEmail: string
    ): Promise<Result<IRegeneratePlansResponseDTO>> {
        try {
            const { date } = req || ({} as any);

            // NOTE: IRegeneratePlansRequestDTO may not declare "algorithm", but the endpoint accepts it.
            const requestedAlgorithm = (((req as any)?.algorithm ?? ("auto" as any)) as PlanningAlgorithm);

            if (!date) {
                return Result.fail<IRegeneratePlansResponseDTO>("date is required.");
            }

            // 1. Delete all existing plans for that day, regardless of algorithm
            const start = new Date(`${date}T00:00:00`);
            const end = new Date(`${date}T23:59:59.999`);

            const repoAny = this.operationPlansRepo as any;

            // Prefer the range deletion because it guarantees cleaning both parents and child items
            if (typeof repoAny.deleteByDateRange === "function") {
                await repoAny.deleteByDateRange(start, end);
            } else if (typeof repoAny.deleteByDate === "function") {
                await repoAny.deleteByDate(this.toLocalMidnight(date));
            } else {
                // If neither delete exists, regeneration cannot guarantee overwrite semantics
                return Result.fail<IRegeneratePlansResponseDTO>(
                    "Repository does not support deletion by date, cannot regenerate plans safely."
                );
            }

            // 2. Generate preview using safe method that supports "auto"
            const generationResult = await this.generateDailyPlansAllowAuto(date, requestedAlgorithm, userEmail);
            if (generationResult.isFailure) {
                return Result.fail<IRegeneratePlansResponseDTO>(generationResult.errorValue || generationResult.error);
            }

            const plansDTO = generationResult.getValue();

            // 3. Map to domain and persist
            const operationPlans = OperationPlansMap.toDomain({
                ...plansDTO,
                id: undefined,
                author: userEmail
            });

            if (!operationPlans) {
                return Result.fail<IRegeneratePlansResponseDTO>("Domain mapping failed during persistence.");
            }

            await this.operationPlansRepo.save(operationPlans);

            return Result.ok<IRegeneratePlansResponseDTO>({
                message: "Regenerated operation plans successfully.",
                operationPlans: OperationPlansMap.toDTO(operationPlans)
            });
        } catch (e: any) {
            return Result.fail<IRegeneratePlansResponseDTO>(e?.message || String(e));
        }
    }


    /**
     * Generates a plan preview from Planning, supporting "auto".
     * If algorithm is "auto", it calls Planning /daily and persists the effective algorithm
     * extracted from warnings.
     * If algorithm is not "auto", it behaves exactly like the existing flow.
     */
    private async generateDailyPlansAllowAuto(
        date: string,
        algorithm: PlanningAlgorithm,
        authToken: string
    ): Promise<Result<IOperationPlansDTO>> {
        // If not auto, delegate to the current implementation to avoid regressions
        if (String(algorithm || "").toLowerCase() !== "auto") {
            return this.generateDailyPlans(date, algorithm, authToken);
        }

        try {
            // 1. For "auto" we always call Planning /daily
            const route = config.planning.endpoints["daily" as any];
            const url = `${config.planning.baseUrl}${config.planning.scheduleRoute}${route}`;

            const response = await axios({
                method: "post",
                url,
                data: { date },
                httpsAgent: new https.Agent({ rejectUnauthorized: false }),
                headers: {
                    Authorization: String(authToken),
                    "Content-Type": "application/json",
                    Accept: "application/json"
                }
            });

            const rawData = response.data;

            // 2. Resolve VVN IDs for each assigned vessel
            const plans = await Promise.all(
                rawData.assignments.map(async (assignment: any, index: number) => {
                    const vvnId = await this.resolveVvnId(assignment.vesselId);
                    return {
                        ...assignment,
                        id: "Without ID just for preview",
                        sequentialId: index + 1,
                        vvnId,
                        status: "SCHEDULED"
                    };
                })
            );

            // 3. Persist the effective algorithm chosen by Planning
            const effectiveAlgorithm = this.extractEffectiveAlgorithmFromWarnings(rawData.warnings);

            // 4. Build domain aggregate for preview
            const operationPlans = OperationPlansMap.toDomain({
                id: "Without ID just for preview",
                targetDay: date,
                totalDelayMinutes: rawData.totalDelayMinutes,
                scheduledVessels: rawData.scheduledVessels,
                algorithm: effectiveAlgorithm,
                createdBy: authToken,
                plans,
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
        } catch (e: any) {
            return Result.fail<IOperationPlansDTO>(e?.message || e?.toString());
        }
    }
}
