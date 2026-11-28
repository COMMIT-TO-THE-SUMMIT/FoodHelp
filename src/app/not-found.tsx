import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4 text-center pt-16">
      <h1 className="text-4xl font-bold text-gray-900">404</h1>
      <p className="mt-2 text-gray-600">
        The page you are looking for could not be found.
      </p>
      <Link
        href="/"
        className="mt-6 px-5 py-2.5 rounded-full bg-[#9fc235] text-white text-sm font-medium hover:bg-[#8bb01c] transition"
      >
        Return Home
      </Link>
    </div>
  );
}
