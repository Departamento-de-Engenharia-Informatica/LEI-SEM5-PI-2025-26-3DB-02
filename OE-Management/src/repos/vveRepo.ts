import { Service, Inject, Container } from 'typedi';
import { IVVERepo } from './IRepos/IVVERepo';
import { VesselVisitExecution } from "../domain/vesselVisitExecution/VesselVisitExecution";
import { VVEMap } from '../mappers/VVEMap';
import { IVVEPersistence } from '../dataschema/IVVEPersistence';
import { Document, Model } from 'mongoose';

@Service()
export default class VVERepo implements IVVERepo {

    /**
     * Parameterless constructor.
     * By utilizing an empty constructor, the repository defers the resolution
     * of its dependencies. This ensures that the repository can be instantiated
     * safely during the bootstrap process without triggering premature
     * access to Mongoose models that may still be in the registration phase.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the VVE (Vessel Visit Execution) Mongoose Model.
     * * This property dynamically retrieves the 'vveSchema' from the TypeDI Container
     * only when a database operation is actually invoked. This "Just-In-Time"
     * resolution strategy provides several architectural benefits:
     * * 1. Execution Stability: Guarantees that the Mongoose model is fully
     * compiled and the database connection is ready before any CRUD
     * operations are attempted.
     * 2. Circular Dependency Mitigation: Prevents potential deadlocks if
     * the VVE Schema registration depends on other components that
     * reference this repository.
     * 3. Environment Flexibility: Reliable across different runtimes
     * (Local, Docker, or Production Servers) where module loading
     * latencies may vary.
     * * @returns {Model<IVVEPersistence & Document>} The Mongoose model instance.
     * @private
     */
    private get vveSchema(): Model<IVVEPersistence & Document> {
        return Container.get('vveSchema');
    }

    /**
     * Persists the Vessel Visit Execution.
     * Performs an update if the record exists, or a creation if it is new.
     * @param vve The domain entity to persist.
     * @returns The persisted domain entity.
     */
    public async save(vve: VesselVisitExecution): Promise<VesselVisitExecution> {
        const query = { domainId: vve.id.toString() };
        const vveDocument = await this.vveSchema.findOne(query);

        try {
            const rawVVE = VVEMap.toPersistence(vve); // convert domain to persistence format

            if (vveDocument === null) {
                // Create new VVE document
                const vveCreated = await this.vveSchema.create(rawVVE);
                return VVEMap.toDomain(vveCreated);
            } else {
                // Update existing VVE document
                vveDocument.actualBerthTime = rawVVE.actualBerthTime;
                vveDocument.actualUnberthTime = rawVVE.actualUnberthTime;
                vveDocument.actualDepartureTime = rawVVE.actualDepartureTime;
                vveDocument.actualDockId = rawVVE.actualDockId;
                vveDocument.actualCraneId = rawVVE.actualCraneId;
                vveDocument.actualStorageId = rawVVE.actualStorageId;
                vveDocument.actualStaffIds = rawVVE.actualStaffIds;
                vveDocument.status = rawVVE.status;
                vveDocument.discrepanciesNote = rawVVE.discrepanciesNote;
                vveDocument.audit = rawVVE.audit;
                vveDocument.executedOperations = rawVVE.executedOperations ?? []; // ✅ add this line

                await vveDocument.save();
                return VVEMap.toDomain(vveDocument);
            }
        } catch (err) {
            throw err;
        }
    }

    /**
     * Retrieves all execution records associated with a specific Vessel Visit Notification.
     * Useful for capacity validation and sequential execution tracking.
     */
    public async findAllByVvnId(vvnId: string): Promise<VesselVisitExecution[]> {
        const records = await this.vveSchema.find({ vvnId: vvnId });
        return records.map(record => VVEMap.toDomain(record));
    }

    /**
     * Finds a VVE record by its domain ID.
     */
    public async findByDomainId(vveId: string): Promise<VesselVisitExecution | null> {
        const query = { domainId: vveId };
        const vveRecord = await this.vveSchema.findOne(query);

        return vveRecord ? VVEMap.toDomain(vveRecord) : null;
    }

    /**
     * Retrieves a single execution record by VVN.
     */
    public async findByVvnId(vvnId: string): Promise<VesselVisitExecution | null> {
        const query = { vvnId: vvnId };
        const vveRecord = await this.vveSchema.findOne(query);

        return vveRecord ? VVEMap.toDomain(vveRecord) : null;
    }

    /**
     * Checks for any currently active execution (IN_PROGRESS) for a specific vessel.
     */
    public async findInProgressByVessel(vesselId: string): Promise<VesselVisitExecution | null> {
        const query = {
            vesselId: vesselId,
            status: "IN_PROGRESS"
        };
        const vveRecord = await this.vveSchema.findOne(query);

        return vveRecord ? VVEMap.toDomain(vveRecord) : null;
    }

    /**
     * Checks if a VVE record exists in the database.
     */
    public async exists(vve: VesselVisitExecution): Promise<boolean> {
        const idX = vve.id.toString();
        const query = { domainId: idX };
        const vveDocument = await this.vveSchema.findOne(query);
        return !!vveDocument;
    }

    /**
     * Returns all VVE records.
     * Used for the global monitoring dashboard in the SPA.
     */
    public async findAll(): Promise<VesselVisitExecution[]> {
        const vveRecords = await this.vveSchema.find();
        return vveRecords.map(record => VVEMap.toDomain(record));
    }

    /**
     * Retrieves VVE records matching optional search filters.
     * * Supported filters:
     * - Date range: from/to applied to actualArrivalTime
     * - Vessel: vesselId exact match
     * - Status: status exact match
     *
     * This method supports US 4.1.10 list/search requirements.
     *
     * @param filters Object containing optional search criteria.
     * @returns A list of domain VVEs matching the provided filters.
     */
    public async findByFilters(filters: {
        from?: Date;
        to?: Date;
        vesselId?: string;
        status?: string;
    }): Promise<VesselVisitExecution[]> {

        const query: any = {};

        // Date range filter: applied to actualArrivalTime
        if (filters.from || filters.to) {
            query.actualArrivalTime = {};
            if (filters.from) query.actualArrivalTime.$gte = filters.from;
            if (filters.to) query.actualArrivalTime.$lte = filters.to;
        }

        // Vessel filter
        if (filters.vesselId) {
            query.vesselId = filters.vesselId;
        }

        // Status filter
        if (filters.status) {
            query.status = filters.status;
        }

        const vveRecords = await this.vveSchema.find(query);
        return vveRecords.map(record => VVEMap.toDomain(record));
    }

}