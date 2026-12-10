import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <Link to={user ? '/test' : '/login'} className="navbar-brand">
          Online Assessment
        </Link>

        {user ? (
          <nav className="navbar-nav" aria-label="Main navigation">
            <div className="navbar-links">
              <Link
                to="/test"
                className={`nav-link ${isActive('/test') ? 'active' : ''}`}
              >
                Take Test
              </Link>
              <Link
                to="/history"
                className={`nav-link ${isActive('/history') ? 'active' : ''}`}
              >
                History
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`nav-link ${isActive('/admin') ? 'active' : ''}`}
                >
                  Admin
                </Link>
              )}
            </div>

            <div className="navbar-user">
              <span className="user-badge">
                {user.name}
                {user.role === 'admin' && <span className="role-tag">Admin</span>}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-outline btn-sm"
              >
                Logout
              </button>
            </div>
          </nav>
        ) : (
          <nav className="navbar-links" aria-label="Auth navigation">
            <Link
              to="/login"
              className={`nav-link ${isActive('/login') ? 'active' : ''}`}
            >
              Login
            </Link>
            <Link
              to="/signup"
              className={`nav-link ${isActive('/signup') ? 'active' : ''}`}
            >
              Sign Up
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Navbar;
