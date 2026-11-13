import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import type { SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { FieldError } from './CreateAccountForm';
import { ErrorBanner } from './AuthCard';

const schemaSignIn = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type SignInFormProps = {
  onSubmit: (email: string, password: string) => void;
  loading: boolean;
  error: string | null;
  initialValues?: SignInFormValues | null;
};

type SignInFormValues = z.infer<typeof schemaSignIn>;

export default function SignInForm({ onSubmit, loading, error, initialValues }: SignInFormProps) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(schemaSignIn),
  });

  useEffect(() => {
    if (initialValues) {
      reset(initialValues);
    }
  }, [initialValues, reset]);

  const onSubmitForm: SubmitHandler<SignInFormValues> = (data: any) => {
    onSubmit(data.email, data.password);
    // console.log(data.email, data.password);
  };

  return (
    <form className="flex flex-col space-y-space-md" onSubmit={handleSubmit(onSubmitForm)}>
      <ErrorBanner message={error} />
      <div className="flex flex-col space-y-1.5">
        <label
          className="flex items-center justify-between font-label-md text-label-md text-text-main"
          htmlFor="campus-id"
        >
          <span>{t('auth.signIn.emailLabel', 'Campus Email / Developer ID')}</span>
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-text-muted text-headline-sm pointer-events-none">
            terminal
          </span>
          <input
            {...register('email')}
            autoComplete="username"
            className="auth-input"
            placeholder={t('auth.signIn.emailPlaceholder', 'name@nexus.com or UID')}
            type="text"
          />
        </div>
        <FieldError message={errors.email?.message} />
      </div>
      <div className="flex flex-col space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="font-label-md text-label-md text-text-main" htmlFor="master-pwd">
            {t('auth.signIn.passwordLabel', 'Master Password')}
          </label>
        </div>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-text-muted text-headline-sm pointer-events-none">
            key
          </span>
          <input
            {...register('password')}
            autoComplete="current-password"
            className="auth-input auth-input--password"
            placeholder="••••••••••••••••"
            type={showPassword ? 'text' : 'password'}
          />

          <button
            className="auth-password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            type="button"
          >
            <span className="material-symbols-outlined text-headline-sm">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>
        <FieldError message={errors.password?.message} />
      </div>

      <button className="auth-submit-button" id="submit-btn" type="submit" disabled={loading}>
        <span className="material-symbols-outlined text-headline-sm" id="btn-icon">
          {loading ? 'progress_activity' : 'login'} {/* You can animate rotation if you want! */}
        </span>
        <span id="btn-text">{loading ? t('auth.signIn.signingIn', 'Signing In...') : t('auth.signIn.submitBtn', 'Sign In to Workspace')}</span>
      </button>
    </form>
  );
}
