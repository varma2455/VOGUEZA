import React from 'react';
import { Check, X, ExternalLink } from 'lucide-react';
import { formatDate, formatDateTime } from '../lib/date';
import '../pages/Account.css';

export const ORDER_STAGES = [
  'Order Placed',
  'Atelier Processing',
  'Quality Check',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const TERMINAL_STAGE = 'Cancelled';

export function isSafeHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export function buildTimelineSteps(order) {
  const events = Array.isArray(order?.events) ? order.events : [];
  const eventByStage = new Map();
  for (const ev of events) {
    if (ev?.stage) {
      eventByStage.set(String(ev.stage).trim(), ev);
    }
  }

  const isCancelled = order?.status === TERMINAL_STAGE || eventByStage.has(TERMINAL_STAGE);

  if (isCancelled) {
    const reached = [];
    for (const stage of ORDER_STAGES) {
      const matched = eventByStage.get(stage);
      if (matched) {
        reached.push({
          stage,
          state: 'completed',
          statusText: 'Completed',
          event: matched,
        });
      }
    }
    if (reached.length === 0) {
      reached.push({
        stage: 'Order Placed',
        state: 'completed',
        statusText: 'Completed',
        event: { createdAt: order?.createdAt, location: 'VOGUEZA Atelier', note: '' },
      });
    }
    const cancelEv = eventByStage.get(TERMINAL_STAGE) || {
      createdAt: order?.createdAt,
      location: 'VOGUEZA Atelier',
      note: 'Order cancelled.',
    };
    reached.push({
      stage: TERMINAL_STAGE,
      state: 'cancelled',
      statusText: 'Cancelled',
      event: cancelEv,
    });
    return { steps: reached, progressRatio: 1 };
  }

  let currentIdx = ORDER_STAGES.indexOf(order?.status);
  if (currentIdx === -1) {
    for (let i = ORDER_STAGES.length - 1; i >= 0; i--) {
      if (eventByStage.has(ORDER_STAGES[i])) {
        currentIdx = i;
        break;
      }
    }
  }
  if (currentIdx === -1) currentIdx = 1;

  const isDelivered = currentIdx === ORDER_STAGES.length - 1;

  const steps = ORDER_STAGES.map((stage, idx) => {
    const ev = eventByStage.get(stage) || null;
    if (idx < currentIdx || (isDelivered && idx === currentIdx)) {
      return {
        stage,
        state: 'completed',
        statusText: 'Completed',
        event: ev,
      };
    }
    if (idx === currentIdx) {
      return {
        stage,
        state: 'current',
        statusText: 'Current step',
        event: ev || {
          createdAt: order?.createdAt,
          location: 'VOGUEZA Atelier',
          note: '',
        },
      };
    }
    return {
      stage,
      state: 'upcoming',
      statusText: 'Upcoming',
      event: null,
    };
  });

  const progressRatio = ORDER_STAGES.length > 1 ? currentIdx / (ORDER_STAGES.length - 1) : 0;
  return { steps, progressRatio };
}

export default function OrderTimeline({ order, verticalOnly = false }) {
  const { steps, progressRatio } = buildTimelineSteps(order);
  const safeTrackingLink = isSafeHttpUrl(order?.trackingUrl);

  return (
    <div>
      {(order?.courier || order?.trackingNumber || order?.estimatedDelivery || safeTrackingLink) && (
        <div className="tracking-courier-bar">
          <div className="tracking-courier-meta">
            {order.courier && (
              <span>
                Courier: <strong>{order.courier}</strong>
              </span>
            )}
            {order.trackingNumber && (
              <span>
                Tracking #: <strong>{order.trackingNumber}</strong>
              </span>
            )}
            {order.estimatedDelivery && (
              <span>
                Estimated delivery: <strong>{formatDate(order.estimatedDelivery)}</strong>
              </span>
            )}
          </div>
          {safeTrackingLink && (
            <a
              href={order.trackingUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="tracking-courier-link"
            >
              Track with courier <ExternalLink size={12} />
            </a>
          )}
        </div>
      )}

      <div
        className={`timeline-wrap ${verticalOnly ? 'timeline-wrap--vertical' : ''}`}
        style={{
          '--progress-ratio': progressRatio,
          '--stage-count': steps.length,
        }}
      >
        <div className="timeline-track-bg" aria-hidden="true">
          <div className="timeline-track-fill" />
        </div>
        <ol className="timeline-list">
          {steps.map((step) => (
            <li key={step.stage} className={`timeline-step timeline-step--${step.state}`}>
              <span className={`timeline-dot timeline-dot--${step.state}`} aria-hidden="true">
                {step.state === 'completed' && <Check size={13} strokeWidth={2.4} />}
                {step.state === 'cancelled' && <X size={13} strokeWidth={2.4} />}
              </span>
              <div className="timeline-step-body">
                <span className="sr-only">{step.statusText}: </span>
                <span className="timeline-stage-name">{step.stage}</span>
                {step.event?.createdAt && step.state !== 'upcoming' && (
                  <span className="timeline-step-time">{formatDateTime(step.event.createdAt)}</span>
                )}
                {step.event?.location && step.state !== 'upcoming' && (
                  <span className="timeline-step-location">{step.event.location}</span>
                )}
                {step.event?.note && step.state !== 'upcoming' && (
                  <span className="timeline-step-note">{step.event.note}</span>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
