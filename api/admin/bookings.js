import { serveBookings } from '../_lib/bookings.js';

export default function handler(req, res) {
  return serveBookings(req, res, true);
}
