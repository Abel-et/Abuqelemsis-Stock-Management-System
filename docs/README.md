# Finot Elyas POS & Accounting System — Technical Documentation Master Index

Welcome to the comprehensive technical and operational documentation repository for **Finot Elyas Religious Merchandise POS & Accounting System** (ፊኖት ኤልያስ የቤተክርስቲያን እቃዎች መሸጫ POS እና የሒሳብ መቆጣጠሪያ).

This documentation suite has been authored to allow software engineers, system architects, and store administrators to maintain, extend, debug, and deploy the application without needing to reverse-engineer source code.

---

## Documentation File Navigation Index

| Document # | Title | Contents & Scope |
| :---: | :--- | :--- |
| [**01**](./01_Project_Overview.md) | **Project Overview** | Business problem, user roles, core goals, and technology choices. |
| [**02**](./02_System_Architecture.md) | **System Architecture** | High-level layer diagrams and sequence workflows. |
| [**03**](./03_Database.md) | **Database Documentation** | SQLite ERD, 13 table schemas, primary/foreign keys, and indexes. |
| [**04**](./04_API_Documentation.md) | **REST API Documentation** | Complete API catalog with request/response examples and status codes. |
| [**05**](./05_Frontend.md) | **Frontend Architecture** | Component tree, pages, navigation, and visual styling tokens. |
| [**06**](./06_Backend.md) | **Backend Architecture** | Express entry point, Moving Average Costing engine, and audit logging. |
| [**07**](./07_Security.md) | **Security & RBAC** | JWT authentication, bcrypt password security, role permissions, and safeguards. |
| [**08**](./08_Deployment.md) | **Configuration & Deployment** | Environment variables, Docker container build, and Cloud Run setup. |
| [**09**](./09_User_Manual.md) | **End-User Manual** | Operational guide for Owner Mathios Elias & Cashier sales staff. |
| [**10**](./10_Developer_Guide.md) | **Developer Guide** | Onboarding guide, local setup, standards, and extending the system. |
| [**11**](./11_Testing.md) | **Testing & QA** | V-Model test suite matrix, automated test execution, and verification. |
| [**12**](./12_Project_Map.md) | **Project Map** | Complete interactive communication map across all modules. |

---

## Quick Reference Commands

```bash
# 1. Start Local Development Server (Express + Vite HMR on http://localhost:3000)
npm run dev

# 2. Run Comprehensive Automated V-Model Test Suite
npm test

# 3. Check TypeScript Compilation
npm run lint

# 4. Production Build & Start
npm run build
npm start
```
