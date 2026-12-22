-- Bảng users mà server đang dùng (server/db/store.ts: toDbUser / fromDbUser).
-- Trước đây Supabase chỉ có bảng cũ `guests`, nên server không tải được dữ liệu và
-- lặng lẽ chuyển sang file server/db.json trong container (mất dữ liệu khi khởi động lại).
-- id là TEXT vì app sinh id dạng 'usr_<time>_<rand>', 'usr_google_<sub>', 'usr_github_<id>'.

CREATE TABLE IF NOT EXISTS public.users (
    id text PRIMARY KEY,
    auth_method text NOT NULL CHECK (auth_method IN ('guest', 'google', 'github')),
    username text NOT NULL,
    nickname text NOT NULL,
    real_name text NOT NULL DEFAULT '',
    password_hash text,
    google_id text,
    github_id text,
    email text,
    avatar text,
    role text,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_google_id ON public.users (google_id);
CREATE INDEX IF NOT EXISTS idx_users_github_id ON public.users (github_id);
CREATE INDEX IF NOT EXISTS idx_users_guest_username ON public.users (lower(username))
    WHERE auth_method = 'guest';

-- Chỉ server (service role) truy cập; khoá anon key
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Chuyển tài khoản khách cũ từ bảng guests (nếu có) sang users
DO $$
BEGIN
  IF to_regclass('public.guests') IS NOT NULL THEN
    INSERT INTO public.users (id, auth_method, username, nickname, real_name, password_hash, created_at)
    SELECT g.id::text, 'guest', g.username, g.nickname, COALESCE(g.real_name, ''), g.password_hash,
           COALESCE(g.created_at, now())
    FROM public.guests g
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- Báo cho PostgREST nạp lại schema để API thấy bảng mới ngay
NOTIFY pgrst, 'reload schema';
