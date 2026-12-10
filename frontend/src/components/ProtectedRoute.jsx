import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="Loading" />
        <p className="muted-text">Verifying session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return (
      <div className="container page-section">
        <div className="card empty-state">
          <h2>Access Denied</h2>
          <p className="muted-text">
            You do not have administrator permissions to view this page.
          </p>
          <Link to="/test" className="btn btn-primary">
            Back to Test
          </Link>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
