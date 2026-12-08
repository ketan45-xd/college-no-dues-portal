# University ERP & Student Clearance Suite

An enterprise-grade **College No-Dues, Leave NOC & Student Clearance ERP** built with **React**, **TypeScript**, **Tailwind CSS**, **Lucide React**, and **Firebase** (Authentication + Cloud Firestore with Row-Level Security & Append-Only Audit Logs).

## Key Modules

1. **Flagship SaaS UI & Live Demo Controls**
   - Split-screen login page with deep midnight-indigo hero, live status preview card, 3-step workflow, and 8 one-click **Quick Demo Access** role pills (`Student`, `Library`, `Accounts`, `Lab`, `GFM`, `Class Teacher`, `HOD`, `Super Admin`).
   - Sticky top command bar with pulsing **Live Cloud Sync** indicator, active role badge, **My Official Profile** button, and 1-click **Quick Switch Role** menu.
   - Executive Student Dashboard with copyable Clearance ID chip, animated milestone stepper, color-coded cards, and double-bordered **QR-Verified Printable Certificate** with official seal & signature table.

2. **Staff & Department Master + Read-Only Official Profile**
   - **Staff & Department Master** tab (`staff_master` Firestore collection) for **HOD** and **Super Admin (Principal/Registrar)** to provision faculty/admin accounts and toggle `Active` / `Suspended` status.
   - **My Official Profile** read-only locked modal for all logged-in users showing verified identity details.

3. **Tamper-Proof Audit Trail (`audit_logs`)**
   - Every creation, approval, rejection, proof upload/re-request, and staff provisioning event appends an immutable record to `audit_logs`.
   - **Live Audit Log** timeline drawer on every request card + master **System Audit Log** table with search, action filter, and CSV export in HOD / Super Admin views.

4. **Smart Routing, High-Volume Sorting, Excel Export, Proof Upload & RLS**
   - **Request Type** toggle: `No-Dues Clearance` vs `Official Leave / Attendance NOC` (auto-routes to GFM & Class Teacher), plus custom department checkboxes (`targetDepartments`).
   - Admin toolbar with status filter tabs + live counts, search by Name/Roll/Email, 4-mode Sort dropdown, **Seed 15 Demo Students**, **Export to Excel (.csv)**, and **Send Reminder Email** modal (`mailto:`, Gmail Web, Copy Text).
   - **Proof Upload Modal** on Re-request (compressed Base64 receipt upload + Transaction ID + 1-click **Use Sample Paid Receipt**) and **View Uploaded Receipt** viewer for admins.
   - Strict **Row-Level Security (RLS)** in `firestore.rules` with append-only `audit_logs`.

## Getting Started

1. **Install Node.js (LTS)** if not already installed:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
2. **Install dependencies & run locally**:
   ```powershell
   npm install
   npm run dev
   ```
3. **Connect Firebase** (optional for local demo, required for live cloud sync):
   - Paste your Firebase Web App config keys into `src/firebase.ts`.
   - Enable **Email/Password** in **Firebase Console -> Authentication -> Sign-in method**.
   - Create a **Cloud Firestore** database and deploy `firestore.rules` (`firebase deploy --only firestore:rules`).
