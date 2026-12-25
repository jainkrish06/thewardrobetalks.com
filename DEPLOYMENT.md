# Wardrobe Talks — Production Deployment Guide

This document explains how to deploy the customer lookbook website and the admin dashboard to production hosts like Vercel or Netlify, configure subdomains, and map DNS records.

---

## ☁️ Next.js Standalone Deployment (Recommended)

The live website and admin run on Hostinger (see section C). The API runs on Netlify in the project `wardrobe-talks-couture` (`apps/web`), and both sites depend on it. The Netlify project `wardrobe-talks-admin` is a spare copy of the admin. Dependencies are installed with npm from `package-lock.json`.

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
* Admin changes show on the Hostinger website straight away: the API project asks the website to refresh its pages (`apps/web/lib/refresh.js`). If that message fails, they show within a few minutes.
* The admin's folder is inside the website's folder on Hostinger, so check both addresses after deploying either one.
* Because of that, any visit to `wardrobetalks.in/admin/...` could start the admin on the main address and replace the website with the admin login. Rules at the end of two files on the server prevent it: `public_html/.htaccess` and `public_html/admin/.htaccess` send such visits to `https://admin.wardrobetalks.in/`. Keep them. If the main address ever shows the admin login, check that the rules are still there, then deploy the website again (restarting the app is not enough):

  ```apache
  RewriteEngine On
  RewriteCond %{HTTP_HOST} ^(www\.)?wardrobetalks\.in$ [NC]
  # public_html/.htaccess:
  RewriteRule ^/?admin(/.*)?$ https://admin.wardrobetalks.in/ [R=302,L]
  # public_html/admin/.htaccess (use this line instead):
  RewriteRule .* https://admin.wardrobetalks.in/ [R=302,L]
  ```

---

## 🛠 DNS Records Mapping Configuration

The records are managed in Hostinger (hPanel → Domains → wardrobetalks.in → DNS). The live values are:

| Type | Name | Value | TTL | Purpose |
|---|---|---|---|---|
| ALIAS | `@` | `wardrobetalks.in.cdn.hstgr.net` | 300 | Website |
| CNAME | `www` | `www.wardrobetalks.in.cdn.hstgr.net` | 300 | Forwards to the website |
| CNAME | `admin` | `admin.wardrobetalks.in.cdn.hstgr.net` | 300 | Admin dashboard |

The MX, SPF, DKIM and DMARC records belong to Hostinger email. Leave them as they are.

To go back to Netlify: replace the `@` record with an A record `75.2.60.5`, point `www` to `wardrobe-talks-couture.netlify.app` and `admin` to `wardrobe-talks-admin.netlify.app`.

---

## ⚡ Caching

* On Hostinger, pages are built ahead of time and refreshed in the background about once a minute.
* On Netlify, pages are refreshed at most every 5 minutes.
* Saving a product, slide, gallery item, journal post or setting in the admin refreshes the pages on both straight away.
