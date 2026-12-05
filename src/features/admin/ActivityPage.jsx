import { useState } from 'react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, FeedbackBanner, LoadingState } from '../../components/DataState';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import {
  listAuditLogs,
  listNotifications,
  markNotificationRead,
} from '../../services/settingsService';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export function ActivityPage() {
  const logsQuery = useAsyncQuery(() => listAuditLogs({ limit: 60 }), []);
  const notifQuery = useAsyncQuery(listNotifications, []);
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      notifQuery.reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    }
  };

  if (logsQuery.loading || notifQuery.loading) {
    return <LoadingState label="Loading activity logs and notifications..." />;
  }
  const err = logsQuery.error || notifQuery.error;
  if (err) {
    return (
      <ErrorState
        message={err}
        onRetry={() => {
          logsQuery.reload();
          notifQuery.reload();
        }}
      />
    );
  }

  const notifications = notifQuery.data ?? [];
  const logs = logsQuery.data ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Notifications &amp; Activity Logs</h1>
        <p className="text-sm text-muted-text">
          Real system notifications and immutable admin audit trail. Credentials and tokens are
          never logged.
        </p>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-dark-brown">Admin Notifications</h2>
        {notifications.length === 0 ? (
          <EmptyState
            title="No notifications"
            description="Only real system and operational alerts appear here."
          />
        ) : (
          <ul className="space-y-2">
            {notifications.map((n) => (
              <li
                key={n.id}
                className="bg-soft-cream border border-hairline-border p-4 flex items-center justify-between gap-4 rounded-[4px]"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge tone={n.severity === 'error' ? 'error' : 'neutral'}>{n.severity}</Badge>
                    <span className="font-semibold text-sm">{n.title}</span>
                  </div>
                  <p className="text-xs text-muted-text">{n.message}</p>
                </div>
                {!n.is_read ? (
                  <Button variant="secondary" onClick={() => handleMarkRead(n.id)}>
                    Mark read
                  </Button>
                ) : (
                  <span className="text-xs text-muted-text">Read</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-dark-brown">Audit Trail</h2>
        {logs.length === 0 ? (
          <EmptyState
            title="No activity logged yet"
            description="Changes to products, categories, stock, suppliers, coupons, content, and settings will appear here."
          />
        ) : (
          <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-hairline-border bg-white uppercase tracking-wider text-muted-text">
                <tr>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Actor</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-border">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-4 text-muted-text">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="py-2.5 px-4">{log.actor_email || 'System'}</td>
                    <td className="py-2.5 px-4 font-mono">{log.action}</td>
                    <td className="py-2.5 px-4">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
