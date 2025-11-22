describe('Shipping Agent Lifecycle (Orgs & Reps)', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const orgTaxNumber = `5${Math.floor(10000000 + Math.random() * 90000000)}`;
  const orgName = `Trans Atlantic ${randomSuffix}`;
  const orgCity = 'Lisbon';
  const orgStreet = 'Port Avenue';
  const repCitizenId = `CC_${randomSuffix}`;
  const repName = `Agent Smith ${randomSuffix}`;
  const repNationality = 'Portuguese';
  const updatedRepName = `Agent Neo ${randomSuffix}`;

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Shipping Agent Organization', () => {

    cy.visit('/app/shipping-agents/orgs/create');

    cy.get('[formControlName="taxNumber"]').type(orgTaxNumber);
    cy.get('[formControlName="name"]').type(orgName);

    cy.get('[formControlName="street"]').type(orgStreet);
    cy.get('[formControlName="city"]').type(orgCity);
    cy.get('[formControlName="postalCode"]').type('1000-001');
    cy.get('[formControlName="country"]').type('Portugal');

    // Submeter
    cy.get('button').contains(/Create|Save/i).click();

    cy.url().should('include', '/orgs');
    cy.url().should('not.include', '/create');
  });

  it('2. Should edit the Organization address', () => {
    cy.visit('/app/shipping-agents/orgs/edit');

    cy.get('[formControlName="taxNumber"]').type(orgTaxNumber);

    const newStreet = 'Updated Avenue 55';
    cy.get('[formControlName="street"]').clear().type(newStreet);

    cy.get('button').contains(/Update|Save/i).click();

    cy.contains('Organization updated successfully').should('be.visible');
  });

  it('3. Should find the Organization in the list', () => {
    cy.visit('/app/shipping-agents/orgs');

    cy.get('input').filter((i, el) => {
      return (el.getAttribute('placeholder') || '').toLowerCase().includes('tax');
    }).clear().type(orgTaxNumber);

    cy.get('button').contains(/Fetch|Search/i).click();

    cy.contains(orgName).should('be.visible');
  });

  it('4. Should create a new Representative linked to the Organization', () => {
    cy.visit('/app/shipping-agents/reps/create');

    cy.get('[formControlName="citizenId"]').type(repCitizenId);
    cy.get('[formControlName="name"]').type(repName); // Validador pede 2 palavras
    cy.get('[formControlName="nationality"]').type(repNationality);

    cy.get('[formControlName="scalingDescription"]').type('Standard Access');
    cy.get('[formControlName="scalingStatus"]').type('Active');

    cy.get('[formControlName="org"]').type(orgTaxNumber);

    cy.get('button').contains(/Create|Save/i).click();

    cy.contains('Representative created successfully').should('be.visible');
  });

  it('5. Should find the Representative in the list', () => {
    cy.visit('/app/shipping-agents/reps');

    cy.get('input').filter((i, el) => {
      return (el.getAttribute('placeholder') || '').toLowerCase().includes('citizen');
    }).clear().type(repCitizenId);

    cy.get('button').contains(/Fetch|Search/i).click();

    cy.contains(repName).should('be.visible');
  });

  it('6. Should edit the Representative details', () => {
    cy.visit('/app/shipping-agents/reps/edit');

    cy.get('[formControlName="citizenId"]').type(repCitizenId);

    cy.get('[formControlName="name"]').clear().type(updatedRepName);

    cy.get('button').contains(/Update|Save/i).click();

    cy.contains('Representative updated successfully').should('be.visible');
  });

  it('7. Should delete the Representative', () => {
    cy.visit('/app/shipping-agents/reps/delete');

    cy.get('[formControlName="citizenId"]').type(repCitizenId);

    cy.on('window:confirm', (text) => {
      expect(text).to.contain(repCitizenId);
      return true;
    });

    cy.get('button').contains(/Delete/i).click();

    cy.url().should('include', '/reps');

    cy.contains(updatedRepName).should('not.exist');
  });

  it('8. Should delete the Organization', () => {
    cy.visit('/app/shipping-agents/orgs/delete');

    cy.get('[formControlName="taxNumber"]').type(orgTaxNumber);

    cy.get('button').contains(/Delete/i).click();

    cy.contains('Organization deleted successfully').should('be.visible');
  });

});
