describe('Vessel Lifecycle', () => {

  const validIMO = '1234567';
  const vesselName = `Ever Given Test ${Math.floor(Math.random() * 1000)}`;
  const updatedDescription = 'Updated description via Cypress';

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Vessel successfully', () => {
    cy.visit('/app/vessels/create');

    cy.get('[formControlName="id"]').type(validIMO);

    cy.get('[formControlName="firstName"]').type('Ever');
    cy.get('[formControlName="lastName"]').type('Given');

    cy.get('[formControlName="description"]').type('Container Ship Prototype');

    cy.get('[formControlName="vesselType"] option').should('have.length.gt', 0);
    cy.get('[formControlName="vesselType"]').select(1);

    cy.get('[formControlName="priority"]').select('High');

    cy.get('[formControlName="operatorFirstName"]').type('Maersk');
    cy.get('[formControlName="operatorLastName"]').type('Line');

    cy.get('[formControlName="ownerId"] option').should('have.length.gt', 0);
    cy.get('[formControlName="ownerId"]').select(1);

    cy.get('button').contains(/Create|Save/i).click();

    cy.contains('Vessel created successfully!').should('be.visible');

    cy.get('[formControlName="firstName"]').should('have.value', '');
  });

  it('1.1 Should show validation error for invalid IMO', () => {
    cy.visit('/app/vessels/create');

    cy.get('[formControlName="id"]').type('1234560');
    cy.get('[formControlName="firstName"]').type('Invalid Ship');

    cy.get('button').contains(/Create|Save/i).click();

    cy.contains(/Invalid IMO number/i).should('be.visible');
  });

  it('2. Should list and search for the created Vessel', () => {
    cy.visit('/app/vessels');

    cy.get('input[placeholder*="IMO"], input[name="imoCode"]').type(validIMO);
    cy.get('button').contains(/Search/i).click();

    cy.get('table, .vessel-list').should('contain.text', validIMO);
    cy.get('.loading-spinner').should('not.exist');
  });

  it('3. Should edit the Vessel details', () => {
    cy.visit('/app/vessels/edit');

    cy.contains(validIMO)
      .parents('tr, .vessel-item')
      .find('button')
      .contains(/Edit|Select/i)
      .click();

    cy.get('[formControlName="id"]').should('have.value', Number(validIMO));

    cy.get('[formControlName="description"]').clear().type(updatedDescription);

    cy.get('[formControlName="priority"]').select('Low');

    cy.get('button').contains(/Save|Update/i).click();

    cy.url().should('include', '/app/vessels');

    cy.contains(validIMO).should('be.visible');
  });

  it('4. Should delete the Vessel', () => {
    cy.visit('/app/vessels/delete');

    cy.contains(validIMO)
      .parents('tr, .vessel-item')
      .find('button')
      .contains(/Delete|Remove/i)
      .click();

    cy.contains('Are you sure').should('be.visible');
    cy.get('.modal-actions, .confirm-dialog')
      .find('button')
      .contains(/Yes|Confirm|Delete/i)
      .click();

    cy.contains(`Vessel #${validIMO} deleted successfully`).should('be.visible');
    cy.contains(validIMO).should('not.exist');
  });

});
