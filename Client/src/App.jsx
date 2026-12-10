import { Suspense, useEffect } from "react";
import Navber from "./components/Navber";
import Footer from "./components/Footer";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ToastContainer } from "react-toastify";
import { LoaderCircle } from "lucide-react";
import { logout } from "./redux/slices/authSlice";
import "react-toastify/dist/ReactToastify.css";

const PUBLIC_PATHS = [
  "/",
  "/careers",
  "/register-company",
  "/verify-company-email",
  "/forgotpassword",
  "/otp",
  "/reset-password",
  "/unauthorized",
  "/join",
];

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state?.auth);
  const { mode } = useSelector((state) => state?.theme);

  const isPublic = PUBLIC_PATHS.some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`),
  );

  useEffect(() => {
    const handleAuthExpired = () => {
      dispatch(logout());
      navigate("/");
    };
    window.addEventListener("auth-expired", handleAuthExpired);
    return () => window.removeEventListener("auth-expired", handleAuthExpired);
  }, [dispatch, navigate]);

  useEffect(() => {
    if (!user?.token && !isPublic) {
      navigate("/");
    }
  }, [user?.token, navigate, isPublic]);

  const showChrome = user?.token && !isPublic;

  return (
    <div className="min-h-screen bg-surface-100">
      {showChrome && <Navber />}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme={mode === "dark" ? "dark" : "light"}
      />
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <LoaderCircle className="animate-spin h-6 w-6 text-brand-600" />
          </div>
        }
      >
        <Outlet />
      </Suspense>
      {showChrome && <Footer />}
    </div>
  );
}

export default App;
