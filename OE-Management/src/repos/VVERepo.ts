import { Service, Inject } from 'typedi';
import { IVVERepo } from './IRepos/IVVERepo';
import { VesselVisitExecution } from "../domain/vesselVisitExecution/VesselVisitExecution";
import { VVEMap } from '../mappers/VVEMap';
import { IVVEPersistence } from '../dataschema/IVVEPersistence';
import { Document, Model } from 'mongoose';

@Service()
export default class VVERepo implements IVVERepo {
    constructor(
        @Inject('vveSchema') private vveSchema: Model<IVVEPersistence & Document>,
    ) {}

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
            if (vveDocument === null) {
                const rawVVE = VVEMap.toPersistence(vve);
                const vveCreated = await this.vveSchema.create(rawVVE);
                return VVEMap.toDomain(vveCreated);
            } else {
                const rawVVE = VVEMap.toPersistence(vve);

                // Update specific fields allowed for modification
                vveDocument.actualBerthTime = rawVVE.actualBerthTime;
                vveDocument.actualUnberthTime = rawVVE.actualUnberthTime;
                vveDocument.actualDepartureTime = rawVVE.actualDepartureTime;
                vveDocument.actualDockId = rawVVE.actualDockId;
                vveDocument.status = rawVVE.status;
                vveDocument.discrepanciesNote = rawVVE.discrepanciesNote;
                vveDocument.audit = rawVVE.audit;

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
}