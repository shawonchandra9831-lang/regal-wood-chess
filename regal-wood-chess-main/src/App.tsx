import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { Box } from "@mui/material";

import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import Profile from "./pages/Profile";
import OnlineMatch from "./pages/OnlineMatch";
import Leaderboard from "./pages/Leaderboard";
import PlayerSearch from "@/pages/PlayerSearch";
import PlayerDetails from "@/pages/PlayerDetails";
import Navigation from "./components/Navigation";
import { AuthProvider } from "./contexts/AuthContext";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#D4AF37",
    },
    background: {
      default: "#1C1814",
      paper: "#2C241C",
    },
  },
  typography: {
    fontFamily: "Arial, sans-serif",
  },
  shape: {
    borderRadius: 12,
  },
});

const App = () => (
  <ThemeProvider theme={theme}>
    <Toaster />
    <Sonner />

    <BrowserRouter>
      <AuthProvider>
        <Box sx={{ paddingBottom: "80px" }}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/match/:id" element={<OnlineMatch />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/search" element={<PlayerSearch />} />
            <Route path="/player/:username" element={<PlayerDetails />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Box>

        <Navigation />
      </AuthProvider>
    </BrowserRouter>
  </ThemeProvider>
);

export default App;