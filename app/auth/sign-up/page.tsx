import SignUpForm from "../_components/sign-up-form";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-8">
      <div className="w-full max-w-md">
        <SignUpForm />
      </div>
    </main>
  );
}