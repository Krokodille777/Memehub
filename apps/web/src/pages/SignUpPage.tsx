import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '@memehub/shared';
import { useForm } from 'react-hook-form';
import { AuthLayout } from '../components/AuthLayout';
import { buttonStyles } from '../components/button-styles';
import { Field, FormError } from '../components/Field';
import { useSignUp } from '../hooks/use-auth';
import { errorMessage } from '../lib/errors';
import { applyServerErrors, describeIssue } from '../lib/form-errors';

export function SignUpPage() {
  const signUp = useSignUp();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(registerSchema, { error: describeIssue }),
    defaultValues: { username: '', email: '', password: '' },
  });
  const { errors } = formState;

  const submit = handleSubmit((input) =>
    signUp.mutate(input, {
      onError: (error) => {
        if (!applyServerErrors(error, ['username', 'email', 'password'], setError)) {
          setError('root', { message: errorMessage(error) });
        }
      },
    }),
  );

  return (
    <AuthLayout
      title="Sign up"
      other={{ text: 'Already have an account?', label: 'Sign in', page: 'sign-in' }}
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        {errors.root && <FormError>{errors.root.message}</FormError>}
        <Field
          label="Username"
          hint="3 to 20 letters, numbers or underscores."
          error={errors.username?.message}
        >
          {(control) => (
            <input
              {...control}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              {...register('username')}
            />
          )}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} type="email" autoComplete="email" {...register('email')} />
          )}
        </Field>
        <Field label="Password" hint="At least 8 characters." error={errors.password?.message}>
          {(control) => (
            <input
              {...control}
              type="password"
              autoComplete="new-password"
              {...register('password')}
            />
          )}
        </Field>
        <button
          type="submit"
          disabled={signUp.isPending}
          className={`${buttonStyles.primary} w-full`}
        >
          Sign up
        </button>
      </form>
    </AuthLayout>
  );
}
