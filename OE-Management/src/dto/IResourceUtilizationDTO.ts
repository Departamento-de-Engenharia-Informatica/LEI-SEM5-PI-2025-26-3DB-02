/**
 * Data Transfer Object (DTO) for Resource Utilization.
 * This structure aggregates workload metrics and provides a detailed list
 * of specific operations associated with a resource over a given period.
 */
export interface IResourceUtilizationDTO {
    /** * Unique identifier for the resource (e.g., 'RES-FDR-STS-01').
     */
    resourceId: string;

    /** * The category of the resource being analyzed.
     */
    resourceType: 'crane' | 'dock' | 'staff';

    /** * The time window defining the analysis period.
     */
    period: {
        /** Start date in YYYY-MM-DD format. */
        start: string;
        /** End date in YYYY-MM-DD format. */
        end: string;
    };

    /** * Total sum of hours (endHour - startHour) allocated to the resource across all matched plans.
     */
    totalAllocatedHours: number;

    /** * Total number of distinct vessel operations associated with this resource.
     */
    numberOfOperations: number;

    /** * Consolidated list of unique Daily Operation Plan IDs (OPL-XXXXXXXX) found within the period.
     */
    operationPlansIdList: string[];
    
    /** * Detailed list of individual operations contributing to the total metrics.
     */
    associatedPlans: {
        /** Domain ID of the parent aggregate (e.g., OPL-XXXX). */
        parentPlanId: string;
        
        /** Target day of the parent aggregate in order to provide better information in frontend. */
        targetDay: string;
        
        /** The planning algorithm used for the specific parent plan (e.g., 'daily', 'heuristics'). */
        algorithm: string;

        /** Unique identifier for the specific vessel operation (e.g., PN-XXXX). */
        operationId: string;

        /** Unique identifier for the respective vessel visit notification associated with the vessel id given. */
        vvnId: string;
        
        /** Name or identifier of the vessel being serviced. */
        vesselId: string;

        /** The execution order of the operation within its parent plan. */
        sequentialId: number;

        /** Hour when the resource starts working on the vessel. */
        startHour: number;

        /** Hour when the resource finishes work. */
        endHour: number;

        /** Scheduled hour of the vessel's arrival at the port. */
        arrivalHour: number;

        /** Target hour the vessel intends to depart. */
        desiredDepartureHour: number;

        /** Total calculated delay in minutes for this specific operation. */
        delayMinutes: number;

        /** Current state of the operation (e.g., 'SCHEDULED', 'COMPLETED'). */
        status: string;
    }[];
}