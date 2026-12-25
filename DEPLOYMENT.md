# Wardrobe Talks — Production Deployment Guide

This document explains how to deploy the customer lookbook website and the admin dashboard to production hosts like Vercel or Netlify, configure subdomains, and map DNS records.

---

## ☁️ Next.js Standalone Deployment (Recommended)

The live sites run on Netlify: `wardrobe-talks-couture` (storefront and API, `apps/web`) and `wardrobe-talks-admin` (dashboard, `apps/admin`). Dependencies are installed with npm from `package-lock.json`.

### A. Customer Website + API Backend (`wardrobetalks.in` / `api.wardrobetalks.in`)

The customer-facing website and backend API routes reside inside `apps/web`.

1. **Deploy to Vercel/Netlify**:
   - Create a new project in your deployment hosting service.
   - Point to your GitHub repository.
   - Under **Project Settings**:
     - Set **Root Directory** to `apps/web`.
     - Build Command: `next build` (or default).
     - Output Directory: `.next`.
   - Set all **Environment Variables** (see Environment Variables list).
   - Trigger the deployment.

2. **Domain Settings**:
   - In Vercel/Netlify domains tab, add:
     - `wardrobetalks.in` (Client Website)
     - `api.wardrobetalks.in` (API Host - redirects queries to backend routes)

---

### B. Admin Dashboard Panel (`admin.wardrobetalks.in`)

The administrative dashboard resides inside `apps/admin`.

1. **Deploy to Vercel/Netlify**:
   - Create a second separate project in your hosting service.
   - Point to the same GitHub repository.
   - Under **Project Settings**:
     - Set **Root Directory** to `apps/admin`.
     - Build Command: `next build`.
     - Output Directory: `.next`.
   - Set all **Environment Variables** (see Environment Variables list).
   - Trigger the deployment.

2. **Domain Settings**:
   - In your dashboard project domain tab, add:
     - `admin.wardrobetalks.in`

---

### C. Running the sites on Hostinger

Hostinger can run both apps as Node.js web apps (Node 22, Next.js), while the API project stays on Netlify.

* **Website:** add one variable, `NEXT_PUBLIC_SHARED_API=https://wardrobe-talks-couture.netlify.app`, then deploy `apps/web`. The website then needs no database or image passwords: it reads content from the API project and sends enquiries to it. The variable is used while building, so build again after changing it.
* **Admin:** needs no variables. It always calls the API project.
* The Netlify project `wardrobe-talks-couture` must stay running, because both sites depend on it. Never set `NEXT_PUBLIC_SHARED_API` there.
* Admin changes show on the Hostinger website within a minute or two.
* The admin's folder is inside the website's folder on Hostinger, so check the admin after deploying the website.

---

## 🛠 DNS Records Mapping Configuration

Log in to your Domain Registrar dashboard (e.g. GoDaddy, Namecheap) and configure:

| Type | Name | Value | TTL | Purpose |
|---|---|---|---|---|
| A | `@` | Vercel/Netlify IP (e.g. `76.76.21.21` for Vercel) | Default | Points base domain to client site |
| CNAME | `www` | `cname.vercel-dns.com.` | Default | Points www subdomain to client site |
| CNAME | `api` | `cname.vercel-dns.com.` | Default | Maps API endpoint calls to Web backend |
| CNAME | `admin` | `cname.vercel-dns.com.` | Default | Maps Admin dashboard subdomain |

---

## ⚡ Caching

* Public pages are built ahead of time and refreshed in the background at most every 5 minutes.
* Saving a product, slide, gallery item, journal post or setting in the admin refreshes the public pages straight away.
