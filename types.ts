import React from 'react';

export interface Message {
  id: string;
  text: string | React.ReactNode;
  sender: 'user' | 'bot';
  quickReplies?: QuickReply[];
}

export interface QuickReply {
  text: string;
  payload: string;
}

export type Intent = 
  | 'book_ticket' 
  | 'cancel_ticket' 
  | 'check_status' 
  | 'provide_source'
  | 'provide_destination'
  | 'provide_date'
  | 'provide_passengers'
  | 'provide_class'
  | 'provide_pnr'
  | 'confirm_booking'
  | 'confirm_cancellation'
  | 'greet'
  | 'unknown';

export interface Entities {
  source?: string;
  destination?: string;
  date?: string;
  passengers?: number;
  class?: TrainClass;
  pnr?: string;
}

export interface GeminiResponse {
  intent: Intent;
  entities: Entities;
  reply: string;
}

export type ConversationState = 
  | 'AWAITING_INITIAL_ACTION'
  | 'BOOKING_AWAITING_SOURCE'
  | 'BOOKING_AWAITING_DESTINATION'
  | 'BOOKING_AWAITING_DATE'
  | 'BOOKING_AWAITING_PASSENGERS'
  | 'BOOKING_AWAITING_CLASS'
  | 'BOOKING_SHOWING_TRAINS'
  | 'BOOKING_CONFIRMATION'
  | 'CANCELLING_AWAITING_PNR'
  | 'CANCELLING_CONFIRMATION'
  | 'STATUS_AWAITING_PNR';

export type TrainClass = 'Sleeper' | 'AC 3' | 'AC 2' | 'AC 1';

export interface Station {
  code: string;
  name: string;
}

export interface Train {
  trainNo: string;
  trainName: string;
  source: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  availability: Record<TrainClass, number>;
  fares: Record<TrainClass, number>;
}

export interface Booking {
  pnr: string;
  train: Train;
  date: string;
  passengers: number;
  class: TrainClass;
  totalFare: number;
  status: 'CONFIRMED' | 'CANCELLED';
}