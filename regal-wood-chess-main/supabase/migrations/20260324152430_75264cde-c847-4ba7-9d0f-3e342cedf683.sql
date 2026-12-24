
-- Create saved chess games table
CREATE TABLE public.saved_games (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  game_name TEXT NOT NULL DEFAULT 'Untitled Game',
  white_player TEXT NOT NULL DEFAULT 'White',
  black_player TEXT NOT NULL DEFAULT 'Black',
  game_mode TEXT NOT NULL DEFAULT 'solo',
  board_state JSONB NOT NULL,
  move_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  current_player TEXT NOT NULL DEFAULT 'white',
  result TEXT,
  total_moves INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view saved games" ON public.saved_games FOR SELECT USING (true);
CREATE POLICY "Anyone can insert saved games" ON public.saved_games FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update saved games" ON public.saved_games FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete saved games" ON public.saved_games FOR DELETE USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_saved_games_updated_at
  BEFORE UPDATE ON public.saved_games
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
