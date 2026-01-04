import { IVVEPersistence } from '../../dataschema/IVVEPersistence';
import mongoose from 'mongoose';

/**
 * Mongoose Schema: VesselVisitExecution
 *
 * Represents the persistence model for a Vessel Visit Execution (VVE).
 * This schema stores the operational execution details of a vessel visit,
 * including timestamps, assigned resources, and audit metadata.
 *
 * Each document corresponds to a single execution instance derived from
 * an Operation Plan and is uniquely identified by a domain-level identifier.
 */
const VesselVisitExecutionSchema = new mongoose.Schema(
    {
        // Unique identifier mapping to the Domain Aggregate (Padrão: Visit-XXXX-NNN)
        domainId: { type: String, unique: true, required: true },

        // Reference to the original Vessel Visit Notification
        vvnId: { type: String, required: true, index: true },

        // Link to the specific operation line (PN-XXXX)
        operationPlanId: { type: String, required: true },

        // Link to the aggregate plan root (OPL-XXXX)
        parentOperationPlanId: { type: String, required: true, index: true },

        // Reference to the vessel being serviced
        vesselId: { type: String, required: true },

        // Actual Timestamps for monitoring
        actualArrivalTime: { type: Date, required: true },
        actualBerthTime: { type: Date },
        actualUnberthTime: { type: Date },
        actualDepartureTime: { type: Date },

        // Actual Resources used (initially copied from planning)
        actualDockId: { type: String, required: true },
        actualCraneId: { type: String, required: true },
        actualStorageId: { type: String },
        actualStaffIds: [{ type: String }],

        // Lifecycle status (IN_PROGRESS, COMPLETED, SUSPENDED)
        status: { type: String, required: true },

        // Notes about any operational deviations (e.g., dock change)
        discrepanciesNote: { type: String },

        // Audit Metadata for traceability
        audit: {
            createdAt: { type: Date, required: true },
            createdBy: { type: String, required: true },
            updatedAt: { type: Date },
            updatedBy: { type: String },
            reason: { type: String }
        },

        executedOperations: [
            {
                operationPlanId: { type: String },
                dockId: { type: String, required: true },
                craneId: { type: String, required: true },
                storageId: { type: String },
                staffIds: [{ type: String }],
                startHour: { type: Number, required: true },
                endHour: { type: Number, required: true },
                arrivalHour: { type: Number },
                desiredDepartureHour: { type: Number },
                delayMinutes: { type: Number },
                executionNotes: { type: String },
                isUnplanned: { type: Boolean, required: true }
            }
        ]
    
        
    },
    {
        // Maintains automatic createdAt/updatedAt for the document itself
        timestamps: true
    }
);

/**
 * Index to optimize queries filtering by execution status.
 */
VesselVisitExecutionSchema.index({ status: 1 });

export default mongoose.model<IVVEPersistence & mongoose.Document>(
    'VesselVisitExecution',
    VesselVisitExecutionSchema
);