describe('Qualification Lifecycle', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const qualDesc = `E2E Test Qualification ${randomSuffix}`;
  const updatedDesc = `Updated Qual ${randomSuffix}`;
  let createdId = '';

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Qualification', () => {
    cy.intercept('POST', '**/qualifications').as('createQualReq');

    cy.visit('/app/qualifications/create');

    // Preencher Descrição
    cy.get('[formControlName="description"]').type(qualDesc);

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Create|Save/i).click();

    cy.wait('@createQualReq').then((interception) => {
      expect(interception.response?.statusCode).to.be.oneOf([200, 201]);
      const body = interception.response?.body;
      createdId = body?.id || body?.value || body;

      cy.log(`Qualification Created with ID: ${createdId}`);
      expect(createdId).to.exist;
    });

    cy.then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/created successfully/i);
    });

    cy.url({ timeout: 10000 }).should('include', '/app/qualifications');
    cy.url().should('not.include', '/create');
  });

  it('2. Should find the created Qualification', () => {
    expect(createdId).to.not.be.empty;

    cy.visit('/app/qualifications');

    cy.contains(/Load All|List All/i).click();
    cy.get('.loading-spinner').should('not.exist');

    cy.contains(qualDesc).should('be.visible');

    cy.contains(createdId).should('be.visible');
    cy.get('input[placeholder*="ID"], .search-id-input input').clear().type(createdId);
    cy.get('button').contains(/Fetch by ID|Search/i).click();

    cy.contains(qualDesc).should('be.visible');

    cy.get('input[placeholder*="Description"], .search-desc-input input').clear().type(qualDesc);
    cy.get('button').contains(/Fetch by Description|Search/i).click();

    cy.contains(createdId).should('be.visible');
  });

  it('3. Should edit the Qualification', () => {
    expect(createdId).to.not.be.empty;

    cy.visit('/app/qualifications/edit');

    cy.get('[formControlName="currentId"]').type(createdId);

    cy.get('[formControlName="description"]').clear().type(updatedDesc);

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Update|Save/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/updated successfully/i);
    });

    cy.url().should('include', '/app/qualifications');
  });

  it('4. Should delete the Qualification', () => {
    expect(createdId).to.not.be.empty;

    cy.visit('/app/qualifications/delete');

    cy.get('[formControlName="id"]').type(createdId);

    cy.on('window:confirm', (text) => {
      expect(text).to.contain(createdId);
      return true; // OK
    });

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Delete/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/deleted successfully/i);
    });

    cy.url().should('include', '/app/qualifications');

    cy.contains(/Load All|List All/i).click();
    cy.contains(createdId).should('not.exist');
  });

});
