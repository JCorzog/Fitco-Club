'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import {
  ArrowLeft,
  Building2,
  Gift,
  Plus,
  Trash2,
  Save,
  Check,
  AlertTriangle,
  ExternalLink,
  Sparkles,
} from 'lucide-react';

function getCdmxCurrentMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .slice(0, 7); // Formato 'YYYY-MM'
}

export default function MyStudioPortalPage() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [ownedStudios, setOwnedStudios] = useState([]);
  const [selectedStudioId, setSelectedStudioId] = useState('');

  // Diseño de recompensas mensuales
  const [rewardDrafts, setRewardDrafts] = useState([]);
  const [newCheckins, setNewCheckins] = useState('10');
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [styleVibeDraft, setStyleVibeDraft] = useState('');

  // Métricas del mes actual para el estudio seleccionado
  const [monthCheckinsCount, setMonthCheckinsCount] = useState(0);
  const [monthUniqueUsersCount, setMonthUniqueUsersCount] = useState(0);
  const [monthRedemptionsCount, setMonthRedemptionsCount] = useState(0);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeStudio =
    ownedStudios.find((s) => s.id === selectedStudioId) || null;

  async function loadStudioMetrics(studioId) {
    if (!studioId) {
      setMonthCheckinsCount(0);
      setMonthUniqueUsersCount(0);
      setMonthRedemptionsCount(0);
      return;
    }

    const currentMonth = getCdmxCurrentMonth();

    const [entriesRes, redemptionsRes] = await Promise.all([
      supabase
        .from('passport_entries')
        .select('user_id, visited_date')
        .eq('studio_id', studioId),
      supabase
        .from('reward_redemptions')
        .select('id, reward_month')
        .eq('studio_id', studioId)
        .eq('reward_month', currentMonth),
    ]);

    const monthEntries = (entriesRes.data || []).filter(
      (e) => typeof e.visited_date === 'string' && e.visited_date.startsWith(currentMonth)
    );

    const uniqueUsers = new Set(monthEntries.map((e) => e.user_id).filter(Boolean));

    setMonthCheckinsCount(monthEntries.length);
    setMonthUniqueUsersCount(uniqueUsers.size);
    setMonthRedemptionsCount((redemptionsRes.data || []).length);
  }

  function syncDraftsFromStudio(studio) {
    if (!studio) {
      setRewardDrafts([]);
      setStyleVibeDraft('');
      return;
    }
    const list = Array.isArray(studio.monthly_rewards)
      ? studio.monthly_rewards.map((item) => ({
          checkins: Number(item.checkins) || 10,
          reward: String(item.reward || ''),
        }))
      : [];
    setRewardDrafts(list);
    setStyleVibeDraft(studio.style_vibe || '');
  }

  async function loadOwnerPortal() {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      setUserId(null);
      setOwnedStudios([]);
      setLoading(false);
      return;
    }

    setUserId(session.user.id);

    const { data: studiosData } = await supabase
      .from('studios')
      .select('id, name, slug, zone, style_vibe, monthly_rewards, owner_id')
      .eq('owner_id', session.user.id)
      .order('name', { ascending: true });

    const list = studiosData || [];
    setOwnedStudios(list);

    if (list.length > 0) {
      const first = list[0];
      setSelectedStudioId(first.id);
      syncDraftsFromStudio(first);
      await loadStudioMetrics(first.id);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadOwnerPortal();
  }, []);

  async function handleSelectStudio(nextId) {
    setSelectedStudioId(nextId);
    setSavedNotice(false);
    const st = ownedStudios.find((item) => item.id === nextId) || null;
    syncDraftsFromStudio(st);
    await loadStudioMetrics(nextId);
  }

  function handleAddRewardTier(e) {
    e.preventDefault();
    const parsedCheckins = parseInt(newCheckins, 10);
    const trimmedReward = newRewardTitle.trim();

    if (!parsedCheckins || parsedCheckins < 1 || !trimmedReward) {
      alert('Indica un número válido de check-ins y el nombre de la recompensa.');
      return;
    }

    const updated = [...rewardDrafts, { checkins: parsedCheckins, reward: trimmedReward }].sort(
      (a, b) => Number(a.checkins) - Number(b.checkins)
    );

    setRewardDrafts(updated);
    setNewRewardTitle('');
  }

  function handleUpdateTierField(index, field, value) {
    setRewardDrafts((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [field]: field === 'checkins' ? Math.max(1, parseInt(value || '1', 10)) : value,
            }
          : item
      )
    );
  }

  function handleRemoveTier(index) {
    setRewardDrafts((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSaveStudioConfig() {
    if (!activeStudio || !userId) return;

    const cleanedRewards = rewardDrafts
      .map((item) => ({
        checkins: Math.max(1, Number(item.checkins) || 1),
        reward: String(item.reward || '').trim(),
      }))
      .filter((item) => item.reward.length > 0)
      .sort((a, b) => a.checkins - b.checkins);

    setSaving(true);
    setSavedNotice(false);

    const { error } = await supabase
      .from('studios')
      .update({
        monthly_rewards: cleanedRewards,
        style_vibe: styleVibeDraft.trim() || null,
      })
      .eq('id', activeStudio.id)
      .eq('owner_id', userId);

    setSaving(false);

    if (error) {
      alert('No se pudieron guardar los cambios: ' + error.message);
      return;
    }

    setRewardDrafts(cleanedRewards);
    setOwnedStudios((prev) =>
      prev.map((s) =>
        s.id === activeStudio.id
          ? { ...s, monthly_rewards: cleanedRewards, style_vibe: styleVibeDraft.trim() || null }
          : s
      )
    );
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  if (loading) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center text-sm text-navy/50">
        Cargando portal de estudio...
      </main>
    );
  }

  if (!userId || ownedStudios.length === 0) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center">
        <AlertTriangle className="w-10 h-10 text-coral mx-auto mb-3" />
        <h1
          className="text-2xl font-semibold text-navy mb-2"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          Portal de Estudios Aliados
        </h1>
        <p className="text-xs text-navy/65 max-w-xs mx-auto leading-relaxed mb-6">
          {!userId
            ? 'Inicia sesión con la cuenta vinculada a tu estudio para diseñar tus recompensas mensuales y consultar métricas.'
            : 'Tu cuenta aún no tiene un estudio asignado. Reclama el perfil de tu estudio en Orza para activar tu portal.'}
        </p>
        <Link
          href="/perfil"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-navy text-cream text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Ir a Perfil
        </Link>
      </main>
    );
  }

  const currentMonthLabel = getCdmxCurrentMonth();

  return (
    <main className="max-w-md mx-auto min-h-screen px-4 pt-6 pb-20 space-y-5">
      {/* Header */}
      <header>
        <Link
          href="/perfil"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-navy/60 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Volver a Perfil
        </Link>
        <div className="flex items-center gap-2 text-coral text-[10px] font-bold uppercase tracking-[0.2em] mb-1">
          <Building2 className="w-3.5 h-3.5" /> Estudio Aliado · {currentMonthLabel}
        </div>
        <h1
          className="text-3xl font-semibold text-navy leading-none"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          Mi Estudio
        </h1>
      </header>

      {/* Selector de sucursal si el dueño administra más de un estudio */}
      {ownedStudios.length > 1 && (
        <div className="bg-white rounded-2xl p-3.5 border border-navy/10 shadow-xs">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/50 mb-1.5">
            Sucursal administrada
          </label>
          <select
            value={selectedStudioId}
            onChange={(e) => handleSelectStudio(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-cream/70 border border-navy/10 text-xs font-semibold text-navy outline-none"
          >
            {ownedStudios.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} — {st.zone}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Encabezado de la sede activa */}
      {activeStudio && (
        <div className="bg-navy text-cream rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-cream/60 truncate">
              {activeStudio.zone}
            </p>
            <p className="text-base font-semibold truncate mt-0.5">
              {activeStudio.name}
            </p>
          </div>
          <Link
            href={`/studio/${activeStudio.slug}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cream/15 text-cream text-[11px] font-semibold shrink-0 hover:bg-cream/25 transition"
          >
            Ver ficha <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      )}

      {/* Métricas del mes en curso */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm">
          <p className="text-2xl font-bold text-navy leading-none">
            {monthCheckinsCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/55 mt-1.5">
            Check-ins mes
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm">
          <p className="text-2xl font-bold text-navy leading-none">
            {monthUniqueUsersCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/55 mt-1.5">
            Atletas únicos
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm">
          <p className="text-2xl font-bold text-coral leading-none">
            {monthRedemptionsCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/55 mt-1.5">
            Canjes mes
          </p>
        </div>
      </section>

      {/* Diseñador de Recompensas / Promociones Mensuales */}
      <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-navy">
            <Gift className="w-4 h-4 text-coral shrink-0" />
            <h2
              className="text-xl font-semibold leading-none"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              Promociones por check-in
            </h2>
          </div>
          <p className="text-xs text-navy/60 mt-1.5 leading-relaxed">
            Define cuántas visitas mensuales en tu estudio desbloquean cada beneficio para los miembros de Orza.
          </p>
        </div>

        {/* Lista de metas actuales */}
        {rewardDrafts.length === 0 ? (
          <div className="p-4 rounded-xl bg-cream/60 text-center text-xs text-navy/60">
            Aún no tienes recompensas mensuales activas. Agrega tu primera meta abajo.
          </div>
        ) : (
          <div className="space-y-2.5">
            {rewardDrafts.map((tier, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-cream/70 border border-navy/5 flex items-center gap-2"
              >
                <div className="w-20 shrink-0">
                  <label className="block text-[9px] uppercase font-bold text-navy/45 mb-0.5">
                    Check-ins
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={tier.checkins}
                    onChange={(e) =>
                      handleUpdateTierField(idx, 'checkins', e.target.value)
                    }
                    className="w-full px-2 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-semibold text-navy outline-none"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <label className="block text-[9px] uppercase font-bold text-navy/45 mb-0.5">
                    Recompensa
                  </label>
                  <input
                    type="text"
                    value={tier.reward}
                    onChange={(e) =>
                      handleUpdateTierField(idx, 'reward', e.target.value)
                    }
                    placeholder="Ej. 1 bebida o cortesía"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-medium text-navy outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveTier(idx)}
                  className="p-2 rounded-lg text-navy/40 hover:text-coral hover:bg-coral/10 transition mt-3.5 shrink-0"
                  title="Eliminar meta"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Formulario para agregar una nueva meta */}
        <form
          onSubmit={handleAddRewardTier}
          className="pt-3 border-t border-navy/10 space-y-2.5"
        >
          <p className="text-[11px] font-semibold text-navy/75">
            Agregar nueva meta mensual
          </p>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={newCheckins}
              onChange={(e) => setNewCheckins(e.target.value)}
              placeholder="Visitas"
              className="w-20 px-2.5 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs font-semibold text-navy outline-none"
            />
            <input
              type="text"
              value={newRewardTitle}
              onChange={(e) => setNewRewardTitle(e.target.value)}
              placeholder="Ej. 1 batido, café o acceso especial"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-navy text-cream text-xs font-semibold shrink-0 hover:opacity-95 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Agregar
            </button>
          </div>
        </form>
      </section>

      {/* Descripción / Vibe del estudio */}
      <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-navy">
          <Sparkles className="w-3.5 h-3.5 text-coral" /> Mensaje / Vibe en tu ficha
        </label>
        <textarea
          rows={3}
          value={styleVibeDraft}
          onChange={(e) => setStyleVibeDraft(e.target.value)}
          placeholder="Describe la energía de tu estudio, música o qué distingue a tu comunidad..."
          className="w-full px-3 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none resize-none"
        />
      </section>

      {/* Botón Guardar */}
      <button
        onClick={handleSaveStudioConfig}
        disabled={saving}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-coral text-white text-xs font-semibold shadow-sm hover:opacity-95 transition disabled:opacity-50"
      >
        {savedNotice ? (
          <>
            <Check className="w-4 h-4" /> Cambios guardados en Orza
          </>
        ) : (
          <>
            <Save className="w-4 h-4" />{' '}
            {saving ? 'Guardando...' : 'Guardar promociones y perfil'}
          </>
        )}
      </button>
    </main>
  );
}
