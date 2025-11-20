describe('Login Page', () => {

  beforeEach(() => {
    cy.visit('/login');
  });

  it('should load the login page correctly', () => {
    cy.get('.company-logo').should('be.visible');
    cy.get('h1').should('contain.text', 'APBA SmartPort');
    cy.get('.highlight-text').should('contain.text', 'Manage and coordinate maritime operations seamlessly');
    cy.get('button').contains('Sign In').should('be.visible');
  });

  it('should display all login elements', () => {
    cy.get('.company-logo').should('be.visible');
    cy.get('h1').should('contain.text', 'APBA SmartPort');
    cy.get('.highlight-text').should('contain.text', 'Manage and coordinate maritime operations seamlessly');
    cy.get('button').contains('Sign In').should('be.visible');
  });

  it('should redirect to Auth0 when clicking "Sign In"', () => {
    cy.get('button').contains('Sign In').click();
    cy.url().should('include', 'auth0');
  });

  it('should redirect to Auth0 login page', () => {
    cy.get('button').contains('Sign In').click();
    cy.url().should('include', 'https://dev-vsqhvvmk7orgormc.us.auth0.com/u/login');
  });

  it('should display login page correctly on different screen sizes', () => {
    cy.viewport(320, 480);  // Mobile
    cy.get('h1').should('contain.text', 'APBA SmartPort');

    cy.viewport(1024, 768); // Tablet
    cy.get('h1').should('contain.text', 'APBA SmartPort');

    cy.viewport(1920, 1080); // Desktop
    cy.get('h1').should('contain.text', 'APBA SmartPort');
  });
});
