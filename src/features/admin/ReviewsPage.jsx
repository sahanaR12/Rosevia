import { useState } from 'react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import {
  EmptyState,
  ErrorState,
  FeedbackBanner,
  LoadingState,
  NoResultsState,
} from '../../components/DataState';
import { SelectInput } from '../../components/FormFields';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { listReviews, moderateReview } from '../../services/salesService';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

const REVIEW_TONE = {
  approved: 'success',
  pending: 'warning',
  hidden: 'neutral',
  rejected: 'error',
};

export function ReviewsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const {
    data: reviews,
    loading,
    error,
    reload,
  } = useAsyncQuery(() => listReviews({ status: statusFilter }), [statusFilter]);
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });

  const handleModerate = async (reviewId, status) => {
    try {
      await moderateReview(reviewId, status);
      setFeedback({ tone: 'success', message: `Review marked as ${status}.` });
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    }
  };

  if (loading) return <LoadingState label="Loading product reviews..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = reviews ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Review Moderation</h1>
        <p className="text-sm text-muted-text">
          Approve, hide, or reject authentic customer reviews. All moderation actions are logged.
        </p>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      <div className="w-full sm:w-52">
        <SelectInput
          label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All reviews</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="hidden">Hidden</option>
          <option value="rejected">Rejected</option>
        </SelectInput>
      </div>

      {list.length === 0 && statusFilter === 'all' ? (
        <EmptyState
          title="No reviews submitted yet"
          description="Authentic customer reviews will appear here once submitted on the storefront."
        />
      ) : list.length === 0 ? (
        <NoResultsState onReset={() => setStatusFilter('all')} />
      ) : (
        <div className="space-y-3">
          {list.map((rev) => (
            <article
              key={rev.id}
              className="bg-soft-cream border border-hairline-border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[4px]"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{rev.product?.name || 'Product'}</span>
                  <Badge tone={REVIEW_TONE[rev.status] || 'neutral'}>{rev.status}</Badge>
                  <span className="text-xs text-muted-text">Rating: {rev.rating}/5</span>
                </div>
                {rev.title ? <p className="font-medium text-sm">{rev.title}</p> : null}
                <p className="text-sm text-dark-brown">{rev.body}</p>
                <p className="text-xs text-muted-text">
                  By {rev.author_name} · {formatDateTime(rev.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button variant="primary" onClick={() => handleModerate(rev.id, 'approved')}>
                  Approve
                </Button>
                <Button variant="secondary" onClick={() => handleModerate(rev.id, 'hidden')}>
                  Hide
                </Button>
                <Button variant="ghost" onClick={() => handleModerate(rev.id, 'rejected')}>
                  Reject
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
