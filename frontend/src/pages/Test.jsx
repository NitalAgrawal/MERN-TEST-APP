import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import Timer from '../components/Timer';

const Test = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [expiredAttemptId, setExpiredAttemptId] = useState(null);

  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [expiryTime, setExpiryTime] = useState(null);
  const [serverTime, setServerTime] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const submittingRef = useRef(false);
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const applyActivePayload = (data) => {
    setAttemptId(data.attemptId);
    setQuestions(data.questions || []);
    setAnswers(data.answers || {});
    setExpiryTime(data.expiryTime);
    setServerTime(data.serverTime);
    setCurrentIndex(0);
    setExpiredAttemptId(null);
    setNotice('');
    setError('');
  };

  useEffect(() => {
    const checkActiveAttempt = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/test/active');
        if (data.active) {
          applyActivePayload(data);
        } else if (data.expiredAttemptId) {
          setExpiredAttemptId(data.expiredAttemptId);
          setNotice(
            data.message ||
              'Your previous test attempt expired and was automatically submitted.'
          );
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to check active test status.');
      } finally {
        setLoading(false);
      }
    };

    checkActiveAttempt();
  }, []);

  const handleStartTest = async () => {
    setStarting(true);
    setError('');
    setNotice('');
    try {
      const { data } = await api.post('/test/start');
      applyActivePayload(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start test. Please try again.');
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = async (questionId, option) => {
    if (submittingRef.current) return;

    setAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));

    try {
      await api.put('/test/answer', {
        attemptId,
        questionId,
        selectedOption: option,
      });
    } catch (err) {
      const errData = err.response?.data;
      if (errData?.expired && errData?.attemptId) {
        setError(errData.message || 'Test time has expired.');
        navigate(`/result/${errData.attemptId}`);
      }
    }
  };

  const submitCurrentTest = useCallback(async () => {
    if (!attemptId || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setShowConfirmModal(false);
    setError('');

    try {
      await api.post('/test/submit', {
        attemptId,
        answers: answersRef.current,
      });
      navigate(`/result/${attemptId}`);
    } catch (err) {
      const errData = err.response?.data;
      if (errData?.expired && errData?.attemptId) {
        navigate(`/result/${errData.attemptId}`);
        return;
      }
      setError(errData?.message || 'Failed to submit test. Please try again.');
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [attemptId, navigate]);

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="Loading test" />
        <p className="muted-text">Checking for active test session...</p>
      </div>
    );
  }

  if (!attemptId || questions.length === 0) {
    return (
      <div className="container page-section">
        <div className="card start-card">
          <h1>Online Assessment</h1>
          <p className="muted-text">
            Please read the instructions carefully before starting your test.
          </p>

          {notice && (
            <div className="alert alert-info" role="status">
              <span>{notice}</span>
              {expiredAttemptId && (
                <div style={{ marginTop: '0.5rem' }}>
                  <Link to={`/result/${expiredAttemptId}`} className="btn btn-outline btn-sm">
                    View Expired Attempt Result
                  </Link>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <ul className="rules-list">
            <li>The test contains exactly <strong>10 multiple-choice questions</strong>.</li>
            <li>You have <strong>10 minutes</strong> to complete the assessment.</li>
            <li>The timer continues running even if you refresh or close the browser.</li>
            <li>When time reaches zero, your test is submitted automatically.</li>
            <li>You can navigate freely between questions and update your answers before submitting.</li>
          </ul>

          <div className="start-actions">
            <button
              type="button"
              onClick={handleStartTest}
              className="btn btn-primary"
              disabled={starting}
            >
              {starting ? 'Starting Test...' : 'Start Test'}
            </button>
            <Link to="/history" className="btn btn-outline">
              View Past Attempts
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q._id])).length;
  const selectedAnswer = answers[currentQuestion._id] || '';

  return (
    <div className="container page-section">
      <div className="test-header card">
        <div>
          <span className="question-counter">
            Question {currentIndex + 1} of {questions.length}
          </span>
          <p className="muted-text small-text">
            {answeredCount} of {questions.length} answered
          </p>
        </div>

        <Timer
          expiryTime={expiryTime}
          serverTime={serverTime}
          onExpire={submitCurrentTest}
        />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="test-layout">
        <aside className="card nav-panel" aria-label="Question navigation">
          <h2>Questions</h2>
          <div className="nav-grid">
            {questions.map((q, index) => {
              const isAnswered = Boolean(answers[q._id]);
              const isCurrent = index === currentIndex;
              return (
                <button
                  key={q._id}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  disabled={submitting}
                  className={`nav-num ${isAnswered ? 'answered' : 'unanswered'} ${
                    isCurrent ? 'current' : ''
                  }`}
                  aria-label={`Go to question ${index + 1}${
                    isAnswered ? ' (answered)' : ' (unanswered)'
                  }`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>

          <div className="nav-legend">
            <span className="legend-item">
              <span className="legend-dot answered" /> Answered
            </span>
            <span className="legend-item">
              <span className="legend-dot unanswered" /> Unanswered
            </span>
            <span className="legend-item">
              <span className="legend-dot current" /> Current
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Test'}
          </button>
        </aside>

        <section className="card question-card" aria-live="polite">
          <h2 className="question-text">{currentQuestion.questionText}</h2>

          <div className="options-list" role="radiogroup" aria-label="Answer options">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedAnswer === option;
              return (
                <label
                  key={`${currentQuestion._id}-${idx}`}
                  className={`option-item ${isSelected ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`question-${currentQuestion._id}`}
                    value={option}
                    checked={isSelected}
                    onChange={() => handleSelectOption(currentQuestion._id, option)}
                    disabled={submitting}
                  />
                  <span className="option-letter">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span className="option-text">{option}</span>
                </label>
              );
            })}
          </div>

          <div className="question-controls">
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0 || submitting}
              className="btn btn-outline"
            >
              Previous
            </button>

            <div className="question-controls-right">
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                  }
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Submitting...' : 'Finish & Submit'}
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {showConfirmModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="card modal-card">
            <h2 id="confirm-title">Submit Assessment?</h2>
            <p className="muted-text">
              You have answered <strong>{answeredCount}</strong> of{' '}
              <strong>{questions.length}</strong> questions.
              {answeredCount < questions.length &&
                ' Unanswered questions will be marked as unanswered.'}
            </p>
            <p className="muted-text small-text">
              Once submitted, you cannot change your answers.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="btn btn-outline"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitCurrentTest}
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Test;
