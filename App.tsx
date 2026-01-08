
import React, { useState, useCallback } from 'react';
import Chatbot from './components/Chatbot';
import AdminPanel from './components/AdminPanel';
import { Booking } from './types';
import { BotIcon, ChartIcon } from './components/icons';

const App: React.FC = () => {
  const [view, setView] = useState<'chatbot' | 'admin'>('chatbot');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [cancellations, setCancellations] = useState<Booking[]>([]);

  const handleNewBooking = useCallback((booking: Booking) => {
    setBookings(prev => [...prev, booking]);
  }, []);

  const handleCancellation = useCallback((booking: Booking) => {
    setBookings(prev => prev.filter(b => b.pnr !== booking.pnr));
    setCancellations(prev => [...prev, booking]);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 font-sans">
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700 p-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <BotIcon />
          </div>
          <h1 className="text-xl font-bold text-white">Smart Railway Bot</h1>
        </div>
        <button
          onClick={() => setView(v => v === 'chatbot' ? 'admin' : 'chatbot')}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-300"
        >
          {view === 'chatbot' ? <ChartIcon /> : <BotIcon />}
          <span>{view === 'chatbot' ? 'Admin View' : 'Chatbot View'}</span>
        </button>
      </header>
      <main className="p-4 sm:p-6 md:p-8">
        {view === 'chatbot' && (
          <Chatbot onNewBooking={handleNewBooking} onCancellation={handleCancellation} />
        )}
        {view === 'admin' && (
          <AdminPanel bookings={bookings} cancellations={cancellations} />
        )}
      </main>
    </div>
  );
};

export default App;
