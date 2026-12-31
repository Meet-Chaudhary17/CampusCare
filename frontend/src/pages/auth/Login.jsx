import AuthLayout from '../../components/layout/AuthLayout';
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { validateEmail, validatePassword } from '../../utils/validators';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(() => localStorage.getItem('campuscare:identifier') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(email));
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Get the page the user tried to access before redirecting to login
  const from = location.state?.from?.pathname || null;

  const handleLogin = async (e) => {
    e.preventDefault();
    
    // Clear errors
    setErrors({});
    const newErrors = {};

    const isEmail = validateEmail(email);
    const isUsername = /^[a-zA-Z0-9_]{3,20}$/.test(email);

    if (!isEmail && !isUsername) {
      newErrors.email = 'Please enter a valid email address or username';
    }
    if (!validatePassword(password)) {
      newErrors.password = 'Password must be at least 8 characters long';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await login(email, password);
      if (rememberMe) localStorage.setItem('campuscare:identifier', email.trim());
      else localStorage.removeItem('campuscare:identifier');
      toast.success(response.message || 'Login successful!');
      
      const userObj = response.data.user;
      let role = response.data.role || userObj?.role;
      if (role === 'ADMINISTRATOR') {
        role = 'ADMIN';
      }
      
      // Redirect based on role
      if (role === 'STUDENT' && location.state?.serviceRequest) {
        navigate('/student/services', { replace: true, state: location.state.serviceRequest });
      } else if (role === 'STUDENT' && location.state?.trackRequest) {
        navigate('/student/history', { replace:true });
      } else if (from) {
        navigate(from, { replace: true });
      } else if (role === 'STUDENT') {
        navigate('/student/dashboard');
      } else if (role === 'STAFF') {
        navigate('/staff/dashboard');
      } else if (role === 'ADMIN') {
        navigate('/admin/dashboard');
      }
    } catch (err) {
      toast.error(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-800">Welcome back</h2>
        <p className="text-xs font-semibold text-slate-400 mt-1">Sign in to manage your hostel services.</p>
      </div>

      <form className="space-y-4" onSubmit={handleLogin}>
        <Input
          id="email"
          label="Email or username"
          type="text"
          icon={Mail}
          required
          placeholder="University email or username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />

        <Input
          id="password"
          label="Password"
          type="password"
          icon={Lock}
          required
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded-lg cursor-pointer"
            />
            <label htmlFor="remember-me" className="ml-2 block text-xs font-bold text-slate-500 cursor-pointer">
              Remember login ID
            </label>
          </div>

          <div className="text-xs">
            <Link to="/forgot-password" className="font-bold text-indigo-600 hover:text-indigo-700">
              Forgot password?
            </Link>
          </div>
        </div>

        <div>
          <Button type="submit" className="w-full py-3" loading={loading}>
            Sign In
          </Button>
        </div>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-6 text-center text-xs">
        <p className="font-semibold text-slate-500">
          New here?{' '}
          <Link to="/register" className="font-bold text-indigo-600 hover:text-indigo-700">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
