import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@memehub/shared';
import { useForm } from 'react-hook-form';
import { AuthLayout } from '../components/AuthLayout';
import { buttonStyles } from '../components/button-styles';
import { Field, FormError } from '../components/Field';
import { useSignIn } from '../hooks/use-auth';
import { errorMessage } from '../lib/errors';
import { applyServerErrors, describeIssue } from '../lib/form-errors';

export function SignInPage() {
  const signIn = useSignIn();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(loginSchema, { error: describeIssue }),
    defaultValues: { email: '', password: '' },
  });
  const { errors } = formState;

  const submit = handleSubmit((input) =>
    signIn.mutate(input, {
      onError: (error) => {
        if (!applyServerErrors(error, ['email', 'password'], setError)) {
          setError('root', { message: errorMessage(error) });
        }
      },
    }),
  );

  return (
    <AuthLayout title="Sign in" other={{ text: 'New here?', label: 'Sign up', page: 'sign-up' }}>
      <form noValidate onSubmit={submit} className="space-y-4">
        {errors.root && <FormError>{errors.root.message}</FormError>}
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} type="email" autoComplete="email" {...register('email')} />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(control) => (
            <input
              {...control}
              type="password"
              autoComplete="current-password"
              {...register('password')}
            />
          )}
        </Field>
        <button
          type="submit"
          disabled={signIn.isPending}
          className={`${buttonStyles.primary} w-full`}
        >
          Sign in
        </button>
      </form>
    </AuthLayout>
  );
}
