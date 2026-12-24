import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Stack,
  CircularProgress,
  Alert,
  Button,
  Avatar,
  Divider,
} from "@mui/material";

interface PlayerData {
  username: string;
  title?: string;
  perfs?: {
    blitz?: { rating: number };
    rapid?: { rating: number };
    bullet?: { rating: number };
  };
  count?: {
    all: number;
    win: number;
    loss: number;
    draw: number;
  };
}

const PlayerDetails = () => {
  const { username } = useParams();
  const navigate = useNavigate();

  const [player, setPlayer] = useState<PlayerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchPlayer = async () => {
      setLoading(true);
      setError("");
      setPlayer(null);

      try {
        const response = await fetch(
          "https://lichess.org/api/user/" +
            encodeURIComponent(username || ""),
          {
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (response.status === 404) {
          return;
        }

        if (response.status === 429) {
          throw new Error(
            "Too many requests. Please wait before trying again."
          );
        }

        if (!response.ok) {
          throw new Error("Unable to load player.");
        }

        const data = await response.json();
        setPlayer(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load player statistics."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchPlayer();

    return () => controller.abort();
  }, [username]);

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Button
        variant="outlined"
        onClick={() => navigate("/search")}
      >
        Back to Search
      </Button>

      {loading && (
        <Stack
          spacing={2}
          sx={{ alignItems: "center", mt: 4 }}
        >
          <CircularProgress />
          <Typography>
            Loading player...
          </Typography>
        </Stack>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {!loading && !error && !player && (
        <Alert severity="info" sx={{ mt: 2 }}>
          No player found. Try another username.
        </Alert>
      )}

      {!loading && !error && player && (
        <Card sx={{ mt: 2 }}>
          <CardContent>
            <Stack spacing={2}>
              <Avatar
                sx={{
                  width: 70,
                  height: 70,
                  bgcolor: "primary.main",
                  color: "#1C1814",
                  mx: "auto",
                }}
              >
                {player.username.charAt(0).toUpperCase()}
              </Avatar>

              <Typography
                variant="h5"
                color="primary"
                sx={{ textAlign: "center", overflowWrap: "anywhere" }}
              >
                {[player.title, player.username].filter(Boolean).join(" ")}
              </Typography>

              <Divider />

              <Typography variant="h6">
                Chess Ratings
              </Typography>

              <Typography>
                Blitz: {player.perfs?.blitz?.rating ?? "N/A"}
              </Typography>

              <Typography>
                Rapid: {player.perfs?.rapid?.rating ?? "N/A"}
              </Typography>

              <Typography>
                Bullet: {player.perfs?.bullet?.rating ?? "N/A"}
              </Typography>

              <Divider />

              <Typography variant="h6">
                Match Statistics
              </Typography>

              <Typography>
                Total Games: {player.count?.all ?? "N/A"}
              </Typography>

              <Typography>
                Wins: {player.count?.win ?? "N/A"}
              </Typography>

              <Typography>
                Losses: {player.count?.loss ?? "N/A"}
              </Typography>

              <Typography>
                Draws: {player.count?.draw ?? "N/A"}
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Container>
  );
};

export default PlayerDetails;