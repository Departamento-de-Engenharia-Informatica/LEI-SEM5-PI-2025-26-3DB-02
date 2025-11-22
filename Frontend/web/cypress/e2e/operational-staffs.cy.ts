describe('Operational Staff Lifecycle', () => {

  const randomSuffix = Math.floor(Math.random() * 10000);
  const staffId = `STAFF_${randomSuffix}`;
  const staffFirstName = 'John';
  const staffLastName = `Doe${randomSuffix}`;
  const staffEmail = `john.doe.${randomSuffix}@test.com`;
  const updatedEmail = `updated.${randomSuffix}@test.com`;
  const qualificationId = 'QUAL_001';

  beforeEach(() => {
    cy.login();
  });

  it('1. Should create a new Operational Staff', () => {
    cy.visit('/app/operational-staff/create');

    cy.get('[formControlName="id"]').type(staffId);
    cy.get('[formControlName="firstName"]').type(staffFirstName);
    cy.get('[formControlName="lastName"]').type(staffLastName);
    cy.get('[formControlName="email"]').type(staffEmail);
    cy.get('[formControlName="phoneNumber"]').type('910000000');

    cy.get('[formControlName="availability"]').then($el => {
      if ($el.is('select')) cy.wrap($el).select('Active');
    });
    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Create|Submit/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Staff created/i);
    });
    cy.contains('Staff successfully created').should('be.visible');
  });

  it('2. Should list and search the Staff member', () => {
    cy.visit('/app/operational-staff');

    cy.contains(/Load All|List All/i).click();
    cy.get('.loading-spinner').should('not.exist');
    cy.contains(staffId).should('be.visible');

    cy.get('input[placeholder*="Name"], .search-name-input input').clear().type(staffFirstName);
    cy.get('button').contains(/Search/i).click();

    cy.contains(staffId).should('be.visible');
    cy.contains(staffEmail).should('be.visible');

    cy.get('input[placeholder*="ID"], .fetch-id-input input').clear().type(staffId);
    cy.get('button').contains(/Fetch/i).click();
    cy.contains(staffLastName).should('be.visible');
  });

  it('3. Should update contact info', () => {
    cy.visit('/app/operational-staff/edit-contact');

    cy.get('[formControlName="id"]').type(staffId);
    cy.get('[formControlName="email"]').clear().type(updatedEmail);

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Update|Save/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Contact updated/i);
    });

    cy.url().should('include', '/app/operational-staff');
  });

  it('4. Should add and remove qualifications', () => {
    cy.visit('/app/operational-staff/qualifications');

    cy.get('[formControlName="id"]').type(staffId);
    cy.get('[formControlName="qualificationId"]').type(qualificationId);

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Add/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Qualification added/i);
    });

    cy.contains('Qualification successfully added').should('be.visible');

    stub.reset();

    cy.get('[formControlName="id"]').should('have.value', staffId);
    cy.get('[formControlName="qualificationId"]').type(qualificationId);

    cy.get('button').contains(/Remove/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Qualification removed/i);
    });
  });

  it('5. Should change availability to Unavailable and back to Active', () => {
    cy.visit('/app/operational-staff/availability');

    cy.get('[formControlName="id"]').type(staffId);

    cy.get('[formControlName="availability"]').select('Unavailable');

    cy.get('[formControlName="windowStart"]').type('2025-10-01T09:00');
    cy.get('[formControlName="windowEnd"]').type('2025-10-01T18:00');
    cy.get('[formControlName="windowReason"]').type('Medical Appointment');
    cy.get('[formControlName="windowKind"]').select('Leave');

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Update|Save|Submit/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Availability successfully updated/i);
    });

    stub.reset();
    cy.visit('/app/operational-staff/availability');
    cy.get('[formControlName="id"]').type(staffId);
    cy.get('[formControlName="availability"]').select('Active');

    cy.get('button').contains(/Update|Save|Submit/i).click();
  });

  it('6. Should add and remove shifts', () => {
    cy.visit('/app/operational-staff/shifts');

    cy.get('[formControlName="id"]').type(staffId);
    cy.get('[formControlName="start"]').type('2025-11-01T08:00');
    cy.get('[formControlName="end"]').type('2025-11-01T16:00');
    cy.get('[formControlName="recurrence"]').select('None');

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Add Shift/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Shift added/i);
    });

    cy.on('window:confirm', () => true);

    stub.reset();

    cy.get('[formControlName="start"]').should('have.value', '2025-11-01T08:00');

    cy.get('button').contains(/Remove Shift/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Shift removed/i);
    });
  });

  it('7. Should deactivate and reactivate the staff member', () => {
    cy.visit('/app/operational-staff/activate');

    cy.get('[formControlName="id"]').type(staffId);

    const stub = cy.stub();
    cy.on('window:alert', stub);

    cy.get('button').contains(/Deactivate/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Staff successfully deactivated/i);
    });

    stub.reset();

    cy.get('button').contains(/^Activate/i).click().then(() => {
      expect(stub.getCall(0)).to.be.calledWithMatch(/Staff successfully activated/i);
    });
  });

});
