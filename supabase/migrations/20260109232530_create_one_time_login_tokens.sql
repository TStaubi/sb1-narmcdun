/*
  # One-Time Login Tokens

  1. New Tables
    - `one_time_login_tokens`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `token` (text, unique)
      - `expires_at` (timestamptz)
      - `used` (boolean)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - No direct access policies (only via edge functions with service role)
*/

CREATE TABLE IF NOT EXISTS one_time_login_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  used boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE one_time_login_tokens ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_one_time_login_tokens_token ON one_time_login_tokens(token) WHERE NOT used;
CREATE INDEX IF NOT EXISTS idx_one_time_login_tokens_expires ON one_time_login_tokens(expires_at) WHERE NOT used;