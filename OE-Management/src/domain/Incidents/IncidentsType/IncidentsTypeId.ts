/**
 * Custom ID helper for IncidentTypes, similar to IncidentsId.
 * Example format: T-INC0001
 */
import { Result } from "../../../core/logic/Result";

export class IncidentsTypeId {
    private constructor(public readonly value: string) {}

    /** Returns the raw string value */
    public getValue(): string {
        return this.value;
    }

    /**
     * Factory method to create a new IncidentsTypeId.
     * Behavior:
     * - If an id is provided in the exact format T-INC0001, it is used as-is
     * - If an id is provided but not in the exact format, we normalize it to T-INC#### (digits extracted)
     * - Throws error if no digits can be extracted
     *
     * @param existing Optional existing code
     */
    public static create(existing?: string): Result<IncidentsTypeId> {
        try {
            const raw = (existing ?? "").toString().trim();

            if (!raw) {
                return Result.fail<IncidentsTypeId>("Invalid IncidentTypeId: ID is required");
            }

            let finalId: string;

            if (IncidentsTypeId.isValid(raw)) {
                finalId = raw;
            } else {
                finalId = IncidentsTypeId.normalize(raw);
                if (!finalId) {
                    return Result.fail<IncidentsTypeId>(
                        `Invalid IncidentTypeId format '${raw}'. Cannot extract digits for normalization`
                    );
                }
            }

            return Result.ok<IncidentsTypeId>(new IncidentsTypeId(finalId));
        } catch (e) {
            return Result.fail<IncidentsTypeId>("Failed to create IncidentsTypeId");
        }
    }

    /**
     * Validates the exact expected format: T-INC followed by 4 digits.
     */
    private static isValid(id: string): boolean {
        return /^T-INC\d{4}$/.test(id);
    }

    /**
     * Normalizes any raw string into the proper T-INC format.
     * Extracts digits and pads them to 4 characters.
     *
     * Examples:
     * - "5" -> "T-INC0005"
     * - "INC12" -> "T-INC0012"
     * - "T-INC1" -> "T-INC0001"
     * - "abc" -> returns "" (invalid, will fail create)
     */
    private static normalize(raw: string): string {
        const digits = raw.replace(/\D/g, "");

        if (!digits) return ""; // return empty string if no digits

        const n = parseInt(digits, 10);

        // clamp to 0..9999 just to avoid huge numbers
        const clamped = Math.max(0, Math.min(9999, n));

        return `T-INC${clamped.toString().padStart(4, "0")}`;
    }
}
