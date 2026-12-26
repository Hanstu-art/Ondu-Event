import { Link } from "react-router-dom";

function Home() 
{
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center">
      
      <h1 className="text-4xl font-bold text-blue-600 mb-4">
        College Event Platform
      </h1>

      <p className="text-gray-600 mb-6">
        Discover events happening across colleges.
      </p>

      <div className="flex gap-4">

        <Link
          to="/login"
          className="bg-blue-600 text-white px-6 py-3 rounded-lg"
        >
          Login
        </Link>

        <Link
          to="/register"
          className="bg-green-600 text-white px-6 py-3 rounded-lg"
        >
          Register
        </Link>

      </div>

    </div>
  );
}

export default Home;