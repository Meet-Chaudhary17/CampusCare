import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Star, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { getRequestHistory, submitFeedback } from '../../services/student.service';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { formatDate } from '../../utils/helpers';

export default function Feedback() {
  const { state } = useLocation();
  if (!state?.requestId) return <FeedbackHistory />;
  return <ReviewForm key={state.requestId} requestId={state.requestId} requestTitle={state.title}
    returnTo={state.fromFeedback ? '/student/feedback' : '/student/history'} />;
}

function ReviewForm({ requestId, requestTitle, returnTo }) {
  const navigate = useNavigate();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) return;
    setSubmitting(true);
    try {
      const response = await submitFeedback(requestId, { rating, comment });
      toast.success(response.message || 'Feedback submitted successfully! Thank you.');
      navigate(returnTo, {replace:true});
    } catch (err) {
      toast.error(err.message || 'Failed to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-8 border border-slate-100 rounded-3xl shadow-sm space-y-6">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-bold text-slate-800">Rate your service</h2>
        <p className="text-xs font-semibold text-slate-400">How was the service for this request?</p>
        <p className="text-xs font-bold text-indigo-600 truncate max-w-xs mx-auto">"{requestTitle}"</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Star Rating Select Panel */}
        <div className="flex flex-col items-center justify-center gap-2">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Overall Rating</p>
          <div className="flex items-center gap-1.5 mt-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                aria-label={star + (star === 1 ? ' star' : ' stars')}
                aria-pressed={rating === star}
                type="button"
                className="focus:outline-none transition-transform hover:scale-110 active:scale-95"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
              >
                <Star
                  className={`
                    w-10 h-10 transition-all duration-100
                    ${(hoverRating || rating) >= star 
                      ? 'fill-amber-400 text-amber-700'
                      : 'text-slate-400'}
                  `}
                />
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-amber-800 mt-2">
            {!rating ? 'Choose a rating' : rating === 5 ? 'Excellent!' : rating === 4 ? 'Very Good' : rating === 3 ? 'Satisfactory' : rating === 2 ? 'Needs Improvement' : 'Unacceptable'}
          </p>
        </div>

        {/* Comment textarea */}
        <div className="flex flex-col gap-1.5 w-full">
          <label htmlFor="comment" className="text-xs font-bold text-slate-700 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-slate-400" />
            Comments (Optional)
          </label>
          <textarea
            id="comment"
            rows={3}
            placeholder="What went well? What could be better?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full py-3 px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button variant="outline" onClick={() => navigate(returnTo, {replace:true})} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} disabled={!rating}>
            Submit Review
          </Button>
        </div>
      </form>
    </div>
  );
}
function FeedbackHistory() {
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const navigate = useNavigate()
  useEffect(() => {
    let active = true
    getRequestHistory({ page, limit:8, status:'COMPLETED' })
      .then(({ data }) => { if (active) setResult({ page, data }) })
      .catch(() => { if (active) setResult({ page, failed:true }) })
    return () => { active = false }
  }, [page])
  if (result?.page !== page) return <Loader />
  if (result.failed) return <p className="panel" role="alert">Could not load completed requests. Please reload.</p>
  const { requests, pagination } = result.data
  return (
    <section className="panel review-list">
      <h2>Service feedback</h2>
      <p>Review completed work and see the ratings you’ve given.</p>
      {!requests.length && <EmptyState icon={Star} title="No completed requests yet" description="When a job is complete, you can rate it here." />}
      {requests.map(job => (
        <article key={job.id}>
          <div>
            <h3>{job.title}</h3>
            <p>{job.category.categoryName} · {formatDate(job.completedAt)}</p>
            {job.feedback?.comments && <p>{job.feedback.comments}</p>}
          </div>
          {job.feedback
            ? <strong><Star size={17} fill="currentColor" />{job.feedback.rating} / 5</strong>
            : <Button onClick={() => navigate('/student/feedback', {state:{requestId:job.id,title:job.title,fromFeedback:true}})}>Rate service</Button>}
        </article>
      ))}
      <Pagination {...pagination} onPageChange={setPage} />
    </section>
  )
}
