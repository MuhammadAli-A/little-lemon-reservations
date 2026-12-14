import { useEffect, useRef, useState } from 'react';
import {
  availableTimes, bookingWindow, formatDate, formatTime, initialBooking, OCCASIONS,
  readReservations, saveBooking, SEATING, STORAGE_KEY, validateBooking,
} from './reservations.js';

function LemonMark() {
  return <span className="lemon-mark" aria-hidden="true"><i /></span>;
}

function Brand({ footer = false }) {
  return (
    <a className={footer ? 'brand brand-footer' : 'brand'} href="#top">
      <LemonMark />
      <span>Little Lemon</span>
    </a>
  );
}

function Field({ id, label, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

function fieldStatus(errors, name) {
  return { 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-error` : undefined };
}

function ReservationForm({ booking, change, submit, times, dateLimits, errors, panelRef, saving }) {
  return (
    <form noValidate onSubmit={submit} aria-labelledby="form-title" className="reservation-form">
      {errors.general && <p role="alert" className="notice">{errors.general}</p>}
      <div className="form-grid">
        <Field id="date" label="Date" error={errors.date}>
          <input {...fieldStatus(errors, 'date')} required id="date" name="date" type="date"
            min={dateLimits.min} max={dateLimits.max} value={booking.date} onChange={change} />
        </Field>
        <Field id="time" label="Time" error={errors.time}>
          <select {...fieldStatus(errors, 'time')} required disabled={times.length === 0} id="time" name="time"
            value={times.includes(booking.time) ? booking.time : ''} onChange={change}>
            <option value="">{times.length ? 'Select a time' : 'No times available'}</option>
            {times.map((time) => <option key={time} value={time}>{formatTime(time)}</option>)}
          </select>
        </Field>
        <Field id="guests" label="Guests" error={errors.guests}>
          <select {...fieldStatus(errors, 'guests')} required id="guests" name="guests" value={booking.guests} onChange={change}>
            {Array.from({ length: 8 }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>{count} {count === 1 ? 'guest' : 'guests'}</option>
            ))}
          </select>
        </Field>
        <Field id="occasion" label={<>Occasion <small>Optional</small></>} error={errors.occasion}>
          <select {...fieldStatus(errors, 'occasion')} id="occasion" name="occasion" value={booking.occasion} onChange={change}>
            <option value="">No special occasion</option>
            {OCCASIONS.map((occasion) => <option key={occasion}>{occasion}</option>)}
          </select>
        </Field>
      </div>
      <fieldset className="seating">
        <legend>Seating preference</legend>
        <div className="seating-options">
          {SEATING.map((option) => (
            <label key={option}>
              <input {...fieldStatus(errors, 'seating')} required type="radio" name="seating"
                value={option} checked={booking.seating === option} onChange={change} />
              {option}
            </label>
          ))}
        </div>
        {errors.seating && <p className="field-error" id="seating-error">{errors.seating}</p>}
      </fieldset>
      <button ref={panelRef} className="button submit" type="submit" disabled={saving}>
        {saving ? 'Saving reservation…' : 'Confirm reservation'} <span aria-hidden="true">→</span>
      </button>
      <p className="form-footnote">Demo reservations are saved in this browser.</p>
    </form>
  );
}

function Confirmation({ booking, restart, headingRef }) {
  return (
    <div className="confirmation">
      <span className="check" aria-hidden="true">✓</span>
      <h2 tabIndex="-1" ref={headingRef} id="confirmation-title">Reservation confirmed</h2>
      <p>Your demo table at Little Lemon is reserved.</p>
      <dl>
        <div><dt>Date</dt><dd>{formatDate(booking.date)}</dd></div>
        <div><dt>Time</dt><dd>{formatTime(booking.time)} Chicago time</dd></div>
        <div><dt>Guests</dt><dd>{booking.guests}</dd></div>
        <div><dt>Seating</dt><dd>{booking.seating}</dd></div>
        {booking.occasion && <div><dt>Occasion</dt><dd>{booking.occasion}</dd></div>}
      </dl>
      <button className="button" type="button" onClick={restart}>Make another reservation</button>
    </div>
  );
}

function VisitInfo() {
  return (
    <aside id="visit" className="visit" aria-labelledby="visit-title">
      <LemonMark />
      <h2 id="visit-title">Plan your visit</h2>
      <dl>
        <div><dt>Dinner service</dt><dd>Tuesday–Sunday<br />5:00–10:00 PM, Chicago time</dd></div>
        <div><dt>Location</dt><dd>Chicago, Illinois</dd></div>
        <div><dt>Table size</dt><dd>1–8 guests</dd></div>
      </dl>
      <p>Last seating is at 9:30 PM.</p>
    </aside>
  );
}

function getReservations() {
  try {
    return readReservations(localStorage);
  } catch {
    return [];
  }
}

export default function App() {
  const [reservations, setReservations] = useState(getReservations);
  const [booking, setBooking] = useState(() => initialBooking(reservations));
  const [submitted, setSubmitted] = useState(null);
  const [errors, setErrors] = useState({});
  const [dateEdited, setDateEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const confirmationHeading = useRef(null);
  const formHeading = useRef(null);
  const submitButton = useRef(null);
  const focusAfterRender = useRef(null);
  const times = availableTimes(booking.date, reservations, now);
  const visibleErrors = dateEdited
    ? { ...errors, date: validateBooking(booking, reservations, now).date || errors.date }
    : errors;

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    const updateReservations = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) setReservations(getReservations());
    };
    const timer = window.setInterval(updateClock, 20_000);
    window.addEventListener('focus', updateClock);
    window.addEventListener('storage', updateReservations);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', updateClock);
      window.removeEventListener('storage', updateReservations);
    };
  }, []);

  useEffect(() => {
    if (submitted) confirmationHeading.current?.focus();
  }, [submitted]);

  useEffect(() => {
    if (focusAfterRender.current) {
      const target = focusAfterRender.current;
      focusAfterRender.current = null;
      if (target === 'form') formHeading.current?.focus();
      else if (target === 'seating') document.querySelector('input[name="seating"]')?.focus();
      else (document.getElementById(target) ?? submitButton.current)?.focus();
    }
  });

  function change(event) {
    const { name, value } = event.target;
    setBooking((current) => ({ ...current, [name]: value, ...(name === 'date' ? { time: '' } : {}) }));
    setErrors((current) => ({ ...current, [name]: undefined, general: undefined, ...(name === 'date' ? { time: undefined } : {}) }));
    if (name === 'date') setDateEdited(true);
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      // Serialize submissions from tabs that share this browser storage when Web Locks is available.
      const persist = () => saveBooking(booking, localStorage);
      const result = navigator.locks
        ? await navigator.locks.request(STORAGE_KEY, persist)
        : persist();
      setNow(new Date());
      setReservations(result.reservations);
      if (result.errors) {
        focusAfterRender.current = Object.keys(result.errors)[0];
        setErrors(result.errors);
      } else {
        setErrors({});
        setSubmitted(booking);
      }
    } catch {
      setErrors({ general: 'Your reservation could not be saved. Allow site storage in your browser and try again.' });
    } finally {
      setSaving(false);
    }
  }

  function restart() {
    focusAfterRender.current = 'form';
    setBooking(initialBooking(reservations));
    setErrors({});
    setDateEdited(false);
    setSubmitted(null);
  }

  return (
    <div id="top">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="header">
        <div className="frame header-inner">
          <Brand />
          <nav aria-label="Main navigation">
            <a className="nav-current" href="#reservation">Reservations</a>
            <a href="#visit">Visit us</a>
          </nav>
        </div>
      </header>
      <main id="main-content">
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <p className="overline">Mediterranean bistro <span aria-hidden="true">·</span> Chicago</p>
            <h1 id="page-title">Reserve a table</h1>
            <p>Gather around bright Mediterranean flavors and a little Chicago hospitality.</p>
          </div>
          <div className="hero-image" aria-hidden="true" />
        </section>
        <div className="frame booking-layout">
          <section className="booking" id="reservation" aria-labelledby={submitted ? 'confirmation-title' : 'form-title'}>
            {submitted ? <Confirmation booking={submitted} restart={restart} headingRef={confirmationHeading} /> : (
              <>
                <div className="booking-intro">
                  <h2 tabIndex="-1" ref={formHeading} id="form-title">Book your table</h2>
                  <p>Choose a date, time, and party size.</p>
                </div>
                <ReservationForm booking={booking} change={change} submit={submit} times={times}
                  dateLimits={bookingWindow(now)} errors={visibleErrors} panelRef={submitButton} saving={saving} />
              </>
            )}
          </section>
          <VisitInfo />
        </div>
      </main>
      <footer className="footer">
        <div className="frame footer-inner"><Brand footer /><span>Chicago, Illinois</span></div>
      </footer>
    </div>
  );
}
