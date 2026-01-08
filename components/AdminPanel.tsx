
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Booking } from '../types';

interface AdminPanelProps {
  bookings: Booking[];
  cancellations: Booking[];
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088FE', '#00C49F', '#FFBB28'];

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="p-2 bg-gray-800 border border-gray-600 rounded-lg shadow-lg">
                <p className="font-bold text-indigo-400">{label}</p>
                {payload.map((pld: any, index: number) => (
                    <p key={index} style={{ color: pld.color }}>
                        {`${pld.name}: ${pld.value.toLocaleString()}`}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

const AdminPanel: React.FC<AdminPanelProps> = ({ bookings, cancellations }) => {
    
    const totalBookings = bookings.length;
    const totalCancellations = cancellations.length;
    const totalRevenue = useMemo(() => bookings.reduce((acc, b) => acc + b.totalFare, 0), [bookings]);

    const topRoutes = useMemo(() => {
        const routeCounts = bookings.reduce((acc, b) => {
            const route = `${b.train.source} → ${b.train.destination}`;
            acc[route] = (acc[route] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(routeCounts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [bookings]);

    const classDistribution = useMemo(() => {
        const classCounts = bookings.reduce((acc, b) => {
            acc[b.class] = (acc[b.class] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(classCounts).map(([name, value]) => ({ name, value }));
    }, [bookings]);

    const StatCard: React.FC<{ title: string; value: string; }> = ({ title, value }) => (
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400">{title}</h3>
            <p className="mt-2 text-3xl font-bold text-white">{value}</p>
        </div>
    );
    
    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-3xl font-bold text-white mb-6">Admin Analytics Dashboard</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Total Bookings" value={totalBookings.toString()} />
                <StatCard title="Total Revenue" value={`₹${totalRevenue.toLocaleString()}`} />
                <StatCard title="Cancellations" value={totalCancellations.toString()} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="font-bold text-lg mb-4 text-white">Top Routes</h3>
                    {topRoutes.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={topRoutes} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                            <XAxis dataKey="name" stroke="#A0AEC0" />
                            <YAxis stroke="#A0AEC0" />
                            <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(124, 58, 237, 0.1)'}} />
                            <Legend />
                            <Bar dataKey="count" name="Bookings" fill="#8884d8" />
                        </BarChart>
                    </ResponsiveContainer>
                    ) : (
                        <p className="text-gray-400 text-center py-20">No booking data available for this chart.</p>
                    )}
                </div>
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="font-bold text-lg mb-4 text-white">Booking Class Distribution</h3>
                    {classDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={classDistribution}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                outerRadius={110}
                                fill="#8884d8"
                                dataKey="value"
                                nameKey="name"
                                // FIX: The 'percent' prop from recharts can be undefined. Defaulting it to 0 prevents a TypeScript error on the arithmetic operation.
                                label={({ name, percent = 0 }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                            >
                                {classDistribution.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                             <Tooltip content={<CustomTooltip />} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                     ) : (
                        <p className="text-gray-400 text-center py-20">No booking data available for this chart.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminPanel;
