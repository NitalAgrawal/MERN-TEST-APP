import { useEffect, useState } from 'react';
import api from '../services/api';

const EMPTY_FORM = {
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: '',
};

const AdminDashboard = () => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchQuestions = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/questions');
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load questions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const handleOptionChange = (index, value) => {
    setForm((prev) => {
      const prevOpt = prev.options[index];
      const nextOptions = [...prev.options];
      nextOptions[index] = value;

      const nextCorrect =
        prev.correctAnswer === prevOpt ? value : prev.correctAnswer;

      return {
        ...prev,
        options: nextOptions,
        correctAnswer: nextCorrect,
      };
    });
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEditClick = (question) => {
    setError('');
    setSuccess('');
    setEditingId(question._id);
    setForm({
      questionText: question.questionText,
      options: [...question.options],
      correctAnswer: question.correctAnswer,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const payload = {
      questionText: form.questionText.trim(),
      options: form.options.map((opt) => opt.trim()),
      correctAnswer: form.correctAnswer.trim(),
    };

    if (payload.questionText.length < 3) {
      setError('Question text must be at least 3 characters long.');
      return;
    }
    if (payload.options.some((opt) => opt.length === 0)) {
      setError('All four options are required.');
      return;
    }
    if (new Set(payload.options).size !== 4) {
      setError('All four options must be unique.');
      return;
    }
    if (!payload.options.includes(payload.correctAnswer)) {
      setError('Please select a valid correct answer from the four options.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/admin/questions/${editingId}`, payload);
        setQuestions((prev) =>
          prev.map((q) => (q._id === editingId ? data.question : q))
        );
        setSuccess('Question updated successfully.');
      } else {
        const { data } = await api.post('/admin/questions', payload);
        setQuestions((prev) => [data.question, ...prev]);
        setSuccess('Question added successfully.');
      }
      resetForm();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this question?')) {
      return;
    }

    setDeletingId(id);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/admin/questions/${id}`);
      setQuestions((prev) => prev.filter((q) => q._id !== id));
      if (editingId === id) {
        resetForm();
      }
      setSuccess('Question deleted successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete question.');
    } finally {
      setDeletingId(null);
    }
  };

  const trimmedOptions = form.options.map((o) => o.trim()).filter(Boolean);

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="muted-text">Manage multiple-choice questions for the online test.</p>
        </div>
        <span className="badge badge-neutral">
          Total Questions: {questions.length}
        </span>
      </div>

      {!loading && questions.length < 10 && (
        <div className="alert alert-info" role="status">
          At least 10 questions are required for users to start a test. Currently{' '}
          <strong>{questions.length}</strong> available.
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <div className="card admin-form-card">
        <h2>{editingId ? 'Edit Question' : 'Add New Question'}</h2>

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-group">
            <label htmlFor="question-text">Question Text</label>
            <textarea
              id="question-text"
              rows={3}
              value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })}
              placeholder="Enter the multiple-choice question..."
              disabled={saving}
              required
            />
          </div>

          <div className="options-input-grid">
            {form.options.map((opt, idx) => (
              <div key={idx} className="form-group">
                <label htmlFor={`option-${idx}`}>Option {idx + 1}</label>
                <input
                  id={`option-${idx}`}
                  type="text"
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Enter option ${idx + 1}`}
                  disabled={saving}
                  required
                />
              </div>
            ))}
          </div>

          <div className="form-group">
            <label htmlFor="correct-answer">Correct Answer</label>
            <select
              id="correct-answer"
              value={form.correctAnswer}
              onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
              disabled={saving}
              required
            >
              <option value="">Select the correct option</option>
              {trimmedOptions.map((opt, idx) => (
                <option key={`${opt}-${idx}`} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingId
                ? 'Update Question'
                : 'Add Question'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="btn btn-outline"
                disabled={saving}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <h2 className="section-title">All Questions</h2>

      {loading ? (
        <div className="page-center">
          <div className="spinner" aria-label="Loading questions" />
          <p className="muted-text">Loading questions...</p>
        </div>
      ) : questions.length === 0 ? (
        <div className="card empty-state">
          <p className="muted-text">No questions added yet. Use the form above to add one.</p>
        </div>
      ) : (
        <div className="admin-questions-list">
          {questions.map((q, index) => (
            <div key={q._id} className="card admin-question-card">
              <div className="admin-question-header">
                <span className="review-number">#{index + 1}</span>
                <span className="muted-text small-text">
                  Added {new Date(q.createdAt).toLocaleDateString()}
                </span>
              </div>

              <p className="review-question">{q.questionText}</p>

              <ul className="admin-options-list">
                {q.options.map((opt, optIdx) => {
                  const isCorrect = opt === q.correctAnswer;
                  return (
                    <li
                      key={`${q._id}-opt-${optIdx}`}
                      className={`admin-option-item ${isCorrect ? 'is-correct' : ''}`}
                    >
                      <span>{opt}</span>
                      {isCorrect && <span className="tag tag-correct">Correct</span>}
                    </li>
                  );
                })}
              </ul>

              <div className="admin-question-actions">
                <button
                  type="button"
                  onClick={() => handleEditClick(q)}
                  className="btn btn-outline btn-sm"
                  disabled={deletingId === q._id}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(q._id)}
                  className="btn btn-danger btn-sm"
                  disabled={deletingId === q._id}
                >
                  {deletingId === q._id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
