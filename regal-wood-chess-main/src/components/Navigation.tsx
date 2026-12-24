import {
  BottomNavigation,
  BottomNavigationAction,
  Paper,
} from "@mui/material";

import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import SearchIcon from "@mui/icons-material/Search";
import PersonIcon from "@mui/icons-material/Person";

import { useLocation, useNavigate } from "react-router-dom";

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const activePage = location.pathname.startsWith("/player/")
    ? "/search"
    : location.pathname;

  return (
    <Paper
      elevation={6}
      sx={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1100,
      }}
    >
      <BottomNavigation
        showLabels
        value={activePage}
        onChange={(_, newValue) => navigate(newValue)}
        sx={{
          "& .MuiBottomNavigationAction-root": {
            minWidth: 0,
            px: 0.5,
          },
          "& .MuiBottomNavigationAction-label": {
            fontSize: "0.7rem",
          },
        }}
      >
        <BottomNavigationAction
          label="Play"
          value="/"
          icon={<SportsEsportsIcon />}
        />

        <BottomNavigationAction
          label="Ranks"
          value="/leaderboard"
          icon={<EmojiEventsIcon />}
        />

        <BottomNavigationAction
          label="Search"
          value="/search"
          icon={<SearchIcon />}
        />

        <BottomNavigationAction
          label="Profile"
          value="/profile"
          icon={<PersonIcon />}
        />
      </BottomNavigation>
    </Paper>
  );
};

export default Navigation;