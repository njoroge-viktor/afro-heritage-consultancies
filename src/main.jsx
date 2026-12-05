import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
// Fonts are served from this site (Fontsource), not Google Fonts: no extra connection
// before text can render, and visitors' browsers don't contact Google.
// Fraunces: variable weight + optical size (headings). Poppins: the four weights used.
import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./index.css";
import "./styles/bootstrap.scss";
import Layout from "./components/Layout";
import { Loading, ToastProvider } from "./components/ui";
import Home from "./pages/Home";
import Programs from "./pages/Programs";
import ProgramDetail from "./pages/ProgramDetail";
import Papers from "./pages/Papers";
import Enroll from "./pages/Enroll";
import { About, Contact, NotFound } from "./pages/InfoPages";
import { AuthProvider } from "./lib/auth";

// Downloaded only when opened, not with every visitor's first page (Layout shows a
// loading message meanwhile): the blog, gallery, sign-in, account and staff pages,
// and the Tech Hub section with its own layout.
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Events = lazy(() => import("./pages/Events"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Login = lazy(() => import("./pages/Login"));
const Account = lazy(() => import("./pages/Account"));
const Admin = lazy(() => import("./pages/Admin"));
const TechHubLayout = lazy(() => import("./pages/TechHub").then((m) => ({ default: m.TechHubLayout })));
const TechHubHome = lazy(() => import("./pages/TechHub").then((m) => ({ default: m.TechHubHome })));
const TechHubService = lazy(() => import("./pages/TechHub").then((m) => ({ default: m.TechHubService })));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="tech-hub" element={<Suspense fallback={<Loading />}><TechHubLayout /></Suspense>}>
            <Route index element={<TechHubHome />} />
            <Route path=":service" element={<TechHubService />} />
          </Route>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="programs" element={<Programs />} />
            <Route path="programs/:slug" element={<ProgramDetail />} />
            <Route path="events" element={<Events />} />
            <Route path="gallery" element={<Gallery />} />
            {/* Old addresses: Media is now Events and Gallery; Past papers is now Resources. */}
            <Route path="media" element={<Navigate to="/events" replace />} />
            <Route path="resources" element={<Papers />} />
            <Route path="past-papers" element={<Navigate to="/resources" replace />} />
            <Route path="enroll" element={<Enroll />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="blog" element={<Blog />} />
            <Route path="blog/:slug" element={<BlogPost />} />
            <Route path="login" element={<Login />} />
            <Route path="account" element={<Account />} />
            <Route path="admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
