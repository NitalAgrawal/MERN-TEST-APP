import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';

const formatDuration = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
};

const Result = () => {
  const { attemptId } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchResult = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/results/${attemptId}`);
        setResult(data.result);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load test result.');
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [attemptId]);

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="Loading result" />
        <p className="muted-text">Loading your test result...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container page-section">
        <div className="card empty-state">
          <div className="alert alert-error" role="alert">
            {error}
          </div>
          <Link to="/history" className="btn btn-primary">
            Go to History
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Test Result</h1>
          <p className="muted-text">
            Submitted on {new Date(result.submittedAt).toLocaleString()}
          </p>
        </div>
        <div className="header-actions">
          <Link to="/test" className="btn btn-primary">
            Take New Test
          </Link>
          <Link to="/history" className="btn btn-outline">
            Test History
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <span className="stat-label">Final Score</span>
          <span className="stat-value">
            {result.score} / {result.totalQuestions}
          </span>
        </div>
        <div className="card stat-card stat-correct">
          <span className="stat-label">Correct</span>
          <span className="stat-value">{result.correctCount}</span>
        </div>
        <div className="card stat-card stat-wrong">
          <span className="stat-label">Wrong</span>
          <span className="stat-value">{result.wrongCount}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Unanswered</span>
          <span className="stat-value">{result.unansweredCount}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Time Taken</span>
          <span className="stat-value">{formatDuration(result.timeTaken)}</span>
        </div>
      </div>

      <h2 className="section-title">Answer Review</h2>
      <div className="review-list">
        {result.breakdown.map((item, idx) => {
          const statusClass = item.isUnanswered
            ? 'badge-neutral'
            : item.isCorrect
            ? 'badge-success'
            : 'badge-danger';
          const statusLabel = item.isUnanswered
            ? 'Unanswered'
            : item.isCorrect
            ? 'Correct'
            : 'Incorrect';

          return (
            <div key={item.questionId} className="card review-card">
              <div className="review-header">
                <span className="review-number">Question {idx + 1}</span>
                <span className={`badge ${statusClass}`}>{statusLabel}</span>
              </div>

              <p className="review-question">{item.questionText}</p>

              <div className="review-options">
                {item.options.map((opt, optIdx) => {
                  const isCorrectOpt = opt === item.correctAnswer;
                  const isSelectedOpt = opt === item.selectedAnswer;

                  let optClass = 'review-option';
                  if (isCorrectOpt) {
                    optClass += ' option-correct';
                  } else if (isSelectedOpt && !item.isCorrect) {
                    optClass += ' option-wrong';
                  }

                  return (
                    <div key={`${item.questionId}-${optIdx}`} className={optClass}>
                      <span>{opt}</span>
                      <span className="option-tags">
                        {isSelectedOpt && <span className="tag">Your Answer</span>}
                        {isCorrectOpt && <span className="tag tag-correct">Correct Answer</span>}
                      </span>
                    </div>
                  );
                })}
              </div>

              {item.options.length === 0 && (
                <div className="muted-text small-text">
                  Your Answer: {item.selectedAnswer || 'None'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Result;
