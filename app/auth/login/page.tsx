import LoginForm from "../_components/login-form";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-8">
      <div className="w-full max-w-md">
        <LoginForm />
      </div>
    </main>
  );
}