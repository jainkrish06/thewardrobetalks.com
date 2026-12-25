# Wardrobe Talks — MongoDB Database Schema & Backups

This document covers the database configuration, collections schema designs, indices, backup exports, and seed fallbacks implemented for Wardrobe Talks.

---

## 🗄️ 1. MongoDB Atlas Collections & Schema Models

### A. `products`
* **`id`**: Unique string ID (UUID).
* **`title`**: String. Couture design title.
* **`slug`**: String (Unique, Indexed). URL slug.
* **`description`**: String. Detail specs.
* **`category`**: String (Indexed). E.g. `Women`, `Men`, `Celebrity`.
* **`subcategory`**: String. E.g. `Bridal Lehenga`, `Anarkali`.
* **`fabric`**: String. Material specs.
* **`occasion`**: String.
* **`designerNotes`**: String. Personal quote.
* **`images`**: Array of Strings (Cloudinary CDN URLs). Cover image is at index `0`.
* **`featured`**: Boolean (Indexed). Renders signature tags.
* **`published`**: Boolean (Indexed). Renders on lookbook.
* **`displayOrder`**: Integer. Ordering sort sequence.
* **`createdAt`**: Date (Indexed).
* **`updatedAt`**: Date.
* **`seoTitle`**: String.
* **`seoDescription`**: String.

### B. `inquiries`
* **`id`**: Unique string ID (UUID).
* **`name`**: Client name.
* **`email`**: Client email.
* **`phone`**: Client contact number.
* **`message`**: Details of enquiry.
* **`productId`**: Associated design ID.
* **`productTitle`**: Associated design name.
* **`status`**: String (Indexed). E.g. `NEW`, `CONTACTED`, `IN_PROGRESS`, `CLOSED`.
* **`createdAt`**: Date (Indexed).

### C. `heroSlides`
* **`id`**: Unique string ID (UUID).
* **`kicker`**: Top tagline kicker.
* **`title`**: Slide title text.
* **`subtitle`**: Secondary tagline.
* **`image`**: Background image URL.
* **`ctaLabel`**: Button text.
* **`ctaTarget`**: Navigation target view.
* **`order`**: Integer. Slide sequence.
* **`active`**: Boolean. Display status.
* **`createdAt`**: Date.

### D. `gallery` (Daily Atelier)
* **`id`**: Unique string ID (UUID).
* **`image`**: Image URL.
* **`caption`**: Text caption.
* **`alt`**: Accessibility description.
* **`link`**: Instagram post link.
* **`order`**: Integer. Masonry sequence.
* **`published`**: Boolean. Display status.
* **`createdAt`**: Date.

### E. `settings`
* **`id`**: `'main'` (Single configuration document).
* **`whatsappNumber`**: WhatsApp contact.
* **`whatsappCommunity`**: Group invite link.
* **`instagramUrl`**: Instagram link.
* **`facebookUrl`**: Facebook link.
* **`youtubeUrl`**: YouTube channel link.
* **`inquiryEmail`**: Showroom recipient email.
* **`storeAddress`**: Showroom text address.
* **`storeMapsUrl`**: Showroom Google Maps link.
* **`brandTagline`**: Global website tagline.
* **`heroHeadline`**: Main website cover header.
* **`heroSubtext`**: Subtitle summary under header.

### F. `admins`
* **`id`**: Unique string ID (UUID).
* **`email`**: String (Unique, Indexed).
* **`passwordHash`**: Bcrypt hash.
* **`role`**: E.g. `SUPER_ADMIN`, `CONTENT_MANAGER`, `INQUIRY_MANAGER`.
* **`name`**: Administrator name.
* **`createdAt`**: Date.

---

## 🗂️ 2. Local Development Without MongoDB (`db_backup.json`)

When `MONGO_URL` is not set in development, the app reads and writes `db_backup.json` instead.

In production the database is required. If it cannot be reached, visitors keep seeing the last good pages, and the API answers with an error (503) instead of saving enquiries to a file that the host would throw away.

---

## 💾 3. Seeding & Database Backups

* **Back up**: use the backup feature of MongoDB Atlas, or `mongodump --uri "$MONGO_URL"`.
* **Create the first admin**: `ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/seed-admin.js`
* **First start**: if `db_backup.json` is present, empty collections are filled from it at the first admin sign-in.
