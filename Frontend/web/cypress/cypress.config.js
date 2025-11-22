import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:4200',

    setupNodeEvents(on, config) {
    },
  },
  env: {
    auth0_domain: 'dev-vsqhvvmk7orgormc.us.auth0.com',
    auth0_audience: 'https://apba.api',
    auth0_client_id: '4SArxZsZdYTbBrgSAFFPBx4ykgBmtILx',
    auth0_client_secret: '1UXrrXpXVM4qTzcHdSCGOP-JlKfPWZdtO6Pg4PQGQPWk78v0YtDs9FW2vJjevbAQ',
    auth0_username: 'diogomsgoncalves566@gmail.com',
    auth0_password: 'diogo2005!!!'
  }
});