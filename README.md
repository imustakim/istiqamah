# Istiqāmah (استقامة)

**Daily Salah & Habit Companion** — A calm, local-first web application designed to support consistency (*Mudāwamah*) in daily prayers, Sunnah practices, personal habits, and evening reflection.

Built with React 19, TypeScript, Tailwind CSS v4, and `adhan`, Istiqāmah runs client-side in your browser with offline support and zero accounts or cloud user storage.

---

## Why Istiqāmah

- **Worship & Everyday Life in One Journal**: Most tools split your day between a prayer-only app and a secular habit tracker. Istiqāmah anchors your day around the five daily prayers while tracking Quran, Adhkar, Qaza, fasting, evening *Muhasabah*, and everyday habits in one place.
- **Private, Local-First & Open Ownership**: Zero accounts, zero ads, and no cloud database holding sensitive prayer or reflection logs. Prayer times are computed offline on your device, and your full history can be exported anytime as schema-validated JSON or CSV.
- **Installable Anywhere Without Store Lock-In**: Add directly to your iPhone, Android, or desktop Home Screen as an offline-capable PWA—no app-store download, paywall, or subscription gate.
- **Calm, Compassionate Consistency (*Mudāwamah*)**: Designed without streak anxiety, noisy badges, or clutter. Features a low-glare dark mode for Fajr and night use, *Skipped* states, and **Pause Mode** to protect your consistency during exemption, travel, or recovery.
- **Preview Before You Begin**: Opens with sample entries across every view so you can explore the rhythm first, then clear into a clean Daily Salah slate in one tap.

---

## Core Features

### Today (Daily Focus & Salah Timeline)
- **Five Daily Prayers**: Log Fajr, Dhuhr, Asr, Maghrib, and Isha as *Jama'ah*, *On Time*, *Late*, *Missed*, or *Excused*.
- **Daily Habits Checklist**: One-tap check-in across your active habits, category filters, and streak counters.
- **Evening Muhasabah**: Private end-of-day reflection note and heart-state check-in saved alongside your daily log.

### Journal (Monthly Matrix)
- **Interactive Monthly Grid**: Track habits day-by-day across the entire month with *Done* and *Skipped* states (skipped days protect streaks without falsifying totals).
- **Custom Rhythm & Monthly Targets**: Daily, weekday, weekend, or flexible goals (`targetPerMonth`), plus drag-free touch reordering and archiving that preserves full history.

### Salah, Qaza, Fasting & Pause Mode
- **Offline Prayer Times**: Local astronomical calculation via `adhan` supporting 9 calculation methods, Shafi/Hanafi Asr, 22 preset cities, manual coordinates, or opt-in browser geolocation (stored only on your device).
- **Sunnah & Rawatib**: Track Tahajjud, Duha, and the 12 daily Sunnah Rawatib rak'ahs.
- **Make-Up Prayers (Qaza)**: Per-prayer counters for Fajr, Dhuhr, Asr, Maghrib, Isha, and Witr with `-1 Made Up` and activity history.
- **Fasting & Sawm**: Log Sunnah, Qaza, Ramadan, Shawwal (with 6-day progress), and Nafl fasts, with Hijri cues for Mondays, Thursdays, and *Ayyam al-Bid* (13th, 14th, and 15th — excluding Eid and *Ayyam al-Tashriq*).
- **Compassionate Pause Mode**: Pause Salah and spiritual streaks during menstruation, travel, or illness without breaking consistency metrics.

### Reflection (Mudāwamah & Patterns)
- **Monthly Mudāwamah Overview**: Overall completion rate, active streaks, remaining Qaza prayers, and breakdown by category.
- **Salah Consistency & Weekday Rhythm**: Per-prayer breakdown across statuses and strongest/lightest days of the week.
- **52-Week Mudāwamah Heatmap**: Year-round view of daily continuity.

### Offline-First Mobile PWA & Data Portability
- **Installable PWA**: Works offline after initial load with iOS Safari and Android/Chromium Home Screen installation support, dynamic Day/Night status bar colors, and persistent storage requests.
- **Light & Dark Themes**: Daylight Alabaster and low-glare Tahajjud Charcoal themes with subtle, muteable Web Audio confirmation chimes.
- **Full Ownership of Your Data**: Export and restore JSON backups with schema validation, export your journal as RFC-4180 CSV, and get a gentle 30-day backup reminder.
- **Desktop Keyboard Shortcuts**: Press `?` to view navigation and quick-action shortcuts (`1`–`4`, `N`, `D`, `Esc`).

---

## Privacy & Local Storage

- **100% Local User Data**: All habits, prayer logs, Qaza counts, reflections, and location coordinates stay exclusively inside browser `localStorage`.
- **Zero Accounts or Cloud Storage**: No authentication and zero external network calls for prayer calculations (Google Fonts are cached locally by the service worker after initial fetch). Anonymous, cookieless Vercel Web Analytics is enabled for basic aggregate page-view counts when hosted on Vercel.

---

## Getting Started

Prerequisites: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start local development server |
| `npm test` | Run Vitest unit test suite |
| `npm run lint` | Run `oxlint` static analysis |
| `npm run build` | Type-check (`tsc -b`) and create production build + PWA assets in `dist/` |
| `npm run preview` | Preview the production build locally |

---