import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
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
import Events from "./pages/Events";
import Papers from "./pages/Papers";
import Enroll from "./pages/Enroll";
import { About, Contact, NotFound } from "./pages/InfoPages";

// Staff-only: downloaded when someone opens /admin, not with every visitor's first page.
const Admin = lazy(() => import("./pages/Admin"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="programs" element={<Programs />} />
            <Route path="programs/:slug" element={<ProgramDetail />} />
            <Route path="events" element={<Events />} />
            <Route path="past-papers" element={<Papers />} />
            <Route path="enroll" element={<Enroll />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="admin" element={<Suspense fallback={<Loading />}><Admin /></Suspense>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);
