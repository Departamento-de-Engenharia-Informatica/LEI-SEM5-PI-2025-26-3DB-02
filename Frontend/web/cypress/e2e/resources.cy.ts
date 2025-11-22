describe('Resource Lifecycle', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const resName = `E2E Resource ${randomSuffix}`;
  const updatedSpeed = '50';
  let createdResourceId = '';

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Resource', () => {
    cy.intercept('POST', '**/resources').as('createResReq');

    cy.visit('/app/resources/create');

    cy.get('[formControlName="name"]').type(resName);
    cy.get('[formControlName="resourceType"]').select('Forklift');
    cy.get('[formControlName="dockId"]').select(1);
    cy.get('[formControlName="availabilityType"]').select('ACTIVE');
    cy.get('[formControlName="setupTime"]').type('10');
    cy.get('[formControlName="containersPerHour"]').type('20');

    cy.get('input[type="checkbox"]').first().check();

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Create|Save/i).click();

    cy.wait('@createResReq').then((interception) => {
      expect(interception.response?.statusCode).to.be.oneOf([200, 201]);
      const body = interception.response?.body;
      createdResourceId = body?.id || interception.request.body.id;

      cy.log(`Captured Resource ID: ${createdResourceId}`);
      expect(createdResourceId).to.contain('RES-');
    });

    cy.then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/success/i);
    });

    cy.url({ timeout: 5000 }).should('include', '/app/resources');
    cy.url().should('not.include', '/create');
  });

  it('2. Should find the created Resource in the list', () => {
    expect(createdResourceId).to.not.be.empty;

    cy.visit('/app/resources');

    cy.contains(/Load All|List All/i).click();
    cy.get('.loading-spinner').should('not.exist');

    cy.contains(createdResourceId).should('be.visible');
    cy.contains(resName).should('be.visible');

    cy.get('input[placeholder*="ID"], .fetch-id-input input').clear().type(createdResourceId);
    cy.get('button').contains(/Fetch/i).click();

    cy.contains(resName).should('be.visible');

    cy.get('input[placeholder*="Name"], .search-name-input input').clear().type(resName);
    cy.get('input[type="checkbox"].active-filter').check();

    cy.get('button').contains(/Search/i).click();

    cy.contains(createdResourceId).should('be.visible');
  });

  it('3. Should edit the Resource', () => {
    expect(createdResourceId).to.not.be.empty;

    cy.visit('/app/resources/edit');

    cy.get('select.resource-select, select').should('contain', createdResourceId);

    cy.get('select.resource-select, select').select(createdResourceId);

    cy.get('[formControlName="name"]').should('have.value', resName);

    cy.get('[formControlName="avgSpeedKmPerHour"]').clear().type(updatedSpeed);

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Update|Save/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/updated/i);
    });

    cy.url().should('include', '/app/resources');
  });

  it('4. Should delete the Resource', () => {
    expect(createdResourceId).to.not.be.empty;

    cy.visit('/app/resources/delete');

    cy.get('body').then($body => {
      if ($body.find('select').length > 0) {
        cy.get('select').select(createdResourceId);
      } else {
        cy.get('[formControlName="id"]').type(createdResourceId);
      }
    });

    cy.on('window:confirm', (text) => {
      expect(text).to.contain(createdResourceId);
      return true;
    });

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Delete/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/deleted successfully/i);
    });

    cy.url().should('include', '/app/resources');

    cy.contains(/Load All|List All/i).click();
    cy.contains(createdResourceId).should('not.exist');
  });

});
