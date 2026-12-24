import { useEffect, useState } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Stack,
  Avatar,
  Button,
} from "@mui/material";

interface Player {
  id: string;
  username: string;
  title?: string;
  perfs: {
    blitz?: {
      rating: number;
    };
  };
}

const Leaderboard = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPlayers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "https://lichess.org/api/player/top/10/blitz",
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load leaderboard.");
      }

      const data = await response.json();
      setPlayers(data.users || []);
    } catch {
      setError("Failed to load players. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, []);

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Typography
        variant="h4"
        color="primary"
        gutterBottom
        sx={{ fontWeight: "bold", textAlign: "center" }}
      >
        Chess Leaderboard
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ textAlign: "center", mb: 3 }}
      >
        Top 10 Blitz players on Lichess
      </Typography>

      {loading && (
        <Stack spacing={2} sx={{ alignItems: "center" }}>
          <CircularProgress />
          <Typography>Loading players...</Typography>
        </Stack>
      )}

      {error && (
        <Alert severity="error">
          {error}
          <Button onClick={fetchPlayers}>
            Retry
          </Button>
        </Alert>
      )}

      {!loading && !error && players.length === 0 && (
        <Alert severity="info">
          No players found.
        </Alert>
      )}

      {!loading && !error && (
        <Stack spacing={2}>
          {players.map((player, index) => (
            <Card key={player.id}>
              <CardContent>
                <Stack
                  direction="row"
                  spacing={2}
                  sx={{ alignItems: "center" }}
                >
                  <Avatar
                    sx={{
                      bgcolor: "primary.main",
                      color: "#1C1814",
                    }}
                  >
                    {index + 1}
                  </Avatar>

                  <Stack sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      sx={{ fontWeight: "bold", overflowWrap: "anywhere" }}
                    >
                      {[player.title, player.username].filter(Boolean).join(" ")}
                    </Typography>

                    <Typography color="text.secondary">
                      Blitz Player
                    </Typography>
                  </Stack>

                  <Typography
                    color="primary"
                    sx={{ fontWeight: "bold" }}
                  >
                    {player.perfs?.blitz?.rating ?? "N/A"}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
};

export default Leaderboard;