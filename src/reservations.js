export const STORAGE_KEY = 'little-lemon.reservations.v1';
export const SEATING = ['Indoor', 'Outdoor'];
export const OCCASIONS = ['Birthday', 'Anniversary', 'Other'];

const SERVICE_TIMES = ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30'];
const chicagoClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function chicagoDateTime(now) {
  const parts = Object.fromEntries(chicagoClock.formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(+date) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function addDays(value, days) {
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function bookingWindow(now = new Date()) {
  const { date } = chicagoDateTime(now);
  return { min: date, max: addDays(date, 90) };
}

function dateError(value, now) {
  const date = parseDate(value);
  const { min, max } = bookingWindow(now);
  if (!date) return 'Choose a valid reservation date.';
  if (value < min) return 'Choose today or a future date.';
  if (value > max) return 'Choose a date within the next 90 days.';
  if (date.getUTCDay() === 1) return 'We’re closed on Mondays. Choose another date.';
  return '';
}

export function availableTimes(date, reservations = [], now = new Date()) {
  if (dateError(date, now)) return [];
  const current = chicagoDateTime(now);
  return SERVICE_TIMES.filter((time) =>
    (date !== current.date || time > current.time) &&
    !reservations.some((booking) => booking.date === date && booking.time === time)
  );
}

export function initialBooking(reservations = [], now = new Date()) {
  const { min, max } = bookingWindow(now);
  let date = min;
  while (date < max && availableTimes(date, reservations, now).length === 0) date = addDays(date, 1);
  return { date, time: '', guests: '2', seating: 'Indoor', occasion: '' };
}

export function validateBooking(booking, reservations = [], now = new Date()) {
  const errors = {};
  const dateMessage = dateError(booking.date, now);
  if (dateMessage) {
    errors.date = dateMessage;
  } else {
    const times = availableTimes(booking.date, reservations, now);
    if (times.length === 0) {
      errors.date = 'No times are available on this date. Choose another date.';
    } else if (!booking.time) {
      errors.time = 'Choose a reservation time.';
    } else if (!times.includes(booking.time)) {
      errors.time = 'That time is no longer available. Choose another time.';
    }
  }
  if (!/^[1-8]$/.test(booking.guests)) errors.guests = 'Choose between 1 and 8 guests.';
  if (!SEATING.includes(booking.seating)) errors.seating = 'Choose indoor or outdoor seating.';
  if (booking.occasion && !OCCASIONS.includes(booking.occasion)) errors.occasion = 'Choose a listed occasion.';
  return errors;
}

export function readReservations(storage) {
  const data = JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]');
  if (!Array.isArray(data)) throw new Error('Invalid reservation storage');
  return data.filter((booking) => booking && parseDate(booking.date) && SERVICE_TIMES.includes(booking.time));
}

export function saveBooking(booking, storage, now = new Date()) {
  const reservations = readReservations(storage);
  const errors = validateBooking(booking, reservations, now);
  if (Object.keys(errors).length) return { errors, reservations };
  const updated = [...reservations, booking];
  storage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return { reservations: updated };
}

export function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

export function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' }).format(parseDate(date));
}
