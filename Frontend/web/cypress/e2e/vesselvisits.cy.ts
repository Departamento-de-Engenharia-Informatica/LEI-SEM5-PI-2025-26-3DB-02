describe('Vessel Visit Lifecycle', () => {

  const visitId = `VISIT_OK_${Math.floor(Math.random() * 10000)}`;
  const rejectId = `VISIT_REJ_${Math.floor(Math.random() * 10000)}`;

  beforeEach(() => {
    cy.login();
  });

  it('A.1. Should create a new Vessel Visit (Happy Path)', () => {
    cy.visit('/app/vessel-visits/create');

    cy.get('[formControlName="id"]').type(visitId);
    cy.get('[formControlName="etaLocal"]').type('2025-12-01T09:00');
    cy.get('[formControlName="etdLocal"]').type('2025-12-02T18:00');

    cy.get('[formControlName="dockId"]').should('not.be.disabled');
    cy.get('[formControlName="dockId"] option').then($options => {
      if ($options.length > 0) {
        cy.get('[formControlName="dockId"]').select($options.first().val() as string);
      }
    });

    cy.get('[formControlName="representativeId"]').type('REP_001');
    cy.get('[formControlName="captainName"]').type('Captain Happy');

    cy.get('button').contains(/Create|Submit|Save/i).click();
    cy.url().should('include', '/app/vessel-visits');
  });

  it('A.2. Should edit the visit', () => {
    cy.visit(`/app/vessel-visits/edit/${visitId}`);

    cy.get('[formControlName="id"]').should('have.value', visitId);
    cy.get('[formControlName="captainName"]').clear().type('Captain Approved');

    cy.get('button').contains(/Save|Update/i).click();
    cy.contains(/updated/i).should('be.visible');
  });

  it('A.3. Should SUBMIT the visit', () => {
    cy.visit('/app/vessel-visits/submit');

    cy.get('.loading-spinner').should('not.exist');

    cy.contains(visitId).click();

    cy.get('.visit-details').should('contain.text', visitId);

    cy.get('button').contains(/Submit/i).click();

    cy.contains(/submitted successfully/i).should('be.visible');
    cy.wait(500);
    cy.contains(visitId).should('not.exist');
  });

  it('A.4. Should APPROVE the visit', () => {
    cy.visit('/app/vessel-visits/approve');
    cy.contains(visitId).click();

    cy.get('.dock-list, select.dock-select').first().then($container => {
      if ($container.find('option').length > 0) {
        cy.get('select.dock-select').select(0);
      } else {
        cy.get('.dock-option, .dock-item').first().click();
      }
    });

    cy.get('button').contains(/Approve/i).click();

    cy.contains(/approved/i).should('be.visible');
  });

  it('A.5. Should SEARCH for the approved visit', () => {
    cy.visit('/app/vessel-visits/search');

    cy.get('input[placeholder*="Caller"]').type('REP_001');

    cy.get('select').select('Approved');

    cy.get('input[placeholder*="Representative"]').type('REP_001');

    cy.get('button').contains(/Search/i).click();

    cy.get('.search-results').should('contain.text', visitId);
  });

  it('B.1. Should create and submit a visit for rejection', () => {
    cy.visit('/app/vessel-visits/create');
    cy.get('[formControlName="id"]').type(rejectId);
    cy.get('[formControlName="etaLocal"]').type('2025-12-05T10:00');
    cy.get('[formControlName="etdLocal"]').type('2025-12-06T10:00');
    cy.get('[formControlName="dockId"] option').then($opts => {
      if($opts.length) cy.get('[formControlName="dockId"]').select($opts.first().val() as string);
    });
    cy.get('[formControlName="representativeId"]').type('REP_REJECT');
    cy.get('button').contains(/Create/i).click();

    cy.visit('/app/vessel-visits/submit');
    cy.contains(rejectId).click();
    cy.get('button').contains(/Submit/i).click();
    cy.contains(/submitted/i).should('be.visible');
  });

  it('B.2. Should REJECT the submitted visit', () => {
    cy.visit('/app/vessel-visits/reject');

    cy.contains(rejectId).click();

    cy.get('textarea').type('Invalid cargo documentation.');

    cy.get('button').contains(/Reject/i).click();

    cy.contains(/rejected/i).should('be.visible');

    cy.wait(500);
    cy.contains(rejectId).should('not.exist');
  });

});
