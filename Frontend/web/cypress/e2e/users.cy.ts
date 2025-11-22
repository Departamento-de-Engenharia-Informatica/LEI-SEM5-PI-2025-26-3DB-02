describe('User Lifecycle', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const userEmail = `cypress.user.${randomSuffix}@example.com`;
  const userName = `Cypress User ${randomSuffix}`;
  let createdUserId = '';

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new User successfully', () => {
    cy.intercept('POST', '**/users').as('createUserRequest');

    cy.visit('/app/users/create');

    cy.get('[formControlName="email"]').type(userEmail);
    cy.get('[formControlName="username"]').type(userName);

    cy.contains('PortAuthorityOfficer').click();

    cy.get('[formControlName="deactivationReason"]').type('Initial creation active');

    cy.get('button').contains(/Create|Submit|Save/i).click();

    cy.wait('@createUserRequest').then((interception) => {
      expect(interception.response?.statusCode).to.eq(201).of.eq(200);
      createdUserId = interception.response?.body?.id || interception.response?.body?.email;
      cy.log(`User Created with ID: ${createdUserId}`);
    });

    cy.contains('User created successfully!').should('be.visible');
    cy.get('[formControlName="email"]').should('have.value', '');
  });

  it('2. Should find the created User in the list', () => {
    expect(createdUserId).to.not.be.empty;

    cy.visit('/app/users');

    cy.contains(/Load All|List All/i).click();
    cy.get('.loading-spinner').should('not.exist');

    cy.contains(userEmail).should('be.visible');

    cy.get('input[placeholder*="id"], .search-id-input input').clear().type(createdUserId);

    cy.get('button').contains(/Fetch|Search/i).click();
    cy.contains(userName).should('be.visible');
  });

  it('3. Should edit user roles and status', () => {
    expect(createdUserId).to.not.be.empty;

    cy.visit('/app/users/edit');

    cy.get('[formControlName="id"]').type(createdUserId);
    cy.get('button').contains(/Fetch|Find/i).click();

    cy.get('.loading-spinner').should('not.exist');

    cy.contains(userEmail).should('be.visible');

    cy.contains('Administrator').click();

    cy.get('button').contains(/Replace Roles/i).click();
    cy.contains('Roles replaced successfully').should('be.visible');

    cy.get('[formControlName="role"]').type('LogisticsOperator');
    cy.get('button').contains(/Add Role/i).click();
    cy.contains('Role added successfully').should('be.visible');

    cy.get('[formControlName="reason"]').type('E2E Test Deactivation');
    cy.get('button').contains(/Deactivate/i).click();
    cy.contains('User deactivated successfully').should('be.visible');

    cy.get('button').contains(/^Activate/i).click();
    cy.contains('User activated successfully').should('be.visible');
  });

});
