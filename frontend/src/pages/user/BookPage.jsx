import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Clock, Calendar, CheckCircle, Users } from 'lucide-react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isBefore, startOfDay } from 'date-fns';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const STATUS_COLORS = { available: 'teal', limited: 'yellow', full: 'red', closed: 'slate' };

export default function BookPage() {
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [calendarData, setCalendarData] = useState({});
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [step, setStep] = useState(1); // 1=service, 2=date, 3=time, 4=confirm
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booked, setBooked] = useState(false);
  const [joinWaitlist, setJoinWaitlist] = useState(false);

  useEffect(() => {
    api.get('/services/').then(res => setServices(res.data));
  }, []);

  useEffect(() => {
    if (!selectedService) return;
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth() + 1;
    api.get(`/calendar/?year=${y}&month=${m}`).then(res => setCalendarData(res.data));
  }, [currentMonth, selectedService]);

  useEffect(() => {
    if (!selectedDate || !selectedService) return;
    setSlotsLoading(true);
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    api.get(`/slots/?date=${dateStr}&service_id=${selectedService.id}`)
      .then(res => { setSlots(res.data.slots); setSelectedSlot(null); })
      .catch(() => toast.error('Failed to load slots'))
      .finally(() => setSlotsLoading(false));
  }, [selectedDate, selectedService]);

  const days = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const startDayOfWeek = startOfMonth(currentMonth).getDay();

  const getDayStatus = (day) => {
    const key = format(day, 'yyyy-MM-dd');
    return calendarData[key] || 'available';
  };

  const canSelectDay = (day) => {
    if (isBefore(startOfDay(day), startOfDay(new Date()))) return false;
    const status = getDayStatus(day);
    return status !== 'full' && status !== 'closed';
  };

  const submitAppointment = async () => {
    if (!selectedDate || !selectedSlot || !selectedService) return;
    setLoading(true);
    try {
      await api.post('/appointments/', {
        service: selectedService.id,
        appointment_date: format(selectedDate, 'yyyy-MM-dd'),
        start_time: selectedSlot.start_time,
        notes,
      });
      setBooked(true);
      toast.success('Appointment request submitted!');
    } catch (err) {
      const msg = err.response?.data?.non_field_errors?.[0] || 'Failed to book appointment.';
      toast.error(msg);
    } finally { setLoading(false); }
  };

  const submitWaitlist = async () => {
    if (!selectedService || !selectedDate) return;
    setLoading(true);
    try {
      await api.post('/waiting-list/', {
        service: selectedService.id,
        preferred_date: format(selectedDate, 'yyyy-MM-dd'),
        notes,
      });
      toast.success("Added to waiting list! We'll notify you when a slot opens.");
      setJoinWaitlist(false);
    } catch { toast.error('Failed to join waiting list.'); }
    finally { setLoading(false); }
  };

  if (booked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card text-center max-w-md">
          <div className="w-20 h-20 bg-teal-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={40} className="text-teal-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Appointment Requested!</h2>
          <p className="text-slate-400 mb-2">Your {selectedService?.display_name} appointment on {selectedDate && format(selectedDate, 'MMMM d, yyyy')} at {selectedSlot?.start_time} has been submitted.</p>
          <p className="text-teal-400 text-sm mb-6">We will confirm your appointment shortly via notification and email.</p>
          <div className="flex gap-3">
            <button onClick={() => { setBooked(false); setStep(1); setSelectedService(null); setSelectedDate(null); setSelectedSlot(null); }} className="btn-secondary flex-1">Book Another</button>
            <a href="/my-appointments" className="btn-primary flex-1">View Appointments</a>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-white mb-2">Book an Appointment</h1>
        <p className="text-slate-400 mb-8">Schedule your dental service at Barnabas Dental Clinic</p>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 mb-8">
          {['Service', 'Date', 'Time', 'Confirm'].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step > i + 1 ? 'bg-teal-600 text-white' : step === i + 1 ? 'bg-teal-600 text-white ring-4 ring-teal-600/30' : 'bg-slate-700 text-slate-400'}`}>
                {step > i + 1 ? '✓' : i + 1}
              </div>
              <span className={`text-sm hidden sm:block ${step === i + 1 ? 'text-teal-400 font-medium' : 'text-slate-500'}`}>{s}</span>
              {i < 3 && <div className={`flex-1 h-0.5 w-8 ${step > i + 1 ? 'bg-teal-600' : 'bg-slate-700'}`} />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Step 1: Choose Service */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 className="text-xl font-semibold text-white mb-4">Select a Service</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services.map(service => (
                  <button
                    key={service.id}
                    onClick={() => { setSelectedService(service); setStep(2); }}
                    className={`card text-left hover:border-teal-500/50 transition-all group ${selectedService?.id === service.id ? 'border-teal-500' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-white group-hover:text-teal-400 transition-colors">{service.display_name}</h3>
                      <span className="text-teal-400 font-bold">₱{Number(service.price).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-400 text-sm mb-3">{service.description}</p>
                    <div className="flex items-center gap-2 text-slate-500 text-xs">
                      <Clock size={14} />
                      <span>{service.duration_minutes >= 60 ? `${service.duration_minutes / 60} hour${service.duration_minutes > 60 ? 's' : ''}` : `${service.duration_minutes} min`}</span>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 2: Pick Date */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Select a Date</h2>
                <button onClick={() => setStep(1)} className="text-slate-400 hover:text-teal-400 text-sm flex items-center gap-1">
                  <ChevronLeft size={16} /> Back
                </button>
              </div>
              <div className="card max-w-lg">
                <div className="flex items-center justify-between mb-6">
                  <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 hover:bg-slate-700 rounded-lg transition-colors">
                    <ChevronLeft size={20} className="text-slate-400" />
                  </button>
                  <h3 className="font-bold text-white">{format(currentMonth, 'MMMM yyyy')}</h3>
                  <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 hover:bg-slate-700 rounded-lg transition-colors">
                    <ChevronRight size={20} className="text-slate-400" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                    <div key={d} className="text-center text-xs font-medium text-slate-500 py-1">{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {Array(startDayOfWeek).fill(null).map((_, i) => <div key={`empty-${i}`} />)}
                  {days.map(day => {
                    const status = getDayStatus(day);
                    const selectable = canSelectDay(day);
                    const isSelected = selectedDate && format(day, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                    return (
                      <button
                        key={day.toString()}
                        disabled={!selectable}
                        onClick={() => { setSelectedDate(day); setStep(3); }}
                        className={`aspect-square rounded-lg text-sm font-medium transition-all ${
                          isSelected ? 'bg-teal-600 text-white ring-2 ring-teal-400' :
                          !selectable ? 'text-slate-700 cursor-not-allowed' :
                          status === 'limited' ? 'hover:bg-yellow-900/30 text-yellow-400' :
                          'hover:bg-teal-900/30 text-slate-300 hover:text-teal-400'
                        } ${isToday(day) && !isSelected ? 'ring-1 ring-teal-600' : ''}`}
                      >
                        {format(day, 'd')}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-4 mt-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-teal-600/40" />Available</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-600/40" />Limited</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-slate-600" />Closed/Full</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: Pick Time */}
          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold text-white">Select a Time Slot</h2>
                  <p className="text-slate-400 text-sm">{selectedDate && format(selectedDate, 'MMMM d, yyyy')} · {selectedService?.display_name}</p>
                </div>
                <button onClick={() => setStep(2)} className="text-slate-400 hover:text-teal-400 text-sm flex items-center gap-1">
                  <ChevronLeft size={16} /> Back
                </button>
              </div>

              {slotsLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : slots.length === 0 ? (
                <div className="card text-center py-12">
                  <p className="text-slate-400 mb-4">No available slots for this date and service.</p>
                  <button
                    onClick={() => setJoinWaitlist(true)}
                    className="btn-secondary flex items-center gap-2 mx-auto"
                  >
                    <Users size={16} /> Join Waiting List
                  </button>
                  {joinWaitlist && (
                    <div className="mt-4 space-y-3">
                      <textarea value={notes} onChange={e => setNotes(e.target.value)} className="input h-20 resize-none" placeholder="Any notes for your request?" />
                      <button onClick={submitWaitlist} disabled={loading} className="btn-primary w-full">
                        {loading ? 'Adding...' : 'Join Waiting List'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-6">
                    {slots.map(slot => (
                      <button
                        key={slot.start_time}
                        onClick={() => { setSelectedSlot(slot); setStep(4); }}
                        className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                          selectedSlot?.start_time === slot.start_time
                            ? 'bg-teal-600 border-teal-400 text-white'
                            : 'bg-slate-800 border-slate-600 text-slate-300 hover:border-teal-500 hover:text-teal-400'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <Clock size={12} />
                          {slot.start_time}
                        </div>
                        <div className="text-xs opacity-70">{slot.end_time}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* Step 4: Confirm */}
          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Confirm Appointment</h2>
                <button onClick={() => setStep(3)} className="text-slate-400 hover:text-teal-400 text-sm flex items-center gap-1">
                  <ChevronLeft size={16} /> Back
                </button>
              </div>
              <div className="card max-w-lg">
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between py-3 border-b border-slate-700">
                    <span className="text-slate-400">Service</span>
                    <span className="text-white font-medium">{selectedService?.display_name}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-slate-700">
                    <span className="text-slate-400">Date</span>
                    <span className="text-white font-medium">{selectedDate && format(selectedDate, 'MMMM d, yyyy')}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-slate-700">
                    <span className="text-slate-400">Time</span>
                    <span className="text-white font-medium">{selectedSlot?.label}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-slate-700">
                    <span className="text-slate-400">Duration</span>
                    <span className="text-white font-medium">
                      {selectedService?.duration_minutes >= 60 ? `${selectedService.duration_minutes / 60} hr` : `${selectedService?.duration_minutes} min`}
                    </span>
                  </div>
                  <div className="flex justify-between py-3">
                    <span className="text-slate-400">Price</span>
                    <span className="text-teal-400 font-bold text-lg">₱{Number(selectedService?.price).toLocaleString()}</span>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="label">Notes (optional)</label>
                  <textarea value={notes} onChange={e => setNotes(e.target.value)} className="input h-24 resize-none" placeholder="Any special requests or concerns?" />
                </div>

                <div className="bg-teal-900/20 border border-teal-700/30 rounded-xl p-4 mb-6">
                  <p className="text-teal-300 text-sm">⚠️ Your appointment will be <strong>pending</strong> until confirmed by our staff. You will receive a notification and email upon confirmation.</p>
                </div>

                <button onClick={submitAppointment} disabled={loading} className="btn-primary w-full py-3 text-base">
                  {loading ? 'Submitting...' : 'Submit Appointment Request'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}