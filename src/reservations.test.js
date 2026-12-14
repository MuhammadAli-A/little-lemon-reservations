import test from 'node:test';
import assert from 'node:assert/strict';
import {
  availableTimes, bookingWindow, formatDate, initialBooking, readReservations, saveBooking,
  STORAGE_KEY, validateBooking,
} from './reservations.js';

const beforeDinner = new Date('2026-12-15T19:00:00Z');
const reservation = { date: '2026-12-15', time: '18:00', guests: '2', seating: 'Indoor', occasion: '' };

test('opens the booking window using the restaurant’s local date', () => {
  const afterUtcMidnight = new Date('2026-12-15T01:30:00Z');
  assert.deepEqual(bookingWindow(afterUtcMidnight), { min: '2026-12-14', max: '2027-03-14' });
  assert.equal(initialBooking([], afterUtcMidnight).date, '2026-12-15');
  assert.equal(formatDate('2026-12-15'), 'Tuesday, December 15, 2026');
});

test('filters out elapsed and reserved time slots', () => {
  const atSix = new Date('2026-12-16T00:00:00Z');
  const reserved = { ...reservation, time: '18:30' };
  const times = availableTimes(reservation.date, [reserved], atSix);
  assert.equal(times[0], '19:00');
  assert.equal(times.at(-1), '21:30');
  assert.equal(times.includes('18:00'), false);
  assert.equal(times.includes('18:30'), false);
});

test('reports absent, invalid, past, closed, and out-of-range dates', () => {
  for (const [date, expected] of [
    ['', /valid reservation date/],
    ['2027-02-30', /valid reservation date/],
    ['2026-12-13', /future date/],
    ['2026-12-21', /closed on Mondays/],
    ['2027-04-01', /90 days/],
  ]) {
    assert.match(validateBooking({ ...reservation, date }, [], beforeDinner).date, expected);
  }
});

test('rejects missing times, unavailable times, and invalid booking choices', () => {
  const errors = validateBooking({ ...reservation, time: '', guests: '9', seating: '', occasion: 'Unlisted' }, [], beforeDinner);
  assert.deepEqual(Object.keys(errors), ['time', 'guests', 'seating', 'occasion']);
  assert.match(validateBooking(reservation, [reservation], beforeDinner).time, /no longer available/);
  assert.deepEqual(validateBooking(reservation, [], beforeDinner), {});
  assert.deepEqual(validateBooking({ ...reservation, guests: '8' }, [], beforeDinner), {});
});

test('handles a date with no remaining availability', () => {
  const afterLastSeating = new Date('2026-12-16T04:00:00Z');
  assert.deepEqual(availableTimes(reservation.date, [], afterLastSeating), []);
  assert.match(validateBooking(reservation, [], afterLastSeating).date, /No times are available/);
  assert.equal(initialBooking([], afterLastSeating).date, '2026-12-16');
});

test('saves a reservation and rejects a second booking of the same slot', () => {
  const data = new Map();
  const storage = { getItem: data.get.bind(data), setItem: data.set.bind(data) };
  assert.deepEqual(saveBooking(reservation, storage, beforeDinner), { reservations: [reservation] });
  assert.match(saveBooking({ ...reservation, seating: 'Outdoor' }, storage, beforeDinner).errors.time, /no longer available/);
  assert.deepEqual(readReservations(storage), [reservation]);
});

test('does not replace unreadable stored reservations', () => {
  const data = new Map([[STORAGE_KEY, 'invalid JSON']]);
  const storage = { getItem: data.get.bind(data), setItem: data.set.bind(data) };
  assert.throws(() => saveBooking(reservation, storage, beforeDinner));
  assert.equal(data.get(STORAGE_KEY), 'invalid JSON');
});

test('surfaces storage write failures to the form', () => {
  const storage = { getItem: () => null, setItem() { throw new Error('Storage is full'); } };
  assert.throws(() => saveBooking(reservation, storage, beforeDinner), /Storage is full/);
});
