import 'reflect-metadata';
import IncidentTypesRepo from '../../../src/repos/incidentTypesRepo';
import { IncidentTypes } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypes';
import { IncidentsTypeId } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypeId';
import { IncidentsSeverity } from '../../../src/domain/Incidents/IncidentsType/IncidentsSeverity';
import { Container } from 'typedi';
import { Result } from '../../../src/core/logic/Result';

describe('IncidentTypesRepo', () => {
    const mockSchema: any = {
        findOne: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
        deleteOne: jest.fn()
    };

    let repo: IncidentTypesRepo;

    const validProps = {
        name: 'Crane Malfunction',
        description: 'Failure',
        severity: 'major' as IncidentsSeverity,
        parentTypeCode: null
    };

    beforeEach(() => {
        Container.reset();
        Container.set('incidentTypesSchema', mockSchema);
        jest.clearAllMocks();
        repo = new IncidentTypesRepo();

        // Mock fixo para IDs, sempre retorna "T-INC-01" nos testes
        jest.spyOn(IncidentsTypeId, 'create').mockImplementation((existing?: string) => {
            const fixed = existing === "3" ? "T-INC-03" : "T-INC-01";
            return Result.ok<IncidentsTypeId>({ value: fixed, getValue() { return fixed; } } as any);
        });
    });

    describe('save', () => {
        it('should create a new incident type if not found', async () => {
            const code = IncidentsTypeId.create("1").getValue();
            const type = IncidentTypes.create(validProps, code).getValue();

            mockSchema.findOne.mockResolvedValue(null);
            mockSchema.create.mockResolvedValue({
                domainId: code,
                name: validProps.name,
                description: validProps.description,
                severity: validProps.severity,
                parentTypeCode: validProps.parentTypeCode
            });

            const result = await repo.save(type);

            expect(mockSchema.create).toHaveBeenCalledWith({
                domainId: code.value,
                code: code.value,
                name: validProps.name,
                description: validProps.description,
                severity: validProps.severity,
                parentTypeCode: validProps.parentTypeCode
            });


            expect(result?.code.value).toBe("T-INC-01");
        });

        it('should update an existing incident type if found', async () => {
            const code = IncidentsTypeId.create("1").getValue();
            const type = IncidentTypes.create(validProps, code).getValue();

            const mockDoc: any = {
                domainId: code,
                name: 'Old Name',
                description: 'Old Desc',
                severity: 'minor',
                parentTypeCode: null,
                save: jest.fn().mockResolvedValue(true)
            };

            mockSchema.findOne.mockResolvedValue(mockDoc);

            const result = await repo.save(type);

            expect(mockDoc.save).toHaveBeenCalled();
            expect(result?.code.value).toBe("T-INC-01");
        });
    });

    describe('findByCode', () => {
        it('should return a domain object when found', async () => {
            const code = IncidentsTypeId.create("1").getValue();
            mockSchema.findOne.mockResolvedValue({
                domainId: code,
                name: validProps.name,
                description: validProps.description,
                severity: validProps.severity,
                parentTypeCode: validProps.parentTypeCode
            });

            const result = await repo.findByCode(code);

            expect(result).not.toBeNull();
            expect(result?.code.value).toBe("T-INC-01");
        });

        it('should return null if not found', async () => {
            mockSchema.findOne.mockResolvedValue(null);
            const result = await repo.findByCode("NON-EXISTENT");
            expect(result).toBeNull();
        });
    });

    describe('findAll', () => {
        it('should return all domain objects', async () => {
            const records = [
                { domainId: "T-INC-01", ...validProps },
                { domainId: "T-INC-03", name: "Env Alert", description: "Alert", severity: "minor", parentTypeCode: null }
            ];

            mockSchema.find.mockResolvedValue(records);

            const res = await repo.findAll();

            expect(res).toHaveLength(2);
        });
    });

    describe('findAllWithFilters', () => {
        it('should filter by severity', async () => {
            const records = [
                { domainId: "T-INC-01", ...validProps }
            ];
            mockSchema.find.mockResolvedValue(records);

            const res = await repo.findAllWithFilters({ severity: "major" });

            expect(mockSchema.find).toHaveBeenCalledWith({ severity: "major" });
            expect(res).toHaveLength(1);
            expect(res[0].code.value).toBe("T-INC-01");
        });
    });

    describe('deleteByCode', () => {
        it('should delete by code', async () => {
            mockSchema.deleteOne.mockResolvedValue({ deletedCount: 1 });

            const result = await repo.deleteByCode("T-INC-01");

            expect(mockSchema.deleteOne).toHaveBeenCalledWith({ $or: [{ domainId: "T-INC-01" }, { code: "T-INC-01" }] });
            expect(result).toBe(true);
        });

        it('should return false if nothing deleted', async () => {
            mockSchema.deleteOne.mockResolvedValue({ deletedCount: 0 });

            const result = await repo.deleteByCode("NON-EXISTENT");

            expect(result).toBe(false);
        });
    });
});
