import { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Mail, Lock, UtensilsCrossed, Armchair, DoorOpen } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Animation state - cycles every 10 seconds through food, table, hall
  const [currentScene, setCurrentScene] = useState(0);
  const scenes = [
    { icon: UtensilsCrossed, label: 'Delicious Food', color: 'from-orange-400 to-red-500', bgColor: 'bg-orange-50' },
    { icon: Armchair, label: 'Comfortable Tables', color: 'from-blue-400 to-indigo-500', bgColor: 'bg-blue-50' },
    { icon: DoorOpen, label: 'Elegant Halls', color: 'from-purple-400 to-pink-500', bgColor: 'bg-purple-50' }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentScene((prev) => (prev + 1) % scenes.length);
    }, 10000); // Change every 10 seconds
    
    return () => clearInterval(interval);
  }, []);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  const CurrentIcon = scenes[currentScene].icon;
  const currentSceneData = scenes[currentScene];

  return (
    <div className={`min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-1000 ${currentSceneData.bgColor}`}>
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 transform transition-all duration-500 hover:scale-[1.02]">
        {/* Animated Header Section */}
        <div className="text-center mb-8">
          {/* Animated Icon Container */}
          <div className="relative h-24 mb-4 flex items-center justify-center">
            <div 
              key={currentScene}
              className={`absolute inset-0 flex items-center justify-center animate-fade-in`}
            >
              <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${currentSceneData.color} flex items-center justify-center shadow-lg animate-bounce-slow`}>
                <CurrentIcon className="h-10 w-10 text-white" />
              </div>
            </div>
          </div>
          
          {/* Animated Label */}
          <div className="h-8 overflow-hidden">
            <p 
              key={`label-${currentScene}`}
              className="text-lg font-medium text-gray-600 animate-slide-up"
            >
              {currentSceneData.label}
            </p>
          </div>
          
          {/* Scene Indicators */}
          <div className="flex justify-center gap-2 mt-3">
            {scenes.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentScene(idx)}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  idx === currentScene 
                    ? `w-6 bg-gradient-to-r ${currentSceneData.color}` 
                    : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>
          
          <h2 className="text-3xl font-bold text-gray-900 mt-4">Welcome Back</h2>
          <p className="mt-2 text-gray-600">Sign in to your account</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 text-white py-2 px-4 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Don't have an account?{' '}
          <Link to="/register" className="text-orange-600 hover:text-orange-700 font-medium">
            Sign up
          </Link>
        </p>

        {/* CSS Animations */}
        <style>{`
          @keyframes fadeIn {
            from { opacity: 0; transform: scale(0.8); }
            to { opacity: 1; transform: scale(1); }
          }
          
          @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          
          @keyframes bounceSlow {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
          
          .animate-fade-in {
            animation: fadeIn 0.6s ease-out;
          }
          
          .animate-slide-up {
            animation: slideUp 0.6s ease-out;
          }
          
          .animate-bounce-slow {
            animation: bounceSlow 2s ease-in-out infinite;
          }
        `}</style>
      </div>
    </div>
  );
};

export default Login;
