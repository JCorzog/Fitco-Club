'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import {
  ArrowLeft,
  Shield,
  Users,
  MessageSquare,
  Building2,
  Trash2,
  Star,
  AlertTriangle,
  Search,
  Check,
  Gift,
} from 'lucide-react';

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [studios, setStudios] = useState([]);
  const [studioQuery, setStudioQuery] = useState('');
  const [ownerDrafts, setOwnerDrafts] = useState({});
  const [savingStudioId, setSavingStudioId] = useState(null);
  const [savedStudioId, setSavedStudioId] = useState(null);
  const [tab, setTab] = useState('reviews'); // 'reviews' | 'users' | 'studios'

  async function loadAdminData() {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    const { data: myProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single();

    if (myProfile?.role !== 'admin') {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    setAuthorized(true);

    const [usersRes, reviewsRes, studiosRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('reviews')
        .select('*, studios(name, slug)')
        .order('created_at', { ascending: false }),
      supabase
        .from('studios')
        .select('id, name, slug, zone, owner_id, monthly_rewards')
        .order('name', { ascending: true }),
    ]);

    if (usersRes.data) setUsers(usersRes.data);
    if (reviewsRes.data) setReviews(reviewsRes.data);
    if (studiosRes.data) {
      setStudios(studiosRes.data);
      const initialDrafts = {};
      studiosRes.data.forEach((s) => {
        initialDrafts[s.id] = s.owner_id || '';
      });
      setOwnerDrafts(initialDrafts);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function handleDeleteReview(id) {
    const ok = window.confirm('¿Seguro que quieres eliminar esta reseña?');
    if (!ok) return;

    const { error } = await supabase.from('reviews').delete().eq('id', id);
    if (!error) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } else {
      alert('Error al eliminar: ' + error.message);
    }
  }

  async function handleSaveOwner(studioId) {
    setSavingStudioId(studioId);
    setSavedStudioId(null);

    const nextOwnerId = ownerDrafts[studioId] || null;

    const { error } = await supabase
      .from('studios')
      .update({ owner_id: nextOwnerId })
      .eq('id', studioId);

    setSavingStudioId(null);

    if (error) {
      alert('No se pudo asignar el dueño: ' + error.message);
      return;
    }

    setStudios((prev) =>
      prev.map((s) => (s.id === studioId ? { ...s, owner_id: nextOwnerId } : s))
    );
    setSavedStudioId(studioId);
    setTimeout(() => {
      setSavedStudioId((curr) => (curr === studioId ? null : curr));
    }, 2500);
  }

  if (loading) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center text-sm text-navy/50">
        Verificando acceso maestro...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center">
        <AlertTriangle className="w-10 h-10 text-coral mx-auto mb-3" />
        <h1 className="text-lg font-semibold text-navy mb-1">Acceso restringido</h1>
        <p className="text-xs text-navy/60 mb-5">
          Esta sección es exclusiva para administradores de Orza.
        </p>
        <Link
          href="/perfil"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-navy text-cream text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Volver a Perfil
        </Link>
      </main>
    );
  }

  const filteredStudios = studios.filter((s) => {
    const q = studioQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.zone || '').toLowerCase().includes(q) ||
      (s.slug || '').toLowerCase().includes(q)
    );
  });

  return (
    <main className="max-w-md mx-auto min-h-screen px-4 pt-6 pb-16">
      {/* Header */}
      <header className="mb-6">
        <Link
          href="/perfil"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-navy/60 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Volver a Perfil
        </Link>
        <div className="flex items-center gap-2 text-coral text-[10px] font-bold uppercase tracking-[0.2em] mb-1">
          <Shield className="w-3.5 h-3.5" /> Admin Dashboard
        </div>
        <h1
          className="text-3xl font-semibold text-navy leading-none"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          Panel Maestro
        </h1>
      </header>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-3 gap-2.5 mb-6">
        <div className="bg-navy text-cream rounded-2xl p-3.5">
          <Users className="w-4 h-4 text-coral mb-2" />
          <p className="text-2xl font-bold leading-none">{users.length}</p>
          <p className="text-[10px] uppercase tracking-wider text-cream/65 mt-1">
            Usuarios
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm">
          <MessageSquare className="w-4 h-4 text-coral mb-2" />
          <p className="text-2xl font-bold text-navy leading-none">
            {reviews.length}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/50 mt-1">
            Reseñas
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm">
          <Building2 className="w-4 h-4 text-navy/60 mb-2" />
          <p className="text-2xl font-bold text-navy leading-none">
            {studios.length}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/50 mt-1">
            Estudios
          </p>
        </div>
      </div>

      {/* Selector de Pestaña */}
      <div className="flex rounded-xl bg-white p-1 border border-navy/10 mb-4 gap-1">
        <button
          onClick={() => setTab('reviews')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
            tab === 'reviews' ? 'bg-navy text-cream' : 'text-navy/60'
          }`}
        >
          Reseñas ({reviews.length})
        </button>
        <button
          onClick={() => setTab('users')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
            tab === 'users' ? 'bg-navy text-cream' : 'text-navy/60'
          }`}
        >
          Usuarios ({users.length})
        </button>
        <button
          onClick={() => setTab('studios')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
            tab === 'studios' ? 'bg-navy text-cream' : 'text-navy/60'
          }`}
        >
          Estudios ({studios.length})
        </button>
      </div>

      {/* Contenido por Pestaña */}
      {tab === 'reviews' ? (
        reviews.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-navy/5">
            <p className="text-xs text-navy/55">No hay reseñas publicadas aún.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-navy">
                      {rev.studios?.name || 'Estudio'}
                    </p>
                    <p className="text-[11px] text-navy/55">
                      Por {rev.author_name || 'Miembro'} ·{' '}
                      <span className="inline-flex items-center gap-0.5 font-semibold text-navy">
                        <Star className="w-3 h-3 fill-coral text-coral" />
                        {rev.rating}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteReview(rev.id)}
                    className="p-2 rounded-xl bg-coral/10 text-coral hover:bg-coral hover:text-white transition"
                    title="Eliminar reseña"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {rev.coach_name && (
                  <p className="text-[11px] text-navy/65">
                    Coach: <strong>{rev.coach_name}</strong>
                  </p>
                )}

                <p className="text-xs text-navy/85 leading-relaxed bg-cream/60 p-3 rounded-xl">
                  {rev.comment}
                </p>
              </div>
            ))}
          </div>
        )
      ) : tab === 'users' ? (
        <div className="space-y-2.5">
          {users.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-navy truncate">
                    {u.name || 'Sin nombre'}
                  </p>
                  {u.role === 'admin' && (
                    <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-coral/15 text-coral">
                      Admin
                    </span>
                  )}
                </div>
                <p className="text-xs text-navy/55 truncate">{u.email}</p>
                <p className="text-[11px] text-navy/45 mt-0.5">
                  {u.membership || 'Wellhub'} · {u.home_zone || 'CDMX'}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Asignación de Dueños a Estudios */
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-navy/40" />
            <input
              type="text"
              placeholder="Buscar estudio o zona..."
              value={studioQuery}
              onChange={(e) => setStudioQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-white border border-navy/10 text-xs focus:outline-none focus:border-navy shadow-xs"
            />
          </div>

          <div className="space-y-2.5 max-h-[65vh] overflow-y-auto pr-0.5">
            {filteredStudios.slice(0, 40).map((st) => {
              const rewardsCount = Array.isArray(st.monthly_rewards)
                ? st.monthly_rewards.length
                : 0;
              const currentDraft = ownerDrafts[st.id] ?? '';
              const hasChanges = currentDraft !== (st.owner_id || '');

              return (
                <div
                  key={st.id}
                  className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy truncate">{st.name}</p>
                      <p className="text-[11px] text-navy/55 truncate">{st.zone}</p>
                    </div>
                    {rewardsCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-coral/15 text-coral shrink-0">
                        <Gift className="w-3 h-3" /> {rewardsCount}{' '}
                        {rewardsCount === 1 ? 'meta' : 'metas'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={currentDraft}
                      onChange={(e) =>
                        setOwnerDrafts((prev) => ({
                          ...prev,
                          [st.id]: e.target.value,
                        }))
                      }
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-cream/70 border border-navy/10 text-xs text-navy outline-none"
                    >
                      <option value="">Sin dueño asignado</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name || u.email || u.id.slice(0, 8)}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => handleSaveOwner(st.id)}
                      disabled={savingStudioId === st.id || !hasChanges}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                        savedStudioId === st.id
                          ? 'bg-navy text-cream'
                          : hasChanges
                          ? 'bg-coral text-white'
                          : 'bg-navy/5 text-navy/35'
                      }`}
                    >
                      {savingStudioId === st.id ? (
                        '...'
                      ) : savedStudioId === st.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        'Asignar'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
}
