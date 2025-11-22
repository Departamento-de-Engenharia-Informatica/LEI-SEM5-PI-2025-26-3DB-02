// ***********************************************
// This example namespace declaration will help
// with Intellisense and code completion in your
// IDE or Text Editor.
// ***********************************************
// declare namespace Cypress {
//   interface Chainable<Subject = any> {
//     customCommand(param: any): typeof customCommand;
//   }
// }
//
// function customCommand(param: any): void {
//   console.warn(param);
// }
//
// NOTE: You can use it like so:
// Cypress.Commands.add('customCommand', customCommand);
//
// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add("login", (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add("drag", { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add("dismiss", { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite("visit", (originalFn, url, options) => { ... })

Cypress.Commands.add('login', () => {

  cy.request({
    method: 'POST',
    url: `https://${Cypress.env('auth0_domain')}/oauth/token`,
    body: {
      grant_type: 'password',
      username: Cypress.env('auth0_username'),
      password: Cypress.env('auth0_password'),
      audience: Cypress.env('auth0_audience'),
      scope: 'openid profile email',
      client_id: Cypress.env('auth0_client_id'),
      client_secret: Cypress.env('auth0_client_secret'),
    },
  }).then(({ body }) => {
    const { access_token, expires_in, id_token } = body;
    const payloadBase64Url = id_token.split('.')[1];
    const payloadBase64 = payloadBase64Url.replace(/-/g, '+').replace(/_/g, '/');
    const decodedJson = JSON.parse(window.atob(payloadBase64));

    const auth0State = {
      body: {
        client_id: Cypress.env('auth0_client_id'),
        access_token,
        id_token,
        scope: 'openid profile email',
        expires_in,
        token_type: 'Bearer',
        decodedToken: {
          user: decodedJson,
        },
      },
    };

    const key = `@@auth0spajs@@::${Cypress.env('auth0_client_id')}::${Cypress.env('auth0_audience')}::openid profile email`;

    window.localStorage.setItem(key, JSON.stringify(auth0State));
  });
});

declare namespace Cypress {
  interface Chainable {
    login(): Chainable<void>;
  }
}
