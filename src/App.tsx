import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/i18n/LanguageContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Maintenance from "./pages/Maintenance";
import Control from "./pages/Control";
import MaintenanceGate from "./components/MaintenanceGate";
import { MotionConfig } from "framer-motion";
import { useEffect } from "react";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    if (document.getElementById("game-fonts")) return;
    const fonts = document.createElement("link");
    fonts.id = "game-fonts";
    fonts.rel = "stylesheet";
    fonts.href = "https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&family=Reem+Kufi:wght@400;500;600;700&family=Space+Grotesk:wght@300;400;500;600;700&family=Outfit:wght@300;400;500;600;700;800;900&display=swap";
    document.head.appendChild(fonts);
  }, []);
  return (
  <MotionConfig reducedMotion="user" transition={{ type: "tween", ease: [0.25, 0.46, 0.45, 0.94] }}>
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-center" />
          <BrowserRouter>
            <MaintenanceGate>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/maintenance" element={<Maintenance />} />
              <Route path="/control" element={<Control />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </MaintenanceGate>
          </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  </QueryClientProvider>
  </MotionConfig>
);
};

export default App;
