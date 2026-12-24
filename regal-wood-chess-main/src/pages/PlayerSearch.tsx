import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Stack,
} from "@mui/material";

const PlayerSearch = () => {
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = username.trim();

    if (name.length < 2) {
      setError("Username must contain at least 2 characters.");
      return;
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
      setError("Enter a valid chess username.");
      return;
    }

    setError("");
    navigate("/player/" + encodeURIComponent(name));
  };

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Typography
        variant="h4"
        color="primary"
        gutterBottom
        sx={{ fontWeight: "bold", textAlign: "center" }}
      >
        Player Search
      </Typography>

      <Card>
        <CardContent>
          <form onSubmit={handleSearch}>
            <Stack spacing={3}>
              <Typography>
                Search for a Lichess player and discover
                their chess statistics.
              </Typography>

              <TextField
                label="Lichess Username"
                placeholder="Enter username"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setError("");
                }}
                error={Boolean(error)}
                helperText={error || "Example: DrNykterstein"}
                fullWidth
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
              >
                Search Player
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
};

export default PlayerSearch;