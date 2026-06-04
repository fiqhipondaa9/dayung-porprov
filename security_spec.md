# Security Specification: Rowing Athlete Registration Portal

This specification defines the strict security posture for the Pekan Olahraga Provinsi X Sulawesi Tengah 2026 Rowing Athlete Registration system.

## Data Invariants
1. An athlete document cannot be created without a valid manager UID (`registeredBy`) matching the authenticated user.
2. Common users (managers) can only read and write athlete profiles they registered.
3. System-level settings/modifications like changing `statusVerifikasi` or `catatanAdmin` are restricted exclusively to authenticated Admin accounts.
4. Only specific administrative email(s) configured in the `admins` collection can execute admin-level database operations.

## The Dirty Dozen Payloads
Below are 12 rogue JSON payloads designed to bypass validations or hijack data:

1. **Privilege Escalation (Admin Spoofing on Create):** A general manager submits a payload with `statusVerifikasi: "Disetujui"` to auto-approve themselves.
2. **Identity Theft (Impersonating Owner):** A registered manager attempts to write an athlete with `registeredBy: "someone_else_uid"`.
3. **Data Pollution (Rogue Extra Keys):** Submit an athlete document with extra top-level untrusted injection states like `isAdmin: true` or `secretClearance: 1`.
4. **Denial of Wallet (Huge Name String):** Submit an athlete payload containing a 2MB binary string in `namaLengkap`.
5. **Denial of Wallet (Huge NIK String):** Submit an athlete payload containing a 100KB string in `nik`.
6. **Self-Authorization (Seeding Admin Collection):** A non-admin user attempts to insert a document inside the `/admins/` collection.
7. **Cross-Tenant List Interception:** A user queries list `/athletes` without restricting `registeredBy == request.auth.uid`, trying to scrape details from other municipalities.
8. **Malicious ID Hijacking (NoSQL Injection):** Attempting to write an athlete with a document ID containing special path traversers (e.g., `../../hack`).
9. **Bypassing Immutable Fields (Update Temporal Fraud):** Attempting to modify `createdAt` during an update.
10. **State Shortcutting on Update:** A user attempts to change their rejected status back to pending while injecting a change in `namaLengkap`.
11. **Rogue Gender/Kabupaten Injection:** Submit a payload with `jenisKelamin: "Alien"` or `asalKabupaten: "Jakarta"`.
12. **Bypassing NIK Structure:** Submit a blank NIK or an extremely short/unstructured string pretending to be a valid NIK.

## Firebase Firestore Rules Draft Validation
We will implement the following Firestore security rules inside `firestore.rules` and verify them.
