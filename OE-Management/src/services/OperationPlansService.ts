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

            // Map raw Planning API response to the Domain Aggregate
            const operationPlans = OperationPlansMap.toDomain({
                id: "Without ID just for preview",
                targetDay: date,
                totalDelayMinutes: rawData.totalDelayMinutes,
                scheduledVessels: rawData.scheduledVessels,
                algorithm: algorithm,
                createdBy: authToken,
                plans: rawData.assignments.map((assignment: any, index: number) => ({
                    ...assignment,
                    id: index + 1,
                    status: "SCHEDULED"
                })),
                warnings: rawData.warnings
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Error processing plan for preview.");
            }

            const resultDTO = OperationPlansMap.toDTO(operationPlans);
            resultDTO.id = "Without ID just for preview";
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
            // 1. Reuse the generation method to fetch data from C#
            const generationResult = await this.generateDailyPlans(date, algorithm, userEmail);

            if (generationResult.isFailure) {
                return Result.fail<IOperationPlansDTO>(generationResult.errorValue);
            }

            const plansDTO = generationResult.getValue();

            // 2. Check for existing plans for the same day and algorithm (Upsert strategy)
            const targetDay = new Date(date);
            const existingPlan = await this.operationPlansRepo.findByDateAndAlgorithm(targetDay, algorithm);

            // 3. Map to Domain Aggregate
            const operationPlans = OperationPlansMap.toDomain({
                ...plansDTO,
                id: existingPlan ? existingPlan.id.toString() : undefined,
                author: userEmail
            });

            if (!operationPlans) {
                return Result.fail<IOperationPlansDTO>("Domain mapping failed during persistence.");
            }

            // 4. Save to Repository (handles both Master and Detail records)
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
}