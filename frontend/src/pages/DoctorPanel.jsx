import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadDoctorData = async () => {
      try {
        setLoading(true);
        const [apptRes, docRes] = await Promise.all([
          fetch(`${API_URL}/appointments`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/doctors`),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const apptData = await apptRes.json();
        const docData = await docRes.json();

        if (!cancelled) {
          setAppointments(apptData.appointments || []);
          setDoctors(docData.doctors || []);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load doctor workspace data.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDoctorData();
    return () => {
      cancelled = true;
    };
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (id, nextStatus) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/appointments/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed');
      }

      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? data.appointment : a))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleAvailability = async (id) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/doctors/${id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Availability toggle failed');
      }
      setDoctors((prev) =>
        prev.map((d) => (d._id === id ? data.doctor : d))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Panel — Patient Queue & Status Updates</h1>
        <p className="muted">
          Move patients forward through the consultation workflow and manage availability.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="loading-box">Loading clinic schedule...</div>}

      {!loading && (
        <div className="doctor-layout">
          <div className="panel">
            <h2>Appointment Status Queue</h2>
            {appointments.length === 0 ? (
              <p className="muted">No patient appointments scheduled yet.</p>
            ) : (
              <div className="queue-list">
                {appointments.map((appt) => {
                  const next = NEXT_STATUS[appt.status];
                  return (
                    <div key={appt._id} className="queue-item">
                      <div>
                        <strong>{appt.appointmentNo}</strong> —{' '}
                        {appt.patientId?.name || 'Patient'} ({appt.timeSlot})
                        <div className="muted small">
                          {appt.doctorId?.name} · {appt.visitType} · Current:{' '}
                          <strong>{appt.status}</strong>
                        </div>
                      </div>
                      {next && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAdvanceStatus(appt._id, next)}
                        >
                          Move to {next}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="panel">
            <h2>Doctor Availability (Cache-Invalidating Toggle)</h2>
            <div className="queue-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="queue-item">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="muted small">
                      {doc.specialization} · ₹{doc.consultationFee} ·{' '}
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    Toggle Availability
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
