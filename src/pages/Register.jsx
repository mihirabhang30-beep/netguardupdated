import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiShieldCheck, HiUser, HiMail, HiLockClosed } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register(form.username, form.email, form.password);
      toast.success('Registration successful! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="auth-page">
      <div className="floating-orb" style={{ width: 320, height: 320, background: '#3b82f6', top: '10%', left: '10%', animationDelay: '0s' }} />
      <div className="floating-orb" style={{ width: 260, height: 260, background: '#8b5cf6', top: '60%', right: '10%', animationDelay: '-7s' }} />
      <div className="floating-orb" style={{ width: 220, height: 220, background: '#06b6d4', bottom: '10%', left: '40%', animationDelay: '-14s' }} />

      <div className="auth-card animate-fade-in">
        <div className="logo-box">
          <HiShieldCheck style={{ fontSize: '2rem', color: '#fff' }} />
        </div>
        <h1>Create Account</h1>
        <p className="subtitle">Join NetGuard Security Platform</p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Username</label>
            <div style={{ position: 'relative' }}>
              <HiUser className="input-icon" />
              <input type="text" value={form.username} onChange={update('username')} placeholder="Choose username" style={{ paddingLeft: 42 }} required />
            </div>
          </div>
          <div className="input-group">
            <label>Email</label>
            <div style={{ position: 'relative' }}>
              <HiMail className="input-icon" />
              <input type="email" value={form.email} onChange={update('email')} placeholder="your@email.com" style={{ paddingLeft: 42 }} required />
            </div>
          </div>
          <div className="input-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <HiLockClosed className="input-icon" />
              <input type="password" value={form.password} onChange={update('password')} placeholder="Min 6 characters" style={{ paddingLeft: 42 }} required />
            </div>
          </div>
          <div className="input-group">
            <label>Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <HiLockClosed className="input-icon" />
              <input type="password" value={form.confirm} onChange={update('confirm')} placeholder="Re-enter password" style={{ paddingLeft: 42 }} required />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-glow" style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: '0.9rem', marginTop: 4 }}>
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <div className="divider">
          Already have an account?{' '}
          <Link to="/login">Sign In</Link>
        </div>
      </div>
    </div>
  );
}
