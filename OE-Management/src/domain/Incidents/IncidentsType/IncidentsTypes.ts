/**
 * IncidentTypes Aggregate Root
 *
 * Represents a standardized classification of operational disruptions,
 * such as Environmental Conditions, Crane Malfunction, or Security Alert.
 * Supports hierarchical structuring via an optional parent Incident Type.
 *
 * Identity:
 * - The incident type is uniquely identified by a IncidentTypeCode
 * - The code is stored as the aggregate’s UniqueEntityID
 *
 * Responsibilities:
 * - Enforce domain rules related to incident type creation
 * - Provide a stable classification used by Incidents aggregates
 * - Support hierarchical grouping (parent, child)
 *
 * Invariants:
 * - Type name must be defined and have at least 3 characters
 * - Type code must be a valid IncidentTypeCode value object
 * - Description must be defined
 * - Severity classification must be defined
 * - parentTypeId, if present, must not be equal to its own code
 *
 * Notes:
 * - Incident Types are typically seeded during bootstrap
 * - Hierarchies can be used by the SPA to group and filter types
 */

import { AggregateRoot } from "../../../core/domain/AggregateRoot";
import { UniqueEntityID } from "../../../core/domain/UniqueEntityID";
import { Result } from "../../../core/logic/Result";
import { IncidentsTypeId } from "./IncidentsTypeId";
import { IncidentsSeverity } from "../IncidentsType/IncidentsSeverity";

interface IncidentTypesProps {
    name: string;
    description: string;
    severity: IncidentsSeverity;
    parentTypeCode?: string | null;
}

export class IncidentTypes extends AggregateRoot<IncidentTypesProps> {
    // Returns the incident type code as a value object
    get code(): IncidentsTypeId {
        const result = IncidentsTypeId.create(this.id.toString());
        if (result.isFailure) throw new Error("Invalid IncidentTypeId");
        return result.getValue();
    }


    get name(): string {
        return this.props.name;
    }

    get description(): string {
        return this.props.description;
    }

    get severity(): IncidentsSeverity {
        return this.props.severity;
    }

    get parentTypeCode(): string | null | undefined {
        return this.props.parentTypeCode;
    }

    private constructor(props: IncidentTypesProps, id?: UniqueEntityID) {
        super(props, id);
    }

    public static create(
        props: IncidentTypesProps,
        code: IncidentsTypeId
    ): Result<IncidentTypes> {
        if (!props.name || props.name.trim().length < 3) {
            return Result.fail<IncidentTypes>("Incident type name is too short.");
        }

        if (!props.description || props.description.trim().length === 0) {
            return Result.fail<IncidentTypes>("Incident type description is required.");
        }

        if (!props.severity) {
            return Result.fail<IncidentTypes>("Incident type severity is required.");
        }

        if (props.parentTypeCode && props.parentTypeCode.trim().length > 0) {
            const parent = props.parentTypeCode.trim();

            if (parent === code.value) {
                return Result.fail<IncidentTypes>("Parent type cannot be the same as the incident type.");
            }

            if (!parent.startsWith("T-INC")) {
                return Result.fail<IncidentTypes>("Parent type code format is invalid.");
            }
        }

        return Result.ok<IncidentTypes>(
            new IncidentTypes(
                {
                    ...props,
                    parentTypeCode: props.parentTypeCode?.trim() || null
                },
                new UniqueEntityID(code.value)
            )
        );
    }
}
