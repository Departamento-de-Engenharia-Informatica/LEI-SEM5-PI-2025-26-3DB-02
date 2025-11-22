describe('Dock Lifecycle', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const dockId = `DOCK_${randomSuffix}`;
  const dockName = `Dock Alpha${randomSuffix}`;
  const updatedName = `Dock Beta${randomSuffix}`;

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Dock successfully', () => {
    cy.visit('/app/docks/create');

    cy.get('[formControlName="id"]').type(dockId);

    cy.get('[formControlName="name"]').type(dockName);

    cy.get('[formControlName="terminalName"]').type('Terminal A');
    cy.get('[formControlName="berthCode"]').type('B01');

    cy.get('[formControlName="availability"]').as('availInput');
    cy.get('@availInput').then($input => {
      if ($input.is('select')) {
        cy.wrap($input).select('Active');
      } else {
        cy.wrap($input).type('Active');
      }
    });

    cy.get('[formControlName="lengthM"]').type('100');
    cy.get('[formControlName="depthM"]').type('15');
    cy.get('[formControlName="maxDraftM"]').type('10');

    cy.get('body').then(($body) => {
      if ($body.find('input[type="checkbox"]').length > 0) {
        cy.get('input[type="checkbox"]').first().check();
      }
    });

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Create|Save/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWith('Dock created successfully!');
    });

    cy.get('[formControlName="id"]').should('have.value', '');
  });

  it('1.1 Should validate "Unavailable" logic on Create', () => {
    cy.visit('/app/docks/create');

    cy.get('[formControlName="id"]').type(`${dockId}_FAIL`);
    cy.get('[formControlName="name"]').type('Invalid Name'); // 2 palavras requeridas

    cy.get('[formControlName="availability"]').then($el => {
      if($el.is('select')) cy.wrap($el).select('Unavailable');
      else cy.wrap($el).clear().type('Unavailable');
    });

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Create|Save/i).click();

    cy.contains('Unavailability details are required').should('be.visible');

    cy.get('[formControlName="name"]').should('have.class', 'ng-invalid');
  });

  it('2. Should find the created Dock in the list', () => {
    cy.visit('/app/docks');

    cy.contains(/Load All|List All/i).click();
    cy.get('.loading-spinner').should('not.exist');
    cy.contains(dockId).should('be.visible');

    cy.get('input[placeholder*="Name"], input[name="nameInput"]').clear().type(dockName);
    cy.get('button').contains(/Fetch by Name|Search/i).click();

    cy.contains(dockId).should('be.visible');
    cy.contains(dockName).should('be.visible');
  });

  it('3. Should edit the Dock details', () => {
    cy.visit('/app/docks/edit');

    cy.get('[formControlName="id"]').type(dockId);

    cy.get('[formControlName="name"]').clear().type(updatedName);

    cy.get('[formControlName="terminalName"]').clear().type('Terminal B');
    cy.get('[formControlName="berthCode"]').clear().type('B99');
    cy.get('[formControlName="availability"]').then($el => {
      if($el.is('select')) cy.wrap($el).select('Active');
      else cy.wrap($el).clear().type('Active');
    });

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Update|Save/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWith('Dock updated successfully!');
    });
  });

  it('4. Should delete the Dock', () => {
    cy.visit('/app/docks/delete');

    cy.get('[formControlName="id"]').type(dockId);

    cy.on('window:confirm', (text) => {
      expect(text).to.contain(dockId);
      return true;
    });

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Delete/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/deleted successfully/);
    });

    cy.url().should('include', '/app/docks/delete');
  });

});
