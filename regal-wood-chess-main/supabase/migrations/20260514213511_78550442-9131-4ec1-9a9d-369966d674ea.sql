-- profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Player',
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles viewable by everyone" ON public.profiles
  FOR SELECT USING (true);
CREATE POLICY "Users insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- user_stats table
CREATE TABLE public.user_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  wins int NOT NULL DEFAULT 0,
  losses int NOT NULL DEFAULT 0,
  draws int NOT NULL DEFAULT 0,
  current_streak int NOT NULL DEFAULT 0,
  best_streak int NOT NULL DEFAULT 0,
  checkmate_wins int NOT NULL DEFAULT 0,
  longest_match_moves int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Stats viewable by everyone" ON public.user_stats
  FOR SELECT USING (true);
CREATE POLICY "Users insert own stats" ON public.user_stats
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own stats" ON public.user_stats
  FOR UPDATE USING (auth.uid() = user_id);

CREATE TRIGGER update_user_stats_updated_at
BEFORE UPDATE ON public.user_stats
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- auto-create profile + stats on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), 'Player')
  )
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_stats (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Phase 2: online matches
CREATE TABLE public.online_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  white_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  black_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'waiting',
  result text,
  winner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  board_state jsonb,
  move_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_player text NOT NULL DEFAULT 'white',
  white_time int NOT NULL DEFAULT 600,
  black_time int NOT NULL DEFAULT 600,
  time_control int NOT NULL DEFAULT 600,
  last_move_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.online_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.online_matches REPLICA IDENTITY FULL;

CREATE POLICY "Matches viewable by everyone" ON public.online_matches
  FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create matches" ON public.online_matches
  FOR INSERT WITH CHECK (auth.uid() = host_id);
CREATE POLICY "Players can update their match" ON public.online_matches
  FOR UPDATE USING (
    auth.uid() = host_id
    OR auth.uid() = guest_id
    OR auth.uid() = white_id
    OR auth.uid() = black_id
    OR (status = 'waiting' AND guest_id IS NULL AND auth.uid() IS NOT NULL)
  );

CREATE TRIGGER update_online_matches_updated_at
BEFORE UPDATE ON public.online_matches
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.online_matches;

-- Phase 3: chat messages
CREATE TABLE public.match_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES public.online_matches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  content text NOT NULL CHECK (char_length(content) > 0 AND char_length(content) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.match_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_messages REPLICA IDENTITY FULL;

CREATE POLICY "Messages viewable by everyone" ON public.match_messages
  FOR SELECT USING (true);
CREATE POLICY "Players can send messages in their match" ON public.match_messages
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.online_matches m
      WHERE m.id = match_id
        AND (auth.uid() = m.host_id OR auth.uid() = m.guest_id OR auth.uid() = m.white_id OR auth.uid() = m.black_id)
    )
  );

CREATE INDEX idx_match_messages_match_created ON public.match_messages(match_id, created_at);
ALTER PUBLICATION supabase_realtime ADD TABLE public.match_messages;

-- Phase 4: achievements
CREATE TABLE public.achievements (
  code text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  tier text NOT NULL DEFAULT 'bronze',
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Achievements viewable by everyone" ON public.achievements
  FOR SELECT USING (true);

INSERT INTO public.achievements (code, title, description, icon, tier, sort_order) VALUES
  ('first_win', 'First Blood', 'Win your first game', 'Trophy', 'bronze', 1),
  ('five_wins', 'Rising Star', 'Win 5 games', 'Star', 'silver', 2),
  ('ten_wins', 'Veteran', 'Win 10 games', 'Award', 'gold', 3),
  ('streak_three', 'On Fire', 'Win 3 games in a row', 'Flame', 'silver', 4),
  ('checkmate_master', 'Checkmate Master', 'Win by checkmate', 'Crown', 'gold', 5),
  ('marathon', 'Marathon', 'Play a match with 50+ moves', 'Clock', 'silver', 6),
  ('first_online', 'Going Live', 'Play your first online match', 'Globe', 'bronze', 7),
  ('first_spectator', 'In the Stands', 'Spectate a live match', 'Eye', 'bronze', 8);

CREATE TABLE public.user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_code text NOT NULL REFERENCES public.achievements(code) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_code)
);
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User achievements viewable by everyone" ON public.user_achievements
  FOR SELECT USING (true);
CREATE POLICY "Users insert own achievements" ON public.user_achievements
  FOR INSERT WITH CHECK (auth.uid() = user_id);