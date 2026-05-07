import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiShieldCheck, HiUser, HiLockClosed } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(username, password);
      toast.success('Login successful!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Floating orbs */}
      <div className="floating-orb" style={{ width: 320, height: 320, background: '#3b82f6', top: '10%', left: '10%', animationDelay: '0s' }} />
      <div className="floating-orb" style={{ width: 260, height: 260, background: '#8b5cf6', top: '60%', right: '10%', animationDelay: '-7s' }} />
      <div className="floating-orb" style={{ width: 220, height: 220, background: '#06b6d4', bottom: '10%', left: '40%', animationDelay: '-14s' }} />

      <div className="auth-card animate-fade-in">
        {/* Logo */}
        <div className="logo-box">
          <HiShieldCheck style={{ fontSize: '2rem', color: '#fff' }} />
        </div>
        <h1>Welcome Back</h1>
        <p className="subtitle">Sign in to NetGuard Dashboard</p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Username</label>
            <div style={{ position: 'relative' }}>
              <HiUser className="input-icon" />
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username"
                style={{ paddingLeft: 42 }}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <HiLockClosed className="input-icon" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                style={{ paddingLeft: 42 }}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-glow"
            style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: '0.9rem', marginTop: 4 }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="divider">
          Don't have an account?{' '}
          <Link to="/register">Create Account</Link>
        </div>
      </div>
    </div>
  );
}
