import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const formatDuration = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
};

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/results/history');
        setHistory(data.history || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load test history.');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="Loading history" />
        <p className="muted-text">Loading your test history...</p>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Test History</h1>
          <p className="muted-text">Your completed test attempts, newest first.</p>
        </div>
        <Link to="/test" className="btn btn-primary">
          Take New Test
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!error && history.length === 0 ? (
        <div className="card empty-state">
          <h2>No Completed Attempts Yet</h2>
          <p className="muted-text">
            Once you complete an assessment, your scores and details will appear here.
          </p>
          <Link to="/test" className="btn btn-primary">
            Start Your First Test
          </Link>
        </div>
      ) : (
        <div className="card table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Attempt</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Score</th>
                  <th>Correct</th>
                  <th>Wrong</th>
                  <th>Time Taken</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => {
                  const submittedDate = new Date(item.submittedAt);
                  return (
                    <tr key={item.attemptId}>
                      <td>#{item.attemptNumber}</td>
                      <td>{submittedDate.toLocaleDateString()}</td>
                      <td>
                        {submittedDate.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td>
                        <strong>
                          {item.score} / {item.totalQuestions}
                        </strong>
                      </td>
                      <td className="text-success">{item.correctCount}</td>
                      <td className="text-danger">{item.wrongCount}</td>
                      <td>{formatDuration(item.timeTaken)}</td>
                      <td>
                        <Link
                          to={`/result/${item.attemptId}`}
                          className="btn btn-outline btn-sm"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default History;
