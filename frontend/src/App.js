import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AppProvider, useApp } from "@/lib/app-context";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Overview from "@/pages/Overview";
import Portfolio from "@/pages/Portfolio";
import Intake from "@/pages/Intake";
import SolutionDetail from "@/pages/SolutionDetail";
import Roi from "@/pages/Roi";
import Kpis from "@/pages/Kpis";
import Deployments from "@/pages/Deployments";
import Scale from "@/pages/Scale";
import Settings from "@/pages/Settings";
import Presentation from "@/pages/Presentation";

function Gate() {
  const { authed, theme } = useApp();
  if (authed === null) {
    return <div className="min-h-screen grid place-items-center"><div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" /></div>;
  }
  return (
    <>
      <Toaster theme={theme} position="bottom-right" richColors />
      {!authed ? <Login /> : (
        <Routes>
          <Route path="/present" element={<Presentation />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Overview />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/intake" element={<Intake />} />
            <Route path="/solutions/:id" element={<SolutionDetail />} />
            <Route path="/roi" element={<Roi />} />
            <Route path="/kpis" element={<Kpis />} />
            <Route path="/deployments" element={<Deployments />} />
            <Route path="/scale" element={<Scale />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Gate />
      </BrowserRouter>
    </AppProvider>
  );
}
