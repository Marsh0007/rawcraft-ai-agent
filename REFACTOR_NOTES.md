# Frontend Refactor Notes

## What changed

- Reduced `frontend/js/app.js` from 1,116 lines to a small application
  coordinator.
- Moved lead and outreach HTTP requests into `js/api/`.
- Moved table and statistics rendering into `js/components/`.
- Moved each dialog into its own module under `js/dialogs/`.
- Moved shared escaping, formatting, URL, date, clipboard, and error helpers
  into `js/utils/`.
- Split the 681-line stylesheet into focused CSS files while retaining
  `style.css` as the single entry point.
- Removed the duplicated Lead Details function block.
- Removed virtual-environment and Python cache files from the clean package.
- Added `.gitignore` and setup documentation.

## Preserved behavior

- Create, edit, delete, search, and filter leads
- Dashboard statistics
- Lead details dialog
- AI outreach generation in English, German, and Indonesian
- Saved outreach history
- Copy generated and historical messages
- Existing SQLite data
