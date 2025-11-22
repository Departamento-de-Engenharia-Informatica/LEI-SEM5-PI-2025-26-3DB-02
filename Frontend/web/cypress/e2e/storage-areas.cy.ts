describe('Storage Area Lifecycle', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const areaId = `STORE_${randomSuffix}`;
  const terminalName = `Term_${randomSuffix}`;
  const berthCode = `B_${randomSuffix}`;
  const updatedCapacity = '9999';

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Storage Area', () => {
    cy.visit('/app/storage-areas/create');

    cy.get('[formControlName="id"]').type(areaId);

    cy.get('[formControlName="type"]').then($el => {
      if ($el.is('select')) cy.wrap($el).select('Yard');
      else cy.wrap($el).type('Yard');
    });

    cy.get('[formControlName="maximumCapacity"]').type('5000');
    cy.get('[formControlName="currentOccupancy"]').type('100');

    cy.get('[formControlName="terminalName"]').type(terminalName);
    cy.get('[formControlName="berthCode"]').type(berthCode);
    cy.get('[formControlName="complementaryInformation"]').type('Cypress E2E Test');

    cy.get('body').then($body => {
      if ($body.find('input[type="checkbox"][value]').length > 0) {
        cy.get('input[type="checkbox"]').first().check();
      } else if ($body.find('button.add-dock, .dock-list button').length > 0) {
        cy.get('button.add-dock, .dock-list button').first().click();
      } else if ($body.find('select[formControlName="docks"]').length > 0) {
        cy.get('select[formControlName="docks"] option').then($opts => {
          if($opts.length > 0) { // @ts-ignore
            cy.get('select[formControlName="docks"]').select($opts.val());
          }
        });
      }
    });

    cy.get('button').contains(/Create|Save/i).click();

    cy.contains('Storage area created successfully').should('be.visible');

    cy.get('[formControlName="id"]').should('have.value', '');
  });


  it('2. Should find the created Storage Area in the list', () => {
    cy.visit('/app/storage-areas');

    cy.contains(areaId).should('be.visible');
    cy.contains(terminalName).should('be.visible');

    cy.get('input').filter((i, el) => {
      return (el.getAttribute('placeholder') || '').toLowerCase().includes('id')
        || (el.getAttribute('name') === 'storageAreaId');
    }).clear().type(areaId);

    cy.get('button').contains(/Fetch|Search/i).click();

    cy.get('.search-result, .details-card').should('contain.text', areaId);
  });

  it('3. Should edit the Storage Area', () => {
    cy.visit('/app/storage-areas/edit');

    cy.contains(areaId).click();

    cy.get('[formControlName="id"]').should('have.value', areaId);

    cy.get('[formControlName="capacity"]').first().clear().type(updatedCapacity);

    cy.get('button').contains(/Save|Update/i).click();

    cy.contains('Storage area updated successfully').should('be.visible');
    cy.url().should('include', '/storage-areas');
  });

  it('4. Should delete the Storage Area', () => {
    cy.visit('/app/storage-areas/delete');

    cy.contains(areaId)
      .parents('.storage-item, tr')
      .find('button')
      .contains(/Delete|Remove/i)
      .click();

    cy.contains('Are you sure').should('be.visible');

    cy.get('.modal-actions, .confirm-box')
      .find('button')
      .contains(/Yes|Confirm|Delete/i)
      .click();

    cy.contains(`Storage area #${areaId} deleted successfully`).should('be.visible');

    cy.contains(areaId).should('not.exist');
  });

});
