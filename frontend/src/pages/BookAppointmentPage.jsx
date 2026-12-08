import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayDateString = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  useEffect(() => {
    let cancelled = false;

    const fetchDoctors = async () => {
      try {
        setDoctorsLoading(true);
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load doctors');
        }
        if (!cancelled) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load doctor list.');
        }
      } finally {
        if (!cancelled) {
          setDoctorsLoading(false);
        }
      }
    };

    fetchDoctors();
    return () => {
      cancelled = true;
    };
  }, []);

  // Derive payable fee during render — never stored in separate state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not book appointment');
      }

      setBookedNo(data.appointmentNo || data.appointment?.appointmentNo || 'Confirmed');
    } catch (err) {
      setError(err.message || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="panel card-medium">
        <div className="page-header">
          <h1>Book an Appointment</h1>
          <p className="muted">
            Select a specialist, choose your preferred slot, and confirm your visit.
          </p>
        </div>

        {doctorsLoading && <p className="loading-text">Loading doctors...</p>}
        {error && <div className="alert alert-error">{error}</div>}
        {bookedNo && (
          <div className="alert alert-success">
            Appointment confirmed! Your Appointment No is <strong>{bookedNo}</strong>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <label className="field">
            <span>Select Doctor</span>
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
              disabled={doctorsLoading}
            >
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                  {!doc.isAvailable ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </label>

          <div className="two-col">
            <label className="field">
              <span>Appointment Date</span>
              <input
                type="date"
                value={date}
                min={getTodayDateString()}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Time Slot</span>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {ALLOWED_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span>Visit Type</span>
            <select
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
              required
            >
              <option value="in-person">In-Person Consultation</option>
              <option value="video">Video Consultation (20% off)</option>
            </select>
          </label>

          <div className="fee-banner">
            <span>Payable fee: ₹{payableFee}</span>
            {visitType === 'video' && selectedDoctor && (
              <small className="muted">20% video discount applied</small>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting || doctorsLoading || !doctorId}
          >
            {submitting ? 'Booking...' : 'Confirm Appointment'}
          </button>
        </form>
      </div>
    </section>
  );
}
