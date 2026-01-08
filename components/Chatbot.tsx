import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message, ConversationState, Entities, Booking, Train, TrainClass } from '../types';
import { processUserMessage } from '../services/geminiService';
import * as BookingService from '../services/bookingService';
import { BotIcon, UserIcon, SendIcon } from './icons';
import { TRAIN_CLASSES } from '../constants';

interface ChatbotProps {
    onNewBooking: (booking: Booking) => void;
    onCancellation: (booking: Booking) => void;
}

const sampleInputs = [
    "Book a ticket from Mumbai to Delhi",
    "Cancel my ticket",
    "Check status for PNR123456789"
];

const Chatbot: React.FC<ChatbotProps> = ({ onNewBooking, onCancellation }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [conversationState, setConversationState] = useState<ConversationState>('AWAITING_INITIAL_ACTION');
    const [bookingDetails, setBookingDetails] = useState<Entities>({});
    const [availableTrains, setAvailableTrains] = useState<Train[]>([]);
    const [selectedTrain, setSelectedTrain] = useState<Train | null>(null);
    const [pnrToConfirm, setPnrToConfirm] = useState<string | null>(null);


    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);
    
    const addMessage = (sender: 'user' | 'bot', text: string | React.ReactNode, quickReplies: Message['quickReplies'] = []) => {
        setMessages(prev => [...prev, { id: Date.now().toString(), sender, text, quickReplies }]);
    };

    const startConversation = useCallback(() => {
        addMessage(
            'bot',
            "Hello! I'm your smart railway assistant. How can I help you today?",
            [
                { text: 'Book a Ticket', payload: 'book_ticket' },
                { text: 'Cancel a Ticket', payload: 'cancel_ticket' },
                { text: 'Check PNR Status', payload: 'check_status' },
            ]
        );
    }, []);

    useEffect(() => {
        startConversation();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleBookingFlow = useCallback(async (initialEntities: Entities) => {
        let currentDetails = { ...bookingDetails, ...initialEntities };
    
        const requiredFields: Array<{
            key: keyof Entities;
            state: ConversationState;
            prompt: (details: Entities) => string;
            quickReplies?: any[];
        }> = [
            { key: 'source', state: 'BOOKING_AWAITING_SOURCE', prompt: () => `Ok, let's book a ticket. Where will you be traveling from?` },
            { key: 'destination', state: 'BOOKING_AWAITING_DESTINATION', prompt: (d) => `From ${d.source}. And where are you going?` },
            { key: 'date', state: 'BOOKING_AWAITING_DATE', prompt: (d) => `Ok, from ${d.source} to ${d.destination}. When do you want to travel? (e.g., today, tomorrow, or YYYY-MM-DD)` },
            { key: 'passengers', state: 'BOOKING_AWAITING_PASSENGERS', prompt: (d) => `For ${d.date}. How many passengers will be traveling?` },
            { key: 'class', state: 'BOOKING_AWAITING_CLASS', prompt: (d) => `For ${d.passengers} passenger(s). Which class would you prefer?`, quickReplies: TRAIN_CLASSES.map(c => ({ text: c, payload: c })) },
        ];
    
        for (const field of requiredFields) {
            if (!currentDetails[field.key]) {
                setConversationState(field.state);
                addMessage('bot', field.prompt(currentDetails), field.quickReplies);
                return;
            }
        }
    
        // All details are present, find trains
        setConversationState('BOOKING_SHOWING_TRAINS');
        addMessage('bot', "Great, I have all the details. Let me find available trains for you...");
        findAndDisplayTrains(currentDetails);
    }, [bookingDetails]);

    const handleSendMessage = async (messageText?: string) => {
        const textToSend = messageText || input;
        if (!textToSend.trim() || isLoading) return;

        addMessage('user', textToSend);
        setInput('');
        setIsLoading(true);

        try {
            const response = await processUserMessage(textToSend, conversationState);
            const { intent, entities, reply } = response;

            const newBookingDetails = { ...bookingDetails, ...entities };
            setBookingDetails(newBookingDetails);

            const isBookingIntent = intent.startsWith('book') || intent.startsWith('provide');
            const isBookingState = conversationState.startsWith('BOOKING');

            if (isBookingIntent || isBookingState) {
                await handleBookingFlow(entities);
            } else {
                switch (intent) {
                    case 'cancel_ticket':
                        setConversationState('CANCELLING_AWAITING_PNR');
                        addMessage('bot', reply || "Sure, please provide the PNR number you wish to cancel.");
                        break;
                    case 'check_status':
                        setConversationState('STATUS_AWAITING_PNR');
                        addMessage('bot', reply || "Of course. Please enter the PNR number to check its status.");
                        break;
                    case 'provide_pnr':
                        if (entities.pnr) {
                            await handlePnr(entities.pnr);
                        } else {
                            addMessage('bot', reply || "Please provide a valid PNR.");
                        }
                        break;
                    default:
                        addMessage('bot', reply);
                         if (intent === 'greet' || intent === 'unknown') {
                             resetToInitialState(false);
                         }
                        break;
                }
            }
        } catch (error) {
            console.error("Error handling message:", error);
            addMessage('bot', "I'm sorry, something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const findAndDisplayTrains = async (details: Entities) => {
        if (!details.source || !details.destination || !details.date || !details.passengers || !details.class) {
            addMessage('bot', "I'm missing some details. Let's start over.");
            resetToInitialState();
            return;
        }

        const trains = BookingService.findTrains(details.source, details.destination, details.date, details.passengers, details.class);
        setAvailableTrains(trains);

        if (trains.length > 0) {
            setConversationState('BOOKING_SHOWING_TRAINS');
            const trainList = (
                <div>
                    <p>Found {trains.length} train(s) for you. Please select one to proceed:</p>
                    <div className="mt-2 space-y-2">
                        {trains.map(train => (
                            <button key={train.trainNo} onClick={() => handleTrainSelection(train)} className="w-full text-left p-3 bg-gray-700 rounded-lg hover:bg-indigo-600 transition-colors duration-200">
                                <p className="font-bold">{train.trainName} ({train.trainNo})</p>
                                <p className="text-sm text-gray-300">
                                    {train.source} ({train.departureTime}) → {train.destination} ({train.arrivalTime})
                                </p>
                                <p className="text-sm font-semibold text-indigo-400 mt-1">
                                    Fare: ₹{train.fares[details.class!].toLocaleString()} per person
                                </p>
                            </button>
                        ))}
                    </div>
                </div>
            );
            addMessage('bot', trainList);
        } else {
            addMessage('bot', "Sorry, no trains found for the selected route and date. Would you like to try another search?");
            resetToInitialState();
        }
    };
    
    const handleTrainSelection = (train: Train) => {
        setSelectedTrain(train);
        setConversationState('BOOKING_CONFIRMATION');

        const { date, passengers, class: trainClass } = bookingDetails;
        if (!date || !passengers || !trainClass) return;

        const totalFare = train.fares[trainClass] * passengers;

        const confirmationMessage = (
            <div>
                <p className="font-bold mb-2">Please confirm your booking details:</p>
                <ul className="list-disc list-inside text-gray-300 space-y-1">
                    <li>Train: {train.trainName} ({train.trainNo})</li>
                    <li>From: {train.source} To: {train.destination}</li>
                    <li>Date: {date}</li>
                    <li>Passengers: {passengers}</li>
                    <li>Class: {trainClass}</li>
                    <li className="font-bold text-white mt-1">Total Fare: ₹{totalFare.toLocaleString()}</li>
                </ul>
            </div>
        );
        addMessage('bot', confirmationMessage, [
            { text: 'Confirm Booking', payload: 'confirm_booking' },
            { text: 'Cancel', payload: 'cancel' }
        ]);
    };

    const handleBookingConfirmation = () => {
        if (!selectedTrain || !bookingDetails.date || !bookingDetails.passengers || !bookingDetails.class) return;

        const booking = BookingService.bookTicket(selectedTrain, bookingDetails.date, bookingDetails.passengers, bookingDetails.class);
        if (booking) {
            onNewBooking(booking);
            const successMessage = (
                <div>
                    <p className="text-green-400 font-bold">Booking Successful!</p>
                    <p>Your PNR is: <strong className="text-white bg-indigo-500 px-2 py-1 rounded">{booking.pnr}</strong></p>
                    <p>Have a safe journey!</p>
                </div>
            );
            addMessage('bot', successMessage);
        } else {
            addMessage('bot', "Sorry, the seats got filled up. Please try another train or class.");
        }
        resetToInitialState();
    };

    const handlePnr = async (pnr: string) => {
        const booking = BookingService.checkPnrStatus(pnr);
        if (!booking) {
            addMessage('bot', `Sorry, I couldn't find any booking with PNR: ${pnr}. Please check the PNR and try again.`);
            resetToInitialState();
            return;
        }

        const bookingInfo = (
             <div>
                <p className="font-bold mb-2">Booking Details for PNR: {booking.pnr}</p>
                 <ul className="list-disc list-inside text-gray-300 space-y-1">
                    <li>Train: {booking.train.trainName} ({booking.train.trainNo})</li>
                    <li>From: {booking.train.source} To: {booking.train.destination}</li>
                    <li>Date: {booking.date}</li>
                    <li>Passengers: {booking.passengers}, Class: {booking.class}</li>
                    <li>Status: <span className="font-bold text-green-400">{booking.status}</span></li>
                </ul>
            </div>
        );

        if (conversationState === 'STATUS_AWAITING_PNR') {
            addMessage('bot', bookingInfo);
            resetToInitialState();
        } else if (conversationState === 'CANCELLING_AWAITING_PNR' || conversationState === 'CANCELLING_CONFIRMATION') {
            setPnrToConfirm(pnr);
            setConversationState('CANCELLING_CONFIRMATION');
            addMessage('bot', <div>{bookingInfo}<p className="mt-2 font-bold text-red-400">Are you sure you want to cancel this ticket?</p></div>, [
                { text: 'Yes, Cancel', payload: 'confirm_cancellation' },
                { text: 'No, Keep it', payload: 'cancel' }
            ]);
        }
    };

    const handleCancellationConfirmation = () => {
        if (!pnrToConfirm) return;
        const cancelledBooking = BookingService.cancelTicket(pnrToConfirm);
        if (cancelledBooking) {
            onCancellation(cancelledBooking);
            addMessage('bot', `Your booking with PNR ${pnrToConfirm} has been successfully cancelled.`);
        } else {
            addMessage('bot', `There was an error cancelling the booking with PNR ${pnrToConfirm}.`);
        }
        resetToInitialState();
    };
    
    const resetToInitialState = (withGreeting = true) => {
        setConversationState('AWAITING_INITIAL_ACTION');
        setBookingDetails({});
        setAvailableTrains([]);
        setSelectedTrain(null);
        setPnrToConfirm(null);
        if (withGreeting) {
            setTimeout(() => startConversation(), 1500);
        }
    };

    const handleQuickReply = (payload: string) => {
        if (payload === 'cancel') {
            addMessage('user', 'Cancel');
            addMessage('bot', "Okay, operation cancelled. How can I help you?");
            resetToInitialState();
            return;
        }

        if (conversationState === 'BOOKING_CONFIRMATION' && payload === 'confirm_booking') {
            addMessage('user', 'Confirm Booking');
            handleBookingConfirmation();
            return;
        }

        if (conversationState === 'CANCELLING_CONFIRMATION' && payload === 'confirm_cancellation') {
            addMessage('user', 'Yes, Cancel');
            handleCancellationConfirmation();
            return;
        }

        handleSendMessage(payload);
    };

    return (
        <div className="flex flex-col h-[calc(100vh-120px)] max-w-3xl mx-auto bg-gray-800/60 rounded-xl shadow-2xl border border-gray-700">
            <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                        {msg.sender === 'bot' && <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center"><BotIcon /></div>}
                        <div className={`max-w-md p-3 rounded-xl ${msg.sender === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-gray-700 text-gray-200 rounded-bl-none'}`}>
                            {typeof msg.text === 'string' ? <p>{msg.text}</p> : msg.text}
                            {msg.quickReplies && msg.quickReplies.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {msg.quickReplies.map((reply, index) => (
                                        <button key={index} onClick={() => handleQuickReply(reply.payload)} className="px-3 py-1.5 bg-indigo-500/50 text-indigo-100 text-sm rounded-full hover:bg-indigo-500 transition-colors">
                                            {reply.text}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                         {msg.sender === 'user' && <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center"><UserIcon /></div>}
                    </div>
                ))}
                {isLoading && (
                    <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center"><BotIcon /></div>
                        <div className="max-w-md p-3 rounded-xl bg-gray-700 rounded-bl-none">
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                <span className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                <span className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce"></span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 border-t border-gray-700">
                {conversationState === 'AWAITING_INITIAL_ACTION' && !isLoading && (
                    <div className="mb-3">
                        <p className="text-xs text-gray-400 mb-2 px-1">Try asking:</p>
                        <div className="flex flex-wrap gap-2">
                            {sampleInputs.map((sample, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleSendMessage(sample)}
                                    className="px-3 py-1.5 bg-gray-700 text-gray-200 text-sm rounded-full hover:bg-indigo-600 transition-colors"
                                >
                                    {sample}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                <div className="flex items-center bg-gray-700 rounded-lg pr-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type your message..."
                        className="w-full bg-transparent p-3 text-white placeholder-gray-400 focus:outline-none"
                        disabled={isLoading}
                    />
                    <button onClick={() => handleSendMessage()} disabled={isLoading || !input.trim()} className="p-2 rounded-md bg-indigo-600 text-white disabled:bg-gray-500 disabled:cursor-not-allowed hover:bg-indigo-700 transition-colors">
                        <SendIcon />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Chatbot;