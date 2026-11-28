# VendorBridge 🌉
> **From Vendor Development to Actual Procurement.**

VendorBridge is an enterprise digital platform that bridges the operational gap between vendor development programmes (VDPs), MSME supplier readiness, institutional buyer discovery, and post-programme procurement outcome tracking.

---

## 🚀 Key Value Proposition

- **Complementary Ecosystem Positioning**: VendorBridge complements existing government portals (GeM, Udyam Registration, MSME Sambandh, NSIC, MSME Samadhaan) by focusing on pre-tender supplier readiness, structured capability matching, and post-programme follow-up.
- **Connected Procurement Lifecycle**:
$$\text{PROGRAMME} \longrightarrow \text{SUPPLIER PROFILE} \longrightarrow \text{READINESS ACTION} \longrightarrow \text{BUYER REQUIREMENT} \longrightarrow \text{SUPPLIER MATCH} \longrightarrow \text{INTRODUCTION} \longrightarrow \text{PROCUREMENT FOLLOW-UP} \longrightarrow \text{OUTCOME}$$

---

## 🏛️ Three Distinct Role-Based Workspaces

VendorBridge provides **three completely separate operational workspaces**, each with its own visual identity, navigation hierarchy, color palette, and permission level:

### 1. 🏬 MSME – MY VENDOR JOURNEY
- **Theme**: Forest Green, Emerald, Sage, Warm Ivory, Copper.
- **Target User**: MSME business owners & suppliers.
- **Key Features**:
  - **My Business Profile**: Catalogue products, technical specifications, manufacturing capacity, delivery locations, and private compliance document vault.
  - **Readiness Checklist**: Dynamic requirement-specific checklist (*Product: Complete*, *Capacity: Complete*, *Quality Cert: Missing → Complete missing info*).
  - **Buyer Opportunities**: Matched buyer RFQs & **Live Public Opportunities** feed (GeM All Bids, CPPP, MSME Sambandh, OGD India exports).
  - **My Progress**: 7-stage Vendor Journey Timeline & assigned industrial mentorship tasks.

### 2. 🏢 BUYER – SUPPLIER DISCOVERY DESK
- **Theme**: Graphite, Cobalt Blue, Steel Blue, Cyan, Restrained Orange.
- **Target User**: Institutional procurement teams & corporate buyers.
- **Key Features**:
  - **Create Procurement Requirement**: Form to draft, publish, edit, close, and reopen requirements.
  - **Supplier Discovery & Comparison**: Multi-filter comparison table displaying capability scores ($30\% P + 25\% C + 20\% D + 10\% L + 15\% T$), mandatory certificate checks, and permissioned document unlock controls.
  - **Introduction Tracker**: Communication messaging threads, discussion status tracking, and 6-dimension supplier feedback.

### 3. 🏛️ PROGRAMME MANAGER – VDP COMMAND CENTRE
- **Theme**: Charcoal, Muted Plum, Burgundy, Bronze, Warm Cream.
- **Target User**: VDP organisers & programme directorates.
- **Key Features**:
  - **Programme & Cohort Management**: VDP programme creation, participant rosters, and session attendance tracking.
  - **Follow-up Action Management**: Task assignment queue for overdue supplier readiness steps with evidence review.
  - **Procurement Outcome Tracker**: 14-stage procurement pipeline oversight, evidence verification tiers (*Supplier Reported*, *Buyer Confirmed*, *Document Verified*), and CSV/PDF report exports.

---

## 📐 Transparent Matching Formula

VendorBridge uses an explainable weighted capability score:

$$M = 0.30P + 0.25C + 0.20D + 0.10L + 0.15T$$

- $P$: Product Technical Compatibility ($30\%$)
- $C$: Monthly Production Capacity ($25\%$)
- $D$: Verified Compliance Documentation ($20\%$)
- $L$: Geographic Location Suitability ($10\%$)
- $T$: Delivery Capability & Lead Time ($15\%$)

> **Mandatory Requirement Gate**: A high capability score **never** overrides a failed mandatory condition. Missing required certificates flag the result with *"Mandatory requirement missing - [condition]"*.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS, Lucide Icons, Recharts.
- **Backend**: Node.js, Express, TypeScript, SQLite (WAL mode) / Supabase PostgreSQL, Crypto Session Hashing.
- **Security**: Server-side Bearer token session validation, Role-Based Access Control (RBAC), private document disk vault.

---

## ⚡ Quick Start & Installation

```bash
# 1. Clone repository
git clone https://github.com/vedantuj-lab/VendorBridge.git
cd VendorBridge

# 2. Install dependencies
npm install --legacy-peer-deps

# 3. Build production bundle
npm run build

# 4. Start development server (API + Vite on http://localhost:3000)
npm run dev
```

---

## 🔑 One-Click Demo Accounts

On the Sign In page (`http://localhost:3000/login`), click **"Launch Demo Workspace"** to log in instantly into any of the 3 roles:

- **Demo MSME**: `msme.demo@vendorbridge.demo`
- **Demo Buyer**: `buyer.demo@vendorbridge.demo`
- **Demo Admin**: `admin.demo@vendorbridge.demo`

*(Changes made in demo mode persist in the database with a "Reset Demo Data" option in the header).*

---

## 📜 License & Governance

VendorBridge is built for institutional MSME vendor development and procurement follow-through. © 2026 VendorBridge Enterprise Platform.
