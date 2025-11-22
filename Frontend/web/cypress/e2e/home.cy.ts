describe('Home Page (Dashboard)', () => {

  beforeEach(() => {
    cy.login();
    cy.visit('/home');
  });

  it('should load the home page elements', () => {
    cy.get('img[src*="port.png"]').should('be.visible');
  });

  describe('Announcements Grid', () => {
    it('should display all 4 functionality cards', () => {
      const cards = ['Docks', 'Storage Areas', 'Resources', 'Operational Staff'];

      cards.forEach(card => {
        cy.contains(card).should('be.visible');
      });
    });

    it('should display "Updated" badge on Docks card', () => {
      cy.contains('Docks')
        .parents('.announcement-card')
        .find('span')
        .should('contain', 'Updated');
    });

    it('should navigate to Docks app when clicking Docks card', () => {
      cy.contains('Docks').click();
      cy.url().should('include', '/app/docks');
    });

    it('should navigate to Storage Areas when clicking Storage card', () => {
      cy.visit('/home');
      cy.contains('Storage Areas').click();
      cy.url().should('include', '/app/storage-areas');
    });
  });

  describe('Team Members Section', () => {
    const team = [
      'Diogo Gonçalves',
      'Daniel Novo',
      'Rui Cordeiro',
      'Paulo Mendes',
      'Tomás Coutinho'
    ];

    it('should verify team members visibility', () => {
      team.forEach(member => {
        cy.contains(member).should('be.visible');
      });
    });

    it('should verify specific roles', () => {
      cy.contains('Project Leader • Backend').should('be.visible');
      cy.contains('Integration • UX').should('be.visible');
    });
  });

  it('should be responsive on mobile view', () => {
    cy.viewport('iphone-x');
    cy.contains('Docks').should('be.visible');
    cy.contains('Diogo Gonçalves').should('be.visible');
  });
});
