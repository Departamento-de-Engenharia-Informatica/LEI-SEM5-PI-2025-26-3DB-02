describe('Vessel Type Lifecycle', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const typeId = `TYPE_${randomSuffix}`;
  const typeDesc = `Automated Test Description ${randomSuffix}`;
  const updatedDesc = `Updated Description ${randomSuffix}`;

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Vessel Type', () => {
    cy.visit('/app/vessel-types/create');

    cy.get('[formControlName="id"]').type(typeId);
    cy.get('[formControlName="description"]').type(typeDesc);

    cy.get('[formControlName="length"]').clear().type('100');
    cy.get('[formControlName="width"]').clear().type('20');
    cy.get('[formControlName="height"]').clear().type('10');
    cy.get('[formControlName="capacity"]').clear().type('5000');

    cy.get('button').contains(/Create|Save|Submit/i).click();

    cy.url().should('include', '/app/vessel-types');

    cy.url().should('not.include', '/create');
  });

  it('1.1 Should validate invalid inputs on Create', () => {
    cy.visit('/app/vessel-types/create');

    // Tentar criar vazio
    cy.get('button').contains(/Create|Save/i).click();
    cy.contains('Please fill in all fields correctly').should('be.visible');

    // Testar validadores numéricos (min(1))
    cy.get('[formControlName="length"]').type('0'); // Inválido
    cy.get('button').contains(/Create|Save/i).click();

    // O Angular adiciona classes ng-invalid aos inputs inválidos
    cy.get('[formControlName="length"]').should('have.class', 'ng-invalid');
  });

  it('2. Should find the created Vessel Type in the List', () => {
    cy.visit('/app/vessel-types');

    cy.contains(/Load All|List All/i).click();

    cy.get('.loading-spinner').should('not.exist');

    cy.contains(typeId).should('be.visible');

    cy.get('input').filter((index, element) => {
      return Cypress.$(element).attr('placeholder')?.toLowerCase().includes('id') || true;
    }).first().clear().type(typeId);

    cy.get('button').contains(/Fetch by ID|Search ID/i).click();

    cy.contains(typeDesc).should('be.visible');
  });

  it('3. Should edit the Vessel Type', () => {
    cy.visit('/app/vessel-types/edit');

    cy.get('[formControlName="id"]').type(typeId);

    cy.get('[formControlName="description"]').clear().type(updatedDesc);

    cy.get('[formControlName="capacity"]').clear().type('9999');

    cy.get('button').contains(/Update|Save/i).click();

    cy.url().should('include', '/app/vessel-types');
    cy.url().should('not.include', '/edit');
  });

  it('4. Should delete the Vessel Type', () => {
    cy.visit('/app/vessel-types/delete');

    cy.get('[formControlName="id"]').type(typeId);

    cy.on('window:confirm', (text) => {
      expect(text).to.contains(typeId);
      return true;
    });

    cy.get('button').contains(/Delete/i).click();

    cy.url().should('include', '/app/vessel-types');

    cy.contains(/Load All|List All/i).click();
    cy.contains(typeId).should('not.exist');
  });

});
