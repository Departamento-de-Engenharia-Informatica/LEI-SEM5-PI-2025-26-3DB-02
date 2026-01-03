import { IncidentsId } from '../../../src/domain/Incidents/IncidentsId';

describe('IncidentsId Value Object', () => {
    it('should preserve existing valid ID', () => {
        const id = IncidentsId.create('INC-1234');
        expect(id.value).toBe('INC-1234');
    });

    it('should normalize a raw number string', () => {
        const id = IncidentsId.create('12');
        expect(id.value).toBe('INC-0012');
    });

    it('should generate a new ID if input is empty', () => {
        const id = IncidentsId.create('');
        expect(id.value).toMatch(/^INC-\d{4}$/);
    });

    it('should generate a new ID if input is too long', () => {
        const long = 'a'.repeat(31);
        const id = IncidentsId.create(long);
        expect(id.value).toMatch(/^INC-\d{4}$/);
    });
});
