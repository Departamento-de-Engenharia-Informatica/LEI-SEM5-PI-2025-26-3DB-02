import { Mapper } from "../core/infra/Mapper";
import { IIncidentTypeDTO } from "../dto/IIncidentTypeDTO";
import { IncidentsTypeId } from "../domain/Incidents/IncidentsType/IncidentsTypeId";

export class IncidentTypesMap extends Mapper<any> {
    public static toDTO(type: any): IIncidentTypeDTO {
        return {
            id: type.code.value,
            name: type.name,
            description: type.description,
            severity: String(type.severity),
            parentTypeCode: type.parentTypeCode ?? undefined
        };
    }

    public static toDomain(raw: any): any {
        try {
            const { IncidentTypes } = require("../domain/Incidents/IncidentsType/IncidentsTypes");

            const rawId = (raw?.domainId ?? raw?.code ?? raw?.id ?? "").toString().trim();
            const idObj = IncidentsTypeId.create(rawId);

            const typeOrError = IncidentTypes.create(
                {
                    name: raw.name,
                    description: raw.description,
                    severity: raw.severity,
                    parentTypeCode: raw.parentTypeCode ?? raw.parentTypeId ?? null
                },
                idObj
            );

            if ((typeOrError as any).isFailure) {
                console.error("Failed to create IncidentTypes from raw data:", raw);
                return null;
            }

            return (typeOrError as any).getValue ? (typeOrError as any).getValue() : typeOrError;
        } catch (err: any) {
            console.error("Unexpected error in toDomain:", err);
            throw err;
        }
    }

    public static toPersistence(type: any): any {
        const code = type.code.value;

        return {
            domainId: code,
            code: code,
            name: type.name,
            description: type.description,
            severity: String(type.severity),
            parentTypeCode: type.parentTypeCode ?? null
        };
    }
}
