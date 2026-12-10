import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  isAllowedRequestOrigin,
  getClientIp,
  checkRateLimit,
} from '../../../../lib/security';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

function isSkippableSchemaError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42703' ||
    code === 'PGRST204' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

async function safeDeleteByColumn(supabaseAdmin, table, column, value) {
  const { error } = await supabaseAdmin.from(table).delete().eq(column, value);
  if (error && !isSkippableSchemaError(error)) {
    return error;
  }
  return null;
}

async function safeUpdateResilient(supabaseAdmin, table, column, value, payload) {
  const working = { ...payload };
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (Object.keys(working).length === 0) return null;
    const { error } = await supabaseAdmin
      .from(table)
      .update(working)
      .eq(column, value);
    if (!error) return null;
    if (isSkippableSchemaError(error)) {
      const msg = String(error.message || '');
      const removed = Object.keys(working).find((key) => msg.includes(key));
      if (removed) {
        delete working[removed];
        continue;
      }
      return null;
    }
    return error;
  }
  return null;
}

export async function POST(request) {
  try {
    if (!isAllowedRequestOrigin(request)) {
      return NextResponse.json(
        { error: 'Origen no autorizado.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const clientIp = getClientIp(request);
    const rate = checkRateLimit('account_delete', clientIp, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Demasiados intentos. Intenta de nuevo en unos minutos.' },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            'Retry-After': String(rate.retryAfterSec),
          },
        }
      );
    }

    const authHeader =
      request.headers.get('authorization') ||
      request.headers.get('Authorization') ||
      '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const accessToken = match ? match[1].trim() : '';

    if (
      !accessToken ||
      accessToken.length > 4096 ||
      accessToken.split('.').length !== 3
    ) {
      return NextResponse.json(
        { error: 'Se requiere autenticación para eliminar la cuenta.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Servicio de eliminación no configurado en el servidor.' },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Validar identidad real exclusivamente con el JWT recibido (nunca confiar en el body)
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user?.id) {
      return NextResponse.json(
        { error: 'Sesión inválida o expirada.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const userId = user.id;
    const nowIso = new Date().toISOString();

    // 1. Eliminar datos personales del usuario
    await safeDeleteByColumn(supabaseAdmin, 'passport_entries', 'user_id', userId);
    await safeDeleteByColumn(supabaseAdmin, 'user_top4', 'user_id', userId);
    await safeDeleteByColumn(supabaseAdmin, 'promotion_claims', 'user_id', userId);
    await safeDeleteByColumn(supabaseAdmin, 'reward_redemptions', 'user_id', userId);
    await safeDeleteByColumn(supabaseAdmin, 'ambassador_vouchers', 'ambassador_id', userId);

    // Desvincular referencias secundarias para evitar bloqueos por llaves foráneas
    await safeUpdateResilient(supabaseAdmin, 'review_reports', 'reporter_id', userId, {
      reporter_id: null,
    });
    await safeUpdateResilient(supabaseAdmin, 'studio_requests', 'user_id', userId, {
      user_id: null,
      contact_email: null,
    });
    await safeUpdateResilient(supabaseAdmin, 'studios', 'owner_id', userId, {
      owner_id: null,
    });

    // 2. Anonimizar / desvincular reseñas de forma segura
    const reviewAnonError = await safeUpdateResilient(
      supabaseAdmin,
      'reviews',
      'user_id',
      userId,
      {
        author_name: 'Usuario eliminado',
        user_id: null,
      }
    );

    if (reviewAnonError && String(reviewAnonError.code || '') === '23502') {
      // Si reviews.user_id es NOT NULL en el esquema actual, anonimizar author_name y
      // limpiar solo si bloqueara la eliminación de auth.users
      await safeUpdateResilient(supabaseAdmin, 'reviews', 'user_id', userId, {
        author_name: 'Usuario eliminado',
      });
    }

    // Anonimizar perfil en public.profiles (si la FK es ON DELETE CASCADE se eliminará al borrar auth.users;
    // si permanece, queda completamente anonimizado con deleted_at)
    await safeUpdateResilient(supabaseAdmin, 'profiles', 'id', userId, {
      name: 'Usuario eliminado',
      email: null,
      home_zone: null,
      membership: null,
      membership_tier: null,
      top4: [],
      deleted_at: nowIso,
    });

    // 3. Eliminar la credencial en auth.users para liberar el correo electrónico
    let { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (deleteUserError) {
      // Si alguna reseña con FK RESTRICT impidió borrar auth.users, eliminar esas reseñas y reintentar una vez
      await safeDeleteByColumn(supabaseAdmin, 'reviews', 'user_id', userId);
      const retryDelete = await supabaseAdmin.auth.admin.deleteUser(userId);
      deleteUserError = retryDelete.error;
    }

    if (deleteUserError) {
      return NextResponse.json(
        { error: 'No se pudo completar la eliminación de la cuenta.' },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: 'Error inesperado al eliminar la cuenta.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
