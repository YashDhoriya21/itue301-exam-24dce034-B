const STATUS_COLORS = {
  booked: { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' },
  'checked-in': { bg: '#ccfbf1', color: '#0f766e', border: '#5eead4' },
  'in-consultation': { bg: '#ffedd5', color: '#c2410c', border: '#fdba74' },
  completed: { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
  cancelled: { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
};

const formatDateDDMMYYYY = (value) => {
  if (!value) return 'N/A';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const dd = String(parsed.getUTCDate()).padStart(2, '0');
  const mm = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <article className="appointment-card">
      <div className="card-header">
        <div>
          <span className="appt-no">{appointmentNo}</span>
          <h3 className="doctor-name">{doctorName}</h3>
        </div>

        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span
            className="status-pill"
            style={{
              backgroundColor: statusStyle.bg,
              color: statusStyle.color,
              borderColor: statusStyle.border,
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="card-meta">
        <div>
          <span className="meta-label">Date</span>
          <span className="meta-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="meta-label">Time Slot</span>
          <span className="meta-value">{timeSlot}</span>
        </div>
        <div>
          <span className="meta-label">Visit Type</span>
          <span className="meta-value">{visitType}</span>
        </div>
        <div>
          <span className="meta-label">Fee</span>
          <span className="meta-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
