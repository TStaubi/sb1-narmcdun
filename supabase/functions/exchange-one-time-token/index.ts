import { createClient } from 'npm:@supabase/supabase-js@2';
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Missing environment variables');
      return new Response(
        JSON.stringify({ success: false, error: 'Konfigurationsfehler' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    const { token } = await req.json();
    console.log('Exchanging one-time token');

    if (!token) {
      return new Response(
        JSON.stringify({ success: false, error: 'Token erforderlich' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: tokenData, error: tokenError } = await supabase
      .from('one_time_login_tokens')
      .select('id, user_id, expires_at, used')
      .eq('token', token)
      .eq('used', false)
      .maybeSingle();

    if (tokenError) {
      console.error('Token lookup error:', tokenError);
      return new Response(
        JSON.stringify({ success: false, error: 'Datenbankfehler', details: tokenError.message }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!tokenData) {
      console.error('Token not found or already used');
      return new Response(
        JSON.stringify({ success: false, error: 'Token nicht gefunden oder bereits verwendet' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (new Date(tokenData.expires_at) < new Date()) {
      console.error('Token expired');
      return new Response(
        JSON.stringify({ success: false, error: 'Token abgelaufen' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Marking token as used');
    const { error: updateError } = await supabase
      .from('one_time_login_tokens')
      .update({ used: true })
      .eq('id', tokenData.id);

    if (updateError) {
      console.error('Update error:', updateError);
    }

    console.log('Getting user by ID:', tokenData.user_id);
    const { data: { user }, error: userError } = await supabase.auth.admin.getUserById(tokenData.user_id);

    if (userError) {
      console.error('Get user error:', userError);
      return new Response(
        JSON.stringify({ success: false, error: 'Benutzer nicht gefunden', details: userError.message }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!user) {
      console.error('User not found');
      return new Response(
        JSON.stringify({ success: false, error: 'Benutzer nicht gefunden' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Creating session for user:', user.id);
    const { data, error: sessionError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: user.email!,
    });

    if (sessionError) {
      console.error('Generate link error:', sessionError);
      return new Response(
        JSON.stringify({ success: false, error: 'Fehler beim Erstellen der Session', details: sessionError.message }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!data || !data.properties || !data.properties.access_token) {
      console.error('No session data returned');
      return new Response(
        JSON.stringify({ success: false, error: 'Fehler beim Erstellen der Session' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Session created successfully');

    return new Response(
      JSON.stringify({
        success: true,
        session: {
          access_token: data.properties.access_token,
          refresh_token: data.properties.refresh_token,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Interner Serverfehler', details: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});