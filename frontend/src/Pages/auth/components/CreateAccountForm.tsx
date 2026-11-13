
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import type { SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ErrorBanner } from './AuthCard';

export function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <span className="text-xs text-red-400 mt-1 pl-1">{message}</span>;
}

const schemaSignUp = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  // enforce the input  to the role
  // role: z.enum(['USER', 'ADMIN'], {
  //   message: 'Role must be either USER or ADMIN',
  // }),
  // roleTitle: z.string().min(1, 'Role title is required'), // need to specify more
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
// Zod automatically creates the type for you based on the schema!
type SignUpFormValues = z.infer<typeof schemaSignUp>;

type SignUpProps = {
  onSubmit: (username: string, email: string, password: string) => void;
  loading: boolean;
  error: string | null;
};

export default function CreateAccountForm({ onSubmit, loading, error }: SignUpProps) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(schemaSignUp),
  });

  const onSubmitForm: SubmitHandler<SignUpFormValues> = (data) => {
    onSubmit(data.username, data.email, data.password);
  };

  return (
    <form className="flex flex-col space-y-space-md" onSubmit={handleSubmit(onSubmitForm)}>
      <ErrorBanner message={error} />
      <div className="flex flex-col space-y-1.5">
        <label
          className="flex items-center justify-between font-label-md text-label-md text-text-main"
          htmlFor="username"
        >
          <span>{t('auth.signUp.usernameLabel', 'Username')}</span>
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-text-muted text-headline-sm pointer-events-none">
            person
          </span>
          <input {...register('username')} autoComplete="username" className="auth-input" placeholder="Falco" type="text" />
        </div>
        <FieldError message={errors.username?.message} />
      </div>

      <div className="flex flex-col space-y-1.5">
        <label
          className="flex items-center justify-between font-label-md text-label-md text-text-main"
          htmlFor="campus-id"
        >
          <span>{t('auth.signUp.emailLabel', 'Campus Email')}</span>
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-text-muted text-headline-sm pointer-events-none">
            terminal
          </span>
          <input
            {...register('email')}
            autoComplete="email"
            className="auth-input"
            placeholder="name@nexus.com"
            type="text"
          />
        </div>
        <FieldError message={errors.email?.message} />
      </div>
      <div className="flex flex-col space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="font-label-md text-label-md text-text-main" htmlFor="master-pwd">
            {t('auth.signUp.passwordLabel', 'Master Password')}
          </label>
        </div>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-text-muted text-headline-sm pointer-events-none">
            key
          </span>
          <input
            className="auth-input auth-input--password"
            {...register('password')}
            autoComplete="new-password"
            id="password"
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
      {/* <!-- ************************************************************************************************************************************************************************************************************************************************************************************************************************************** --> */}
      <button className="auth-submit-button" id="submit-btn" type="submit" disabled={loading}>
        <span className="material-symbols-outlined text-headline-sm" id="btn-icon">
          {loading ? 'progress_activity' : 'person_add'}
        </span>
        <span id="btn-text">{loading ? t('auth.signUp.creatingAccount', 'Creating Account...') : t('auth.signUp.submitBtn', 'Create Workspace Account')}</span>
      </button>
      {/* <!-- ************************************************************************************************************************************************************************************************************************************************************************************************************************************** --> */}
    </form>
  );
}
