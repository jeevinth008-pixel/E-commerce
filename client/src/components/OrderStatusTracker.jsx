import { Clock, CheckCircle2, Truck, PackageCheck, XCircle } from 'lucide-react';

const STEPS = [
  { key: 'Pending', label: 'Pending', icon: Clock },
  { key: 'Confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'Shipped', label: 'Shipped', icon: Truck },
  { key: 'Delivered', label: 'Delivered', icon: PackageCheck },
];

export default function OrderStatusTracker({ status }) {
  if (status === 'Cancelled') {
    return (
      <div
        style={{
          marginTop: 14,
          padding: '12px 16px',
          borderRadius: 12,
          background: 'var(--danger-bg)',
          color: 'var(--danger)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontWeight: 600,
          fontSize: '0.9rem',
        }}
      >
        <XCircle size={18} />
        <span>This order has been cancelled.</span>
      </div>
    );
  }

  const activeIdx = STEPS.findIndex((s) => s.key === status);

  return (
    <div className="status-stepper">
      {STEPS.map((step, index) => {
        const Icon = step.icon;
        const isDone = index <= activeIdx;
        return (
          <div key={step.key} className={`step-item ${isDone ? 'done' : ''}`}>
            <div className="step-dot">
              <Icon size={14} />
            </div>
            <span>{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}
