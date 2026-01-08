
import { Station, Train, TrainClass } from './types';

export const STATIONS: Station[] = [
  { code: 'MUM', name: 'Mumbai' },
  { code: 'DEL', name: 'Delhi' },
  { code: 'BLR', name: 'Bangalore' },
  { code: 'KOL', name: 'Kolkata' },
  { code: 'CHN', name: 'Chennai' },
  { code: 'PUN', name: 'Pune' },
  { code: 'HYD', name: 'Hyderabad' },
  { code: 'JAI', name: 'Jaipur' },
];

export const TRAINS: Train[] = [
  {
    trainNo: '12951',
    trainName: 'Mumbai Rajdhani',
    source: 'Mumbai',
    destination: 'Delhi',
    departureTime: '17:00',
    arrivalTime: '08:32',
    availability: { 'Sleeper': 0, 'AC 3': 50, 'AC 2': 30, 'AC 1': 10 },
    fares: { 'Sleeper': 0, 'AC 3': 2500, 'AC 2': 3500, 'AC 1': 4500 },
  },
  {
    trainNo: '22221',
    trainName: 'Mumbai CSMT Rajdhani',
    source: 'Mumbai',
    destination: 'Delhi',
    departureTime: '16:00',
    arrivalTime: '09:55',
    availability: { 'Sleeper': 0, 'AC 3': 40, 'AC 2': 25, 'AC 1': 12 },
    fares: { 'Sleeper': 0, 'AC 3': 2600, 'AC 2': 3600, 'AC 1': 4700 },
  },
  {
    trainNo: '12137',
    trainName: 'Punjab Mail',
    source: 'Mumbai',
    destination: 'Delhi',
    departureTime: '19:35',
    arrivalTime: '21:40',
    availability: { 'Sleeper': 120, 'AC 3': 60, 'AC 2': 30, 'AC 1': 15 },
    fares: { 'Sleeper': 800, 'AC 3': 1800, 'AC 2': 2800, 'AC 1': 4000 },
  },
  {
    trainNo: '22691',
    trainName: 'Bengaluru Rajdhani',
    source: 'Bangalore',
    destination: 'Delhi',
    departureTime: '20:00',
    arrivalTime: '05:50',
    availability: { 'Sleeper': 0, 'AC 3': 70, 'AC 2': 40, 'AC 1': 20 },
    fares: { 'Sleeper': 0, 'AC 3': 2800, 'AC 2': 4000, 'AC 1': 5500 },
  },
  {
    trainNo: '12433',
    trainName: 'Chennai Rajdhani',
    source: 'Chennai',
    destination: 'Delhi',
    departureTime: '06:05',
    arrivalTime: '10:30',
    availability: { 'Sleeper': 0, 'AC 3': 55, 'AC 2': 35, 'AC 1': 18 },
    fares: { 'Sleeper': 0, 'AC 3': 2700, 'AC 2': 3900, 'AC 1': 5300 },
  },
  {
    trainNo: '12301',
    trainName: 'Howrah Rajdhani',
    source: 'Kolkata',
    destination: 'Delhi',
    departureTime: '16:50',
    arrivalTime: '10:05',
    availability: { 'Sleeper': 0, 'AC 3': 80, 'AC 2': 50, 'AC 1': 25 },
    fares: { 'Sleeper': 0, 'AC 3': 2400, 'AC 2': 3400, 'AC 1': 4800 },
  },
  {
    trainNo: '12002',
    trainName: 'Shatabdi Express',
    source: 'Delhi',
    destination: 'Jaipur',
    departureTime: '06:05',
    arrivalTime: '10:30',
    availability: { 'Sleeper': 150, 'AC 3': 100, 'AC 2': 60, 'AC 1': 30 },
    fares: { 'Sleeper': 400, 'AC 3': 800, 'AC 2': 1200, 'AC 1': 1800 },
  },
];

export const TRAIN_CLASSES: TrainClass[] = ['Sleeper', 'AC 3', 'AC 2', 'AC 1'];
