import useAuth from "@/utils/useAuth";

export default function LogoutPage() {
  const { signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut({
      callbackUrl: "/account/signin",
      redirect: true,
    });
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#FFF5F3] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-center font-instrument-sans text-2xl font-normal tracking-tight text-[#020617]">
          Sign out
        </h1>
        <p className="mb-8 text-center text-sm font-normal text-[#64748B]">
          Are you sure you want to sign out?
        </p>

        <button
          onClick={handleSignOut}
          className="w-full rounded-md bg-[#FF8B7B] px-4 py-3 text-base font-medium text-white transition-colors hover:bg-[#FF7A66] focus:outline-none focus:ring-2 focus:ring-[#FF8B7B] focus:ring-offset-2"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
