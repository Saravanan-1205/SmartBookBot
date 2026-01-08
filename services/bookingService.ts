
import { TRAINS } from '../constants';
import { Booking, Train, TrainClass } from '../types';

// In-memory storage to simulate a database for the session
let bookings: Booking[] = [];

export const findTrains = (
  source: string,
  destination: string,
  date: string,
  passengers: number,
  trainClass: TrainClass
): Train[] => {
  return TRAINS.filter(
    train =>
      train.source.toLowerCase() === source.toLowerCase() &&
      train.destination.toLowerCase() === destination.toLowerCase() &&
      train.availability[trainClass] >= passengers
  );
};

export const bookTicket = (
  train: Train,
  date: string,
  passengers: number,
  trainClass: TrainClass
): Booking | null => {
  if (train.availability[trainClass] < passengers) {
    return null;
  }

  // Generate a unique PNR
  const pnr = `PNR${Date.now()}${Math.floor(Math.random() * 100)}`;
  
  const totalFare = train.fares[trainClass] * passengers;

  const newBooking: Booking = {
    pnr,
    train,
    date,
    passengers,
    class: trainClass,
    totalFare,
    status: 'CONFIRMED',
  };

  // Simulate updating availability
  const trainInDb = TRAINS.find(t => t.trainNo === train.trainNo);
  if(trainInDb) {
    trainInDb.availability[trainClass] -= passengers;
  }

  bookings.push(newBooking);
  return newBooking;
};

export const checkPnrStatus = (pnr: string): Booking | undefined => {
  return bookings.find(b => b.pnr.toLowerCase() === pnr.toLowerCase());
};

export const cancelTicket = (pnr: string): Booking | null => {
  const bookingIndex = bookings.findIndex(b => b.pnr.toLowerCase() === pnr.toLowerCase());
  if (bookingIndex === -1) {
    return null;
  }

  const booking = bookings[bookingIndex];
  booking.status = 'CANCELLED';

  // Simulate releasing seats
  const trainInDb = TRAINS.find(t => t.trainNo === booking.train.trainNo);
  if (trainInDb) {
    trainInDb.availability[booking.class] += booking.passengers;
  }

  // We keep the cancelled booking in the records but update its status
  // For this simulation, we'll effectively remove it from active bookings for simplicity.
  // In a real app, you'd just update the status.
  const [cancelledBooking] = bookings.splice(bookingIndex, 1);
  cancelledBooking.status = 'CANCELLED';
  
  // You might want a separate list for cancellations
  // For now, we return it so the UI knows it was cancelled.
  return cancelledBooking;
};
