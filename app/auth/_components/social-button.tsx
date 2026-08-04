export default function GoogleButton({ onClick }: Readonly<{ onClick: () => void }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
            flex
            w-full
            items-center
            justify-center
            gap-3
            rounded-md
            border
            py-2
        "
    >
      Google
    </button>
  );
}
