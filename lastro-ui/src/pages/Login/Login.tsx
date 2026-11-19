import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import loginArtwork from '../../assets/lapn.svg';
import { useAuth } from '../../auth/useAuth';
import { getApiErrorMessage } from '../../services/api';
import './Login.css';

type LoginField = 'email' | 'password';
type LoginErrors = Partial<Record<LoginField, string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Login() {
  const { login, sessionError, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Entrar | Lastro';

    return () => {
      document.title = previousTitle;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: LoginErrors = {};
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      nextErrors.email = 'Informe seu e-mail.';
    } else if (!emailPattern.test(normalizedEmail)) {
      nextErrors.email = 'Digite um e-mail válido.';
    }

    if (!password) {
      nextErrors.password = 'Informe sua senha.';
    }

    setErrors(nextErrors);
    setNotice('');

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({
        email: normalizedEmail,
        senha: password,
        lembrarDeMim: rememberMe,
      });
      navigate('/', { replace: true });
    } catch (error) {
      setNotice(getApiErrorMessage(error, 'Não foi possível entrar. Verifique suas credenciais.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleUnavailableFeature(feature: string) {
    setNotice(`${feature} ainda não está disponível nesta versão.`);
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="login-page">
      <section className="login-brand-panel" aria-label="Manifesto da marca Lastro">
        <img
          className="login-brand-artwork"
          src={loginArtwork}
          alt="Paisagem à beira-mar com a marca Lastro e sua mensagem institucional"
        />
      </section>

      <section className="login-account-panel" aria-label="Acesso à conta">
        <header className="login-help">
          <span>Precisa de ajuda?</span>
          <button
            className="login-text-link"
            type="button"
            onClick={() => handleUnavailableFeature('O atendimento')}
          >
            Fale com a gente
            <ArrowUpRight aria-hidden="true" size={14} strokeWidth={1.7} />
          </button>
        </header>

        <div className="login-main">
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="login-welcome">
              <p className="login-eyebrow">BEM-VINDO AO SEU PRÓXIMO PASSO</p>
              <h1>Sua vida, em equilíbrio.</h1>
              <p className="login-description">
                Entre na sua conta e dê espaço ao que importa.
              </p>
            </div>

            <button
              className="login-google-button"
              type="button"
              disabled
              onClick={() => handleUnavailableFeature('O login com Google')}
            >
              <span className="login-google-mark" aria-hidden="true">G</span>
              <span>Continuar com Google</span>
            </button>

            <div className="login-divider" aria-hidden="true">
              <span />
              <p>ou entre com seu e-mail</p>
              <span />
            </div>

            <div
              className={`login-credentials${Object.keys(errors).length > 0 ? ' has-errors' : ''}`}
            >
              <div className="login-field">
                <label htmlFor="login-email">E-mail</label>
                <div
                  className={`login-input-wrap login-email-input${errors.email ? ' has-error' : ''}`}
                >
                  <Mail aria-hidden="true" size={18} strokeWidth={1.5} />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="marina.costa@email.com"
                    value={email}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'login-email-error' : undefined}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setErrors((current) => ({ ...current, email: undefined }));
                      setNotice('');
                    }}
                  />
                </div>
                {errors.email && (
                  <p className="login-field-error" id="login-email-error" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="login-field">
                <label htmlFor="login-password">Senha</label>
                <div
                  className={`login-input-wrap login-password-input${errors.password ? ' has-error' : ''}`}
                >
                  <LockKeyhole aria-hidden="true" size={18} strokeWidth={1.5} />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setErrors((current) => ({ ...current, password: undefined }));
                      setNotice('');
                    }}
                  />
                  <button
                    className="login-password-toggle"
                    type="button"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    {showPassword ? (
                      <Eye aria-hidden="true" size={18} strokeWidth={1.5} />
                    ) : (
                      <EyeOff aria-hidden="true" size={18} strokeWidth={1.5} />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="login-field-error" id="login-password-error" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="login-preferences">
                <label className="login-remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  <span>Lembrar de mim</span>
                </label>
                <button
                  className="login-text-link"
                  type="button"
                  onClick={() => handleUnavailableFeature('A recuperação de senha')}
                >
                  Esqueci minha senha
                </button>
              </div>
            </div>

            <div className="login-actions">
              <button className="login-submit-button" type="submit" disabled={isSubmitting}>
                <span>{isSubmitting ? 'Entrando…' : 'Entrar na minha conta'}</span>
                <ArrowRight aria-hidden="true" size={18} strokeWidth={1.5} />
              </button>
              {(notice || sessionError) && (
                <p className="login-notice" role="status">
                  {notice || sessionError}
                </p>
              )}
            </div>
          </form>
        </div>

        <footer className="login-footer">
          <div className="login-security">
            <ShieldCheck aria-hidden="true" size={15} strokeWidth={1.5} />
            <span>Seu dinheiro é pessoal. Seus dados também.</span>
          </div>
          <nav className="login-legal" aria-label="Links legais">
            <span>© 2026 Lastro</span>
            <button
              type="button"
              onClick={() => handleUnavailableFeature('Os termos de uso')}
            >
              Termos de uso
            </button>
            <button
              type="button"
              onClick={() => handleUnavailableFeature('A política de privacidade')}
            >
              Privacidade
            </button>
          </nav>
        </footer>
      </section>
    </main>
  );
}
