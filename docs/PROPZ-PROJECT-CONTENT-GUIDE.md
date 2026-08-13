# Propz project page — content writer guide

This guide matches the **live project page** and the **admin upload form** (Sections 1–12).  
Use one Google Doc per project, then **Admin → Projects → Edit → Import from Google Doc**.

---

## Quick workflow

1. Copy `docs/PROPZ-GOOGLE-DOC-TEMPLATE-BLANK.txt` into a new Google Doc (File → Make a copy on the [master template](https://docs.google.com/document/d/1zY9i2HgaA1LzHZd9M0qPyZatyvZid1wz0nkczkjHZrg/edit)).
2. Fill every section below (use the Isha HiLife example in `docs/PROPZ-GOOGLE-DOC-TEMPLATE-ISHA-HILIFE-EXAMPLE.txt` as reference).
3. Share the doc: **Anyone with the link can view**.
4. Admin pastes the link → **Import from Google Doc** → review each numbered section in the form → **Save Project**.
5. In admin, manually add: **hero images, gallery, pricing fields, unit floor-plan cards, brochure PDF** (Section 1 & 3 & 13).

---

## What the Google Doc fills vs what admin adds manually

| Live page area | Google Doc | Admin form section | Manual in admin |
|----------------|------------|------------------|-----------------|
| Hero gallery | — | 1 Hero & gallery | Cover image, gallery uploads |
| Quick highlights | — | 2 Highlights | Optional stat overrides |
| Floor plans & pricing | Section copy | 3 Floor plans | Price, RERA, unit cards, floor plan images |
| About | Yes | 4 About | — |
| Why choose | — | *(auto)* | Generated from amenities — no copy needed |
| Amenities | Yes | 5 Amenities | Comma-separated amenity list |
| Location | Yes | 6 Location | Google Maps link (Section 1) |
| Videos | — | 7 Videos | YouTube / Instagram URLs |
| 360° view | — | 8 Virtual tour | 360 image upload |
| Developer | Yes | 9 Developer | Developer name (Section 1) |
| Expert opinion | Yes | 10 Expert | — |
| FAQs | Add-ons only | 11 FAQs | 8 standard FAQs auto-generated on import |
| Similar projects | — | 12 Similar | Auto-picked projects |
| SEO / publish | Slug + meta | 13 SEO | Brochure, approval status |

---

## Bold text (important)

In Google Docs, select words and press **Ctrl/Cmd+B** (Bold).  
On import, bold becomes `**like this**` and shows bold on the live project page.

**Bold these:**
- Prices (`₹1.54 Cr onwards`)
- Configurations (`3 BHK and 4 BHK`)
- Locality / corridor names (`Sarjapur Road`, `Kodathi`)
- Amenity counts (`45+ amenities`)
- FAQ questions (optional — whole question in bold is fine)

Do **not** bold entire paragraphs.

---

## FAQ formats that import correctly

**Preferred (same line):**
```
Where is Mana Dale located? The project is at No. 60, Kodathi Village Road…
```

**Also supported:**
```
Q1. Where is Mana Dale located?
Ans. The project is at No. 60…
```

Section heading can be `FAQs — [Project Name]` or `Add-on FAQs`.

---

## Pricing table tip

Use a Google Docs **table** with columns Configuration | Size (sq ft) | Price.  
Import rebuilds lines like:

`• **3 BHK + 3T** — **1,590 sq ft** — **₹1.54 Cr onwards**`

---

## Google Doc structure (copy exactly)

Use these **heading lines** so import works (bold headings in Google Docs are OK):

### SEO block (top of doc)

```
Slug url generator - [area]/[project-slug]

Meta Title: Buy [configs] at [Project Name] [Area] | Propz Realty

Meta Description: Explore [configs] at [Project Name] in [Area], Bengaluru. Price, floor plans, amenities, location & FAQs. Book a free site visit with Propz Realty.
```

### Section 4 — About

**Heading:** `Project Details of [Project Name] [configs] in [Area] Bangalore`

- Line 1: Short tagline (e.g. `LIVE · CONNECT · GROW`)
- Paragraph 1–3: Main about copy (first 2 paragraphs → main body; rest → extra paragraphs)

### Section 3 — Floor plans (copy only)

**Heading:** `Floor Plans and Pricing`

- Subline: `[Project Name] — [configs] in [Area], Bengaluru`
- Paragraph: Pricing overview, BHK sizes, **bold** prices. (Unit cards & images are added in admin.)

### Section 5 — Amenities

**Heading:** `Amenities & Lifestyle`

- Tagline + 1–2 paragraphs (clubhouse, pool, gym, security).

Also add a **comma-separated amenity list** in admin Section 5 (not in doc).

### Section 6 — Location

**Heading:** `Location & Neighbourhood` (or `Location and Neighbourhood`)

- Hook line + 2 paragraphs (roads, IT parks, schools, commute).

### Section 9 — Developer

**Heading:** `About [Developer Name]`

- 2 paragraphs — background and credibility.

### Section 11 — Add-on FAQs

**Heading:** `Add-on FAQs`

Only **extra** questions (not price / RERA / possession — those 8 are auto-added):

```
Q1. [Question]

Ans. [Answer]
```

### Section 10 — Expert opinion

**Heading:** `Expert Opinion`

- 3–5 sentences — who should buy, what to verify, honest pros/cautions.

---

## Formatting rules

- **Bold** in Google Docs → `**bold**` on the site (use for prices, BHK sizes, developer name).
- Blank line = new paragraph.
- Do not add a separate “Gallery” section — photos go in admin only.
- Do not duplicate FAQ topics already covered by the standard 8 (price, RERA, possession, sizes, amenities, location, developer, booking).

---

## Admin section order (matches live page)

1. Hero & gallery  
2. Quick highlights  
3. Floor plans & pricing  
4. About  
5. Amenities  
6. Location and Neighbourhood  
7. Videos & Instagram  
8. 360° virtual view  
9. Developer profile  
10. Expert opinion  
11. FAQs  
12. Similar projects  
13. SEO & publish  

---

## Files in this repo

| File | Purpose |
|------|---------|
| `PROPZ-GOOGLE-DOC-TEMPLATE-BLANK.txt` | Blank doc body to paste into Google Docs |
| `PROPZ-GOOGLE-DOC-TEMPLATE-ISHA-HILIFE-EXAMPLE.txt` | Filled example |
| `PROPZ-PROJECT-CONTENT-GUIDE.md` | This guide |

---

## After import checklist (admin)

- [ ] Section 1: Cover + gallery images + alt text  
- [ ] Section 1: Location, area, developer, phone  
- [ ] Section 3: Price range, RERA, possession, unit cards + floor plan images  
- [ ] Section 5: Amenity comma list  
- [ ] Section 7–8: Video / 360 URLs if available  
- [ ] Section 13: Brochure PDF, approval status  
- [ ] Preview live project page → Save  
