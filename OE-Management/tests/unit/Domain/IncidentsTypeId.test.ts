import { IncidentsTypeId } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypeId';
import { Result } from '../../../src/core/logic/Result';

describe('IncidentsTypeId Value Object', () => {
    it('should preserve exact format', () => {
        const result: Result<IncidentsTypeId> = IncidentsTypeId.create('T-INC0010');
        expect(result.isSuccess).toBe(true);

        const id = result.getValue();
        expect(id.getValue()).toBe('T-INC0010');
    });

    it('should normalize numbers', () => {
        const result: Result<IncidentsTypeId> = IncidentsTypeId.create('7');
        expect(result.isSuccess).toBe(true);

        const id = result.getValue();
        expect(id.getValue()).toBe('T-INC0007');
    });
});
