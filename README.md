# Little Lemon table reservations

A React capstone project for booking a table at Little Lemon, a fictional Mediterranean restaurant in Chicago.

## Run locally

Install Node.js 20.19+ or 22.12+ and npm. Open this folder in VS Code, then run:

```bash
npm ci
npm run dev
```

Open the localhost URL printed by Vite. To build and preview the production version, run:

```bash
npm run build
npm run preview
```

## Test

```bash
npm test
```

The unit suite covers the booking window, Chicago-local dates, reservation conflicts, validation, sold-out dates, and persistence errors. To exercise the form in a browser:

1. Submit with no time selected and verify that the time field receives focus and displays an error.
2. Choose a date and time, set a party size and seating preference, and confirm. Check the reservation details and confirmation heading.
3. Start another reservation or reload. The time you booked should be absent for the same date.
4. Select a Monday or a past date. Check the inline date error. Repeat at a narrow viewport and navigate using the keyboard.

## Booking rules

- Dinner runs Tuesday through Sunday, with bookings from 5:00 to 9:30 PM in Chicago time.
- The form accepts parties of 1 to 8 and dates up to 90 days ahead. Same-day times disappear as they pass.
- Each time slot accepts one demo reservation per browser profile and site origin. The app stores reservations in local storage. Reviewers can use a fresh private window for an empty schedule.

## Project structure

- `src/App.jsx` contains the reservation page, form, and confirmation.
- `src/reservations.js` owns booking rules, formatting, and persistence.
- `src/reservations.test.js` contains the unit tests.
- `src/styles.css` contains the responsive layout and focus styles.

The design is original to this project. The dinner photograph was generated for this demo. Fraunces and DM Sans are bundled through Fontsource.
