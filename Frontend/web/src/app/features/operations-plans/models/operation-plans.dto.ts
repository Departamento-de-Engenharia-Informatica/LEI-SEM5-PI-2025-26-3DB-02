/**
 * Operation Plans DTOs
 *
 * This file centralizes all DTOs used by the Operation Plans feature:
 * - Preview and Save (generation and persistence of daily operation plans)
 * - Utilization (resource workload aggregation over a period)
 *
 * The DTO shapes mirror the OEM module interfaces to keep backend and frontend aligned.
 */


/* -------------------------------------------------------------------------- */
/* Preview + Save DTOs                                                        */
/* -------------------------------------------------------------------------- */

export type PlanningAlgorithm = 'daily' | 'heuristics' | 'multiple_resources' |'genetic';

/**
 * Request body for:
 * - POST /api/oem/operation-plans/preview
 * - POST /api/oem/operation-plans/save
 *
 * Mirrors OEM: IGeneratePlanRequestDTO
 */
export interface GeneratePlanRequest {
  /** Target date for the plan in "YYYY-MM-DD" format */
  date: string;

  /** The specific algorithm logic to be used for scheduling */
  algorithm: PlanningAlgorithm;
}

/**
 * A single planned vessel operation inside a daily plan.
 * Mirrors OEM: IOperationPlanDTO
 */
export interface OperationPlan {
  /** The unique domain identifier (e.g., PN-XXXX) */
  id: string;

  /** The execution order index for the day (e.g., 1, 2, 3) */
  sequentialId: number;

  /** Unique identifier for the Vessel Visit Notification (VVN) */
  vvnId: string;

  /** Name or identifier of the vessel being serviced */
  vesselId: string;

  /** Identifier of the assigned dock */
  dockId: string;

  /** Identifier of the assigned crane resource */
  craneId: string;

  /** Identifier of the assigned storage area */
  storageId: string;

  /** List of staff identifiers assigned to this operation */
  staffIds: string[];

  /** Scheduled start time (hour offset from 00:00) */
  startHour: number;

  /** Scheduled completion time (hour offset) */
  endHour: number;

  /** Scheduled hour of the vessel's arrival at the port */
  arrivalHour: number;

  /** Target hour the vessel intends to depart */
  desiredDepartureHour: number;

  /** Total calculated delay in minutes for this specific operation */
  delayMinutes: number;

  /** Current execution status (e.g., 'SCHEDULED', 'STARTED') */
  status: string;
}

/**
 * Operation Plans aggregate returned by preview and save.
 * Mirrors OEM: IOperationPlansDTO
 */
export interface OperationPlans {
  /** The unique domain identifier (e.g., OPL-XXXXXXXX) */
  id: string;

  /** The target date for the operations in ISO string format (YYYY-MM-DD) */
  targetDay: string;

  /** Total accumulated delay minutes across all vessels in the plan */
  totalDelayMinutes: number;

  /** Total number of vessels successfully scheduled in this plan */
  scheduledVessels: number;

  /** The planning logic used (e.g., 'optimal', 'heuristic', 'generic') */
  algorithm: PlanningAlgorithm;

  /** Audit metadata, identifies who initiated the plan generation */
  createdBy: string;

  /** Timestamp of when the plan was persisted */
  createdAt: string;

  /** List of vessel assignments */
  plans: OperationPlan[];

  /** Consolidated list of unique VVNs involved in this plan */
  vvnIds: string[];

  /** Optional warnings or constraints flagged by the planning engine */
  warnings?: string[];
}

/* -------------------------------------------------------------------------- */
/* Utilization DTOs                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Query parameters used by:
 * - GET /api/oem/operation-plans/utilization
 */
export interface ResourceUtilizationQuery {
  resourceId: string;
  type: 'crane' | 'dock' | 'staff';
  startDate: string;
  endDate: string;
}

/**
 * One operation entry contributing to the utilization metrics.
 * Mirrors OEM associatedPlans element, plus frontend fields you already use.
 */
export interface AssociatedPlan {
  parentPlanId: string;
  targetDay: string;
  algorithm: string;
  operationId: string;
  vvnId: string;
  vesselId: string;
  sequentialId: number;
  startHour: number;
  endHour: number;
  arrivalHour: number;
  desiredDepartureHour: number;
  delayMinutes: number;
  status: string;
}

/**
 * Resource utilization aggregation result.
 * Mirrors OEM: IResourceUtilizationDTO, with the extra vvnIdsAssociated field you already have.
 */
export interface ResourceUtilizationResult {
  resourceId: string;
  resourceType: string;
  period: { start: string; end: string };
  totalAllocatedHours: number;
  numberOfOperations: number;
  operationPlansIdList: string[];
  associatedPlans: AssociatedPlan[];
  vvnIdsAssociated: string[];
}



/**
 * Represents a Vessel Visit Notification (VVN) that does not yet have an associated Operation Plan.
 * Mirrors the backend response for the "missing plans" endpoint.
 */
export interface VvnWithoutOperationPlan {
  /** VVN unique identifier */
  vvnId: string;

  /** Vessel identifier */
  vesselId: string;

  /** Optional ETA or reference arrival time */
  eta?: string | null;

  /** Optional ETD for context */
  etd?: string | null;

  /** Optional status for context */
  status?: string | null;
}


/**
 * Request body used to regenerate all plans for a given day.
 * The backend must warn and overwrite existing plans for that day once confirmed.
 */
export interface RegeneratePlansRequest {
  /** Target date in YYYY-MM-DD format */
  date: string;

  /** Selected planning algorithm */
  algorithm: PlanningAlgorithm;
}

/**
 * Response metadata returned after regeneration.
 * The backend must record creation date, author and algorithm used.
 */
export interface RegeneratePlansResult {
  /** Target day regenerated */
  targetDay: string;

  /** Algorithm used */
  algorithm: PlanningAlgorithm;

  /** Author who triggered it */
  createdBy: string;

  /** Creation timestamp */
  createdAt: string;

  /** Optional count of generated operations */
  regeneratedPlansCount?: number | null;
}

