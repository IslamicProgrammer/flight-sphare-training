import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plane, Eye, EyeOff } from 'lucide-react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Заполните все поля');
      return;
    }
    setLoading(true);
    try {
      const err = await login(email, password);
      if (err) {
        setError(err);
        setLoading(false);
      } else {
        navigate('/');
      }
    } catch (e: any) {
      setError(e?.message || 'Ошибка входа');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 gradient-primary items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="absolute rounded-full border border-primary-foreground/20"
              style={{
                width: `${200 + i * 150}px`, height: `${200 + i * 150}px`,
                top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
              }}
            />
          ))}
        </div>
        <div className="text-center z-10 px-12">
          <div className="w-20 h-20 rounded-2xl bg-primary-foreground/10 backdrop-blur flex items-center justify-center mx-auto mb-8">
            <Plane className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-bold text-primary-foreground mb-4">Flight Sphere Training</h1>
          <p className="text-primary-foreground/80 text-lg max-w-md">
            Информационная система управления подготовкой и квалификацией лётного состава
          </p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Plane className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold text-foreground">Flight Sphere Training</span>
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-1">Вход в систему</h2>
          <p className="text-muted-foreground mb-8">Введите учётные данные для продолжения</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Email / Логин</label>
              <Input
                type="email"
                placeholder="user@competence.local"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="h-11 rounded-lg"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Пароль</label>
              <div className="relative">
                <Input
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="h-11 rounded-lg pr-10"
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}
                  className="rounded border-input" />
                <span className="text-muted-foreground">Запомнить меня</span>
              </label>
              <button type="button" className="text-sm text-primary hover:underline">
                Забыли пароль?
              </button>
            </div>

            {error && (
              <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full h-11 rounded-lg text-base font-semibold" disabled={loading}>
              {loading ? 'Вход...' : 'Войти'}
            </Button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default Login;
