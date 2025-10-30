# 🌐 Web Frontend — LEI-SEM5-PI-2025-26-3DB-02

This is the **Angular Frontend** for the LEI-SEM5-PI 2025/2026 project developed by the 3DB-02 team.  
It connects to the **APBA Port Management API (Backend in .NET 8)** and serves as the client interface.

---

## ⚙️ Environment Setup

### 1️⃣ Install Node Version Manager (NVM)

If you don’t have **NVM for Windows**, install it using:

```bash
winget install CoreyButler.NVMforWindows
````

After installation, open a new terminal and run:

```bash
nvm install 20.18.0
nvm use 20.18.0
````
💡 This ensures everyone uses the same Node.js version (20.18.0).

Verify your setup:

```bash
node -v
npm -v
````

Expected output:

```bash
v20.18.0
10.x.x
````


### 2️⃣ Install Dependencies

Navigate to the frontend project folder and install required packages:

```bash
cd Frontend/web
npm install
````
The project includes a script (scripts/check-node-version.js)
that automatically verifies you are using Node 20.18.0 before installing.


### 3️⃣ Start the Development Server

To run the Angular development server:

```bash
npm start
````
Then open http://localhost:4200/
in your browser.
The app will auto-reload when you modify any source files.


### 4️⃣ Build for Production

To compile the project for production deployment:

```bash
npm run build
````
The built files will appear in the dist/ directory.


### 5️⃣ Run Tests

Run unit tests:

```bash
npm test
````

Run end-to-end tests (optional):

```bash
npm run e2e
````
⚠️ To use end-to-end tests, install a testing tool (like Cypress or Protractor).


### 🧠 Developer Notes

- Node version fixed in .nvmrc → 20.18.0
- Version checking script located at scripts/check-node-version.js
- Angular CLI version: 18.2.21
- To update Angular CLI:
```bash
npx @angular/cli@18 update @angular/core @angular/cli
````
