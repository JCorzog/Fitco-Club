'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import {
  PLAN_TIERS,
  normalizeExternalUrl,
  normalizeInstagramHandle,
} from '../../lib/monetization';
import { matchesSearchTokens } from '../../lib/search';
import { sanitizePostgrestSearchTerm } from '../../lib/security';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import {
  ArrowLeft,
  Shield,
  Users,
  Building2,
  Trash2,
  Star,
  AlertTriangle,
  Search,
  Check,
  Gift,
  UserX,
  CheckCircle2,
  XCircle,
  Ticket,
  Eye,
  Stamp,
  History,
  Award,
  BadgeCheck,
  Inbox,
  PlusCircle,
  ExternalLink,
  MapPin,
  Mail,
  Flag,
  X,
} from 'lucide-react';

const ROLE_LABELS = {
  user: 'Usuario',
  studio_owner: 'Dueño Estudio',
  ambassador: 'Embajador',
  demo_user: 'Demo User',
  demo_studio: 'Demo Studio',
  auditor: 'Auditor',
  admin_2: 'Admin 2',
  admin_1: 'Admin 1',
  admin: 'Admin 1',
};

const ACTION_LABELS = {
  CHANGE_ROLE: 'Cambio de rol',
  ASSIGN_STUDIO_OWNER: 'Asignación dueño',
  DELETE_REVIEW: 'Reseña eliminada',
  CHANGE_STUDIO_PLAN: 'Cambio de plan B2B',
  APPROVE_STUDIO_REQUEST: 'Solicitud aprobada',
  REJECT_STUDIO_REQUEST: 'Solicitud descartada',
  DISMISS_REVIEW_REPORT: 'Reporte descartado',
};

const REPORT_STATUS_META = {
  pending: {
    label: 'Pendiente',
    badgeClass: 'bg-coral/15 text-coral',
    order: 0,
  },
  resolved: {
    label: 'Resuelto',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    order: 1,
  },
  dismissed: {
    label: 'Descartado',
    badgeClass: 'bg-navy/10 text-navy/60',
    order: 2,
  },
};

const REQUEST_STATUS_META = {
  pending: {
    label: 'Pendiente',
    badgeClass: 'bg-coral/15 text-coral',
    order: 0,
  },
  approved: {
    label: 'Aprobado',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    order: 1,
  },
  rejected: {
    label: 'Descartado',
    badgeClass: 'bg-navy/10 text-navy/60',
    order: 2,
  },
};

function slugifyStudioName(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveStudioRequestLink(rawValue) {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('@')) {
    const handle = normalizeInstagramHandle(trimmed);
    if (/^[a-zA-Z0-9._]{1,30}$/.test(handle)) {
      return {
        label: `@${handle}`,
        href: `https://instagram.com/${encodeURIComponent(handle)}`,
      };
    }
    return { label: trimmed, href: null };
  }

  if (/^[a-zA-Z0-9_]{2,30}$/.test(trimmed)) {
    return {
      label: `@${trimmed}`,
      href: `https://instagram.com/${encodeURIComponent(trimmed)}`,
    };
  }

  const normalizedUrl = normalizeExternalUrl(trimmed);
  if (!normalizedUrl) {
    return {
      label: trimmed,
      href: null,
    };
  }

  return {
    label: trimmed,
    href: normalizedUrl,
  };
}

function formatRequestDate(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function toDateInputValue(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [myRole, setMyRole] = useState(null);
  const [myUserId, setMyUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Estadísticas y filtro Reales vs Fake
  const [auditFilter, setAuditFilter] = useState('real'); // 'real' | 'demo' | 'all'
  const [usersCount, setUsersCount] = useState(0);
  const [checkinsCount, setCheckinsCount] = useState(0);

  // Datos principales
  const [recentUsers, setRecentUsers] = useState([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [searchedUsers, setSearchedUsers] = useState(null);
  const [searchingUsers, setSearchingUsers] = useState(false);

  // Estados para selección y guardado explícito de roles
  const [pendingRoles, setPendingRoles] = useState({});
  const [savingUserId, setSavingUserId] = useState(null);
  const [savedUserId, setSavedUserId] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [studios, setStudios] = useState([]);
  const [studioQuery, setStudioQuery] = useState('');
  const [emailInputs, setEmailInputs] = useState({});
  const [ownerLabels, setOwnerLabels] = useState({});
  const [savingStudioId, setSavingStudioId] = useState(null);
  const [savedStudioId, setSavedStudioId] = useState(null);

  // Estados para edición de Plan B2B (plan_tier + featured_until)
  const [pendingPlans, setPendingPlans] = useState({});
  const [pendingFeaturedUntil, setPendingFeaturedUntil] = useState({});
  const [savingPlanStudioId, setSavingPlanStudioId] = useState(null);
  const [savedPlanStudioId, setSavedPlanStudioId] = useState(null);

  // Doble firma, Embajadores y Bitácora
  const [approvals, setApprovals] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [voucherEmail, setVoucherEmail] = useState('');
  const [voucherStudioId, setVoucherStudioId] = useState('');
  const [voucherDesc, setVoucherDesc] = useState('1 Shake de proteína o clase cortesía');
  const [creatingVoucher, setCreatingVoucher] = useState(false);

  // Solicitudes de estudios (public.studio_requests)
  const [studioRequests, setStudioRequests] = useState([]);
  const [requestStatusFilter, setRequestStatusFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected'
  const [processingRequestId, setProcessingRequestId] = useState(null);
  const [approvingRequest, setApprovingRequest] = useState(null);
  const [newStudioName, setNewStudioName] = useState('');
  const [newStudioSlug, setNewStudioSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [newStudioZone, setNewStudioZone] = useState('');
  const [newStudioAddress, setNewStudioAddress] = useState('');
  const [newStudioLat, setNewStudioLat] = useState('');
  const [newStudioLng, setNewStudioLng] = useState('');
  const [newStudioLink, setNewStudioLink] = useState('');
  const [creatingStudioFromRequest, setCreatingStudioFromRequest] = useState(false);
  const [createStudioError, setCreateStudioError] = useState('');

  // Reportes de reseñas (public.review_reports — Apple 1.2 UGC)
  const [reviewReports, setReviewReports] = useState([]);
  const [reportStatusFilter, setReportStatusFilter] = useState('pending'); // 'pending' | 'resolved' | 'dismissed'
  const [processingReportId, setProcessingReportId] = useState(null);

  const [tab, setTab] = useState('reviews'); // 'reviews' | 'reports' | 'studios' | 'requests' | 'users' | 'approvals'

  const isAdmin1 = myRole === 'admin_1' || myRole === 'admin';
  const isAdmin2 = myRole === 'admin_2';
  const isAuditor = myRole === 'auditor';
  const canWrite = isAdmin1 || isAdmin2;

  async function loadCheckinsCount(filterMode) {
    let query = supabase
      .from('passport_entries')
      .select('id', { count: 'exact', head: true });

    if (filterMode === 'real') query = query.eq('is_demo', false);
    if (filterMode === 'demo') query = query.eq('is_demo', true);

    const { count } = await query;
    setCheckinsCount(count || 0);
  }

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

    setMyUserId(session.user.id);

    const { data: myProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single();

    const allowedRoles = ['admin_1', 'admin_2', 'auditor', 'admin'];
    if (!myProfile?.role || !allowedRoles.includes(myProfile.role)) {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    setMyRole(myProfile.role);
    setAuthorized(true);

    const [
      usersCountRes,
      recentUsersRes,
      reviewsRes,
      studiosRes,
      approvalsRes,
      vouchersRes,
      logsRes,
      studioRequestsRes,
      reviewReportsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase
        .from('profiles')
        .select('id, name, email, role, membership, home_zone, created_at')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('reviews')
        .select('*, studios(name, slug)')
        .order('created_at', { ascending: false }),
      supabase
        .from('studios')
        .select(
          'id, name, slug, zone, owner_id, monthly_rewards, plan_tier, plan_status, featured_until, dropin_price'
        )
        .order('name', { ascending: true }),
      supabase
        .from('admin_approvals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('ambassador_vouchers')
        .select('*, profiles:ambassador_id(name, email), studios(name)')
        .order('expires_at', { ascending: false })
        .limit(30),
      supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40),
      supabase
        .from('studio_requests')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('review_reports')
        .select('*, reviews(id, comment, author_name, rating, studio_rating, studio_id, studios(name, slug))')
        .order('created_at', { ascending: false }),
    ]);

    setUsersCount(usersCountRes.count || 0);
    if (recentUsersRes.data) setRecentUsers(recentUsersRes.data);
    if (reviewsRes.data) setReviews(reviewsRes.data);
    if (approvalsRes.data) setApprovals(approvalsRes.data);
    if (vouchersRes.data) setVouchers(vouchersRes.data);
    if (logsRes.data) setAuditLogs(logsRes.data);
    if (studioRequestsRes?.data) setStudioRequests(studioRequestsRes.data);

    if (reviewReportsRes?.data) {
      setReviewReports(reviewReportsRes.data);
    } else if (reviewReportsRes?.error) {
      // Fallback si el join embebido no está configurado por FK en el esquema
      const plainReportsRes = await supabase
        .from('review_reports')
        .select('*')
        .order('created_at', { ascending: false });
      if (plainReportsRes?.data) setReviewReports(plainReportsRes.data);
    }

    if (studiosRes.data) {
      setStudios(studiosRes.data);
      const assignedIds = Array.from(
        new Set(studiosRes.data.map((s) => s.owner_id).filter(Boolean))
      );

      if (assignedIds.length > 0) {
        const { data: ownersData } = await supabase
          .from('profiles')
          .select('id, name, email')
          .in('id', assignedIds);

        if (ownersData) {
          const labelsMap = {};
          ownersData.forEach((o) => {
            labelsMap[o.id] = o.email || o.name || o.id.slice(0, 8);
          });
          setOwnerLabels(labelsMap);
        }
      }
    }

    await loadCheckinsCount(auditFilter);
    setLoading(false);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  useEffect(() => {
    if (authorized) {
      loadCheckinsCount(auditFilter);
    }
  }, [auditFilter, authorized]);

  async function refreshAuditLogs() {
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);
    if (data) setAuditLogs(data);
  }

  async function logAuditEventSafely(action, oldData, newData) {
    try {
      await supabase.from('audit_logs').insert({
        action,
        actor_role: myRole || 'admin_1',
        old_data: oldData,
        new_data: newData,
      });
    } catch {
      // Si audit_logs es poblado exclusivamente por triggers RLS, ignorar silenciosamente
    }
  }

  async function handleDeleteReview(id) {
    if (!isAdmin1) return;
    const ok = window.confirm('¿Seguro que quieres eliminar esta reseña?');
    if (!ok) return;

    const { error } = await supabase.from('reviews').delete().eq('id', id);
    if (!error) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      await refreshAuditLogs();
    } else {
      alert('Error al eliminar: ' + error.message);
    }
  }

  async function handleSearchUsers(e) {
    e.preventDefault();
    const q = sanitizePostgrestSearchTerm(userSearchQuery);
    if (!q) {
      setSearchedUsers(null);
      return;
    }

    setSearchingUsers(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, email, role, membership, home_zone, created_at')
      .or(`email.ilike.%${q}%,name.ilike.%${q}%`)
      .limit(30);

    setSearchingUsers(false);
    if (!error && data) {
      setSearchedUsers(data);
    }
  }

  // Guardado explícito de rol al presionar "Guardar"
  async function handleSaveUserRole(user) {
    if (!isAdmin1) {
      alert('Solo Admin 1 puede modificar roles de usuario.');
      return;
    }

    const selectedRole = pendingRoles[user.id] ?? user.role ?? 'user';
    if (selectedRole === user.role) return;

    setSavingUserId(user.id);
    setSavedUserId(null);

    const { error } = await supabase
      .from('profiles')
      .update({ role: selectedRole })
      .eq('id', user.id);

    setSavingUserId(null);

    if (error) {
      alert('Error al guardar rol: ' + error.message);
      return;
    }

    setRecentUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, role: selectedRole } : u))
    );
    if (searchedUsers) {
      setSearchedUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: selectedRole } : u))
      );
    }
    setPendingRoles((prev) => {
      const copy = { ...prev };
      delete copy[user.id];
      return copy;
    });

    setSavedUserId(user.id);
    setTimeout(() => {
      setSavedUserId((curr) => (curr === user.id ? null : curr));
    }, 2500);

    await refreshAuditLogs();
  }

  // Cambio de Plan B2B (plan_tier + featured_until) con soporte de doble firma para Admin 2
  async function handleSaveStudioPlan(studio) {
    if (!canWrite) return;

    const currentPlan = studio.plan_tier || 'free';
    const nextPlan = pendingPlans[studio.id] ?? currentPlan;

    const currentDateStr = toDateInputValue(studio.featured_until);
    const draftDateStr =
      pendingFeaturedUntil[studio.id] !== undefined
        ? pendingFeaturedUntil[studio.id]
        : currentDateStr;

    const nextFeaturedUntilIso =
      nextPlan === 'featured' && draftDateStr
        ? new Date(`${draftDateStr}T23:59:59-06:00`).toISOString()
        : nextPlan === 'featured'
        ? null
        : null;

    if (nextPlan === currentPlan && draftDateStr === currentDateStr) {
      return;
    }

    setSavingPlanStudioId(studio.id);
    setSavedPlanStudioId(null);

    // Regla AGENT_RULES.md §2: Admin 2 solicita doble firma (50% + 50%)
    if (isAdmin2) {
      const { data: newApproval, error: appErr } = await supabase
        .from('admin_approvals')
        .insert({
          action_type: 'change_studio_plan',
          target_table: 'studios',
          target_id: studio.id,
          payload: {
            studio: studio.name,
            old_plan_tier: currentPlan,
            plan_tier: nextPlan,
            featured_until: nextFeaturedUntilIso,
          },
          requested_by: myUserId,
        })
        .select()
        .single();

      setSavingPlanStudioId(null);

      if (appErr) {
        alert('Error al crear solicitud de doble firma: ' + appErr.message);
        return;
      }

      if (newApproval) {
        setApprovals((prev) => [newApproval, ...prev]);
      }
      alert(
        'Solicitud de cambio de plan enviada (50%). Falta la firma de Admin 1.'
      );
      return;
    }

    const { error } = await supabase
      .from('studios')
      .update({
        plan_tier: nextPlan,
        plan_status: 'active',
        featured_until: nextFeaturedUntilIso,
      })
      .eq('id', studio.id);

    setSavingPlanStudioId(null);

    if (error) {
      alert('No se pudo actualizar el plan del estudio: ' + error.message);
      return;
    }

    await logAuditEventSafely(
      'CHANGE_STUDIO_PLAN',
      {
        studio: studio.name,
        studio_id: studio.id,
        plan_tier: currentPlan,
        featured_until: studio.featured_until || null,
      },
      {
        studio: studio.name,
        studio_id: studio.id,
        plan_tier: nextPlan,
        featured_until: nextFeaturedUntilIso,
      }
    );

    setStudios((prev) =>
      prev.map((s) =>
        s.id === studio.id
          ? {
              ...s,
              plan_tier: nextPlan,
              plan_status: 'active',
              featured_until: nextFeaturedUntilIso,
            }
          : s
      )
    );

    setPendingPlans((prev) => {
      const copy = { ...prev };
      delete copy[studio.id];
      return copy;
    });
    setPendingFeaturedUntil((prev) => {
      const copy = { ...prev };
      delete copy[studio.id];
      return copy;
    });

    setSavedPlanStudioId(studio.id);
    setTimeout(() => {
      setSavedPlanStudioId((curr) => (curr === studio.id ? null : curr));
    }, 2500);

    await refreshAuditLogs();
  }

  async function handleAssignByEmail(studioId, useDualApproval = false) {
    if (!canWrite) return;

    const rawEmail = (emailInputs[studioId] || '').trim().toLowerCase();
    if (!rawEmail) {
      alert('Escribe el correo electrónico del usuario dueño del estudio.');
      return;
    }

    setSavingStudioId(studioId);
    setSavedStudioId(null);

    const { data: targetUser, error: userErr } = await supabase
      .from('profiles')
      .select('id, name, email')
      .ilike('email', rawEmail)
      .maybeSingle();

    if (userErr || !targetUser) {
      setSavingStudioId(null);
      alert('No encontramos ningún usuario registrado en Orza con ese correo.');
      return;
    }

    if (isAdmin2 || useDualApproval) {
      const { data: newApproval, error: appErr } = await supabase
        .from('admin_approvals')
        .insert({
          action_type: 'assign_studio_owner',
          target_table: 'studios',
          target_id: studioId,
          payload: {
            owner_id: targetUser.id,
            owner_email: targetUser.email,
          },
          requested_by: myUserId,
        })
        .select()
        .single();

      setSavingStudioId(null);

      if (appErr) {
        alert('Error al crear solicitud de doble firma: ' + appErr.message);
        return;
      }

      if (newApproval) {
        setApprovals((prev) => [newApproval, ...prev]);
      }
      setEmailInputs((prev) => ({ ...prev, [studioId]: '' }));
      alert('Solicitud enviada (50%). Falta la firma del segundo administrador.');
      return;
    }

    const { error } = await supabase
      .from('studios')
      .update({ owner_id: targetUser.id })
      .eq('id', studioId);

    setSavingStudioId(null);

    if (error) {
      alert('No se pudo asignar el dueño: ' + error.message);
      return;
    }

    setStudios((prev) =>
      prev.map((s) => (s.id === studioId ? { ...s, owner_id: targetUser.id } : s))
    );
    setOwnerLabels((prev) => ({
      ...prev,
      [targetUser.id]:
        targetUser.email || targetUser.name || targetUser.id.slice(0, 8),
    }));
    setEmailInputs((prev) => ({ ...prev, [studioId]: '' }));
    setSavedStudioId(studioId);
    setTimeout(() => {
      setSavedStudioId((curr) => (curr === studioId ? null : curr));
    }, 2500);
    await refreshAuditLogs();
  }

  async function handleClearOwner(studioId) {
    if (!isAdmin1) {
      alert('Solo Admin 1 puede desvincular dueños directamente.');
      return;
    }
    setSavingStudioId(studioId);
    const { error } = await supabase
      .from('studios')
      .update({ owner_id: null })
      .eq('id', studioId);

    setSavingStudioId(null);
    if (!error) {
      setStudios((prev) =>
        prev.map((s) => (s.id === studioId ? { ...s, owner_id: null } : s))
      );
      await refreshAuditLogs();
    }
  }

  async function handleResolveApproval(approval, decision) {
    if (!canWrite) return;

    const { error } = await supabase
      .from('admin_approvals')
      .update({
        status: decision,
        approved_by: myUserId,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', approval.id);

    if (error) {
      alert('No se pudo procesar la firma: ' + error.message);
      return;
    }

    // Ejecutar cambio de plan B2B al aprobar doble firma si corresponde
    if (
      decision === 'approved' &&
      approval.action_type === 'change_studio_plan' &&
      approval.target_id &&
      approval.payload?.plan_tier
    ) {
      const { error: planErr } = await supabase
        .from('studios')
        .update({
          plan_tier: approval.payload.plan_tier,
          plan_status: 'active',
          featured_until: approval.payload.featured_until || null,
        })
        .eq('id', approval.target_id);

      if (!planErr) {
        await logAuditEventSafely(
          'CHANGE_STUDIO_PLAN',
          {
            studio: approval.payload.studio || approval.target_id,
            studio_id: approval.target_id,
            plan_tier: approval.payload.old_plan_tier || 'free',
          },
          {
            studio: approval.payload.studio || approval.target_id,
            studio_id: approval.target_id,
            plan_tier: approval.payload.plan_tier,
            featured_until: approval.payload.featured_until || null,
          }
        );
      }
    }

    await loadAdminData();
  }

  async function handleCreateAmbassadorVoucher(e) {
    e.preventDefault();
    if (!isAdmin1) return;

    const cleanEmail = voucherEmail.trim().toLowerCase();
    if (!cleanEmail || !voucherDesc.trim()) {
      alert('Ingresa el correo del embajador y el beneficio.');
      return;
    }

    setCreatingVoucher(true);

    const { data: ambUser } = await supabase
      .from('profiles')
      .select('id, name, email')
      .ilike('email', cleanEmail)
      .maybeSingle();

    if (!ambUser) {
      setCreatingVoucher(false);
      alert('No existe ningún usuario con ese correo.');
      return;
    }

    const randomCode = `ORZA-EMB-${Math.floor(1000 + Math.random() * 9000)}`;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const { data: created, error } = await supabase
      .from('ambassador_vouchers')
      .insert({
        ambassador_id: ambUser.id,
        studio_id: voucherStudioId || null,
        code: randomCode,
        benefit_description: voucherDesc.trim(),
        expires_at: expiresAt.toISOString(),
      })
      .select('*, profiles:ambassador_id(name, email), studios(name)')
      .single();

    setCreatingVoucher(false);

    if (error) {
      alert('Error al generar código: ' + error.message);
      return;
    }

    if (created) {
      setVouchers((prev) => [created, ...prev]);
    }
    setVoucherEmail('');
    alert(`Código generado: ${randomCode}`);
  }

  function openApproveStudioModal(req) {
    if (!canWrite || !req) return;
    const initialName = String(req.studio_name || '').trim();
    setApprovingRequest(req);
    setNewStudioName(initialName);
    setNewStudioSlug(slugifyStudioName(initialName));
    setSlugManuallyEdited(false);
    setNewStudioZone(String(req.zone || '').trim());
    setNewStudioAddress('');
    setNewStudioLat('');
    setNewStudioLng('');
    setNewStudioLink(String(req.instagram_or_link || '').trim());
    setCreateStudioError('');
    setCreatingStudioFromRequest(false);
  }

  function closeApproveStudioModal() {
    if (creatingStudioFromRequest) return;
    setApprovingRequest(null);
    setCreateStudioError('');
  }

  async function handleRejectStudioRequest(req) {
    if (!canWrite || !req) return;
    const ok = window.confirm(
      `¿Seguro que quieres descartar la solicitud de "${req.studio_name}"?`
    );
    if (!ok) return;

    setProcessingRequestId(req.id);
    const { error } = await supabase
      .from('studio_requests')
      .update({ status: 'rejected' })
      .eq('id', req.id);

    setProcessingRequestId(null);

    if (error) {
      alert('Error al descartar la solicitud: ' + error.message);
      return;
    }

    setStudioRequests((prev) =>
      prev.map((item) =>
        item.id === req.id ? { ...item, status: 'rejected' } : item
      )
    );
    await logAuditEventSafely(
      'REJECT_STUDIO_REQUEST',
      { request_id: req.id, studio_name: req.studio_name, status: req.status || 'pending' },
      { request_id: req.id, studio_name: req.studio_name, status: 'rejected' }
    );
    await refreshAuditLogs();
  }

  async function handleApproveAndCreateStudio(e) {
    e.preventDefault();
    if (!canWrite || !approvingRequest || creatingStudioFromRequest) return;

    const cleanName = newStudioName.trim();
    const cleanSlug = slugifyStudioName(newStudioSlug);
    const cleanZone = newStudioZone.trim();
    const cleanAddress = newStudioAddress.trim();
    const rawLat = newStudioLat.trim();
    const rawLng = newStudioLng.trim();
    const rawLink = newStudioLink.trim();

    if (!cleanName || !cleanSlug || !cleanZone) {
      setCreateStudioError('Nombre, slug y zona son obligatorios.');
      return;
    }

    let parsedLat = null;
    if (rawLat !== '') {
      const n = Number(rawLat);
      if (Number.isNaN(n) || n < -90 || n > 90) {
        setCreateStudioError('Latitud inválida (debe ser un número entre -90 y 90).');
        return;
      }
      parsedLat = n;
    }

    let parsedLng = null;
    if (rawLng !== '') {
      const n = Number(rawLng);
      if (Number.isNaN(n) || n < -180 || n > 180) {
        setCreateStudioError('Longitud inválida (debe ser un número entre -180 y 180).');
        return;
      }
      parsedLng = n;
    }

    const resolvedLink = resolveStudioRequestLink(rawLink);
    if (rawLink && !resolvedLink?.href) {
      setCreateStudioError(
        'Instagram o sitio web inválido. Usa @usuario o una URL válida (ej. https://...).'
      );
      return;
    }

    setCreatingStudioFromRequest(true);
    setCreateStudioError('');

    const insertPayload = {
      name: cleanName,
      slug: cleanSlug,
      zone: cleanZone,
      plan_tier: 'free',
      is_demo: false,
    };

    if (cleanAddress) insertPayload.address = cleanAddress;
    if (parsedLat !== null) insertPayload.lat = parsedLat;
    if (parsedLng !== null) insertPayload.lng = parsedLng;
    if (resolvedLink?.href) insertPayload.website_url = resolvedLink.href;

    const selectCols =
      'id, name, slug, zone, owner_id, monthly_rewards, plan_tier, plan_status, featured_until, dropin_price';

    let { data: createdStudio, error: insertError } = await supabase
      .from('studios')
      .insert(insertPayload)
      .select(selectCols)
      .single();

    if (
      insertError &&
      (insertError.code === '42703' || insertError.code === 'PGRST204')
    ) {
      const fallbackPayload = { ...insertPayload };
      const msg = String(insertError.message || '');
      ['address', 'website_url', 'is_demo', 'plan_tier', 'lat', 'lng'].forEach((col) => {
        if (msg.includes(col)) {
          delete fallbackPayload[col];
        }
      });
      const retryRes = await supabase
        .from('studios')
        .insert(fallbackPayload)
        .select(selectCols)
        .single();
      createdStudio = retryRes.data;
      insertError = retryRes.error;
    }

    if (insertError) {
      setCreatingStudioFromRequest(false);
      if (
        insertError.code === '23505' ||
        String(insertError.message || '').toLowerCase().includes('duplicate')
      ) {
        setCreateStudioError(
          'Ya existe un estudio con ese slug. Edita el slug e intenta nuevamente.'
        );
      } else {
        setCreateStudioError('Error al dar de alta el estudio: ' + insertError.message);
      }
      return;
    }

    const { error: updateReqError } = await supabase
      .from('studio_requests')
      .update({ status: 'approved' })
      .eq('id', approvingRequest.id);

    setCreatingStudioFromRequest(false);

    if (createdStudio) {
      setStudios((prev) =>
        [...prev, createdStudio].sort((a, b) =>
          String(a.name || '').localeCompare(String(b.name || ''), 'es')
        )
      );
    }

    if (updateReqError) {
      setCreateStudioError(
        `El estudio se creó, pero no se pudo actualizar la solicitud: ${updateReqError.message}`
      );
      return;
    }

    setStudioRequests((prev) =>
      prev.map((item) =>
        item.id === approvingRequest.id ? { ...item, status: 'approved' } : item
      )
    );

    await logAuditEventSafely(
      'APPROVE_STUDIO_REQUEST',
      { request_id: approvingRequest.id, studio_name: approvingRequest.studio_name, status: 'pending' },
      { request_id: approvingRequest.id, studio_id: createdStudio?.id, slug: cleanSlug, status: 'approved' }
    );
    await refreshAuditLogs();

    setApprovingRequest(null);
    setCreateStudioError('');
  }

  async function handleDismissReviewReport(report) {
    if (!canWrite || !report) return;
    setProcessingReportId(report.id);

    const { error } = await supabase
      .from('review_reports')
      .update({ status: 'dismissed' })
      .eq('id', report.id);

    setProcessingReportId(null);

    if (error) {
      alert('Error al descartar reporte: ' + error.message);
      return;
    }

    setReviewReports((prev) =>
      prev.map((item) =>
        item.id === report.id ? { ...item, status: 'dismissed' } : item
      )
    );
    await logAuditEventSafely(
      'DISMISS_REVIEW_REPORT',
      { report_id: report.id, review_id: report.review_id, status: report.status || 'pending' },
      { report_id: report.id, review_id: report.review_id, status: 'dismissed' }
    );
    await refreshAuditLogs();
  }

  async function handleDeleteReportedReview(report) {
    if (!isAdmin1 || !report) return;
    const ok = window.confirm(
      '¿Seguro que quieres eliminar esta reseña y marcar el reporte como resuelto?'
    );
    if (!ok) return;

    setProcessingReportId(report.id);

    // 1. Marcar el reporte como resolved primero (resiliente si FK es ON DELETE CASCADE)
    const { error: updateError } = await supabase
      .from('review_reports')
      .update({ status: 'resolved' })
      .eq('id', report.id);

    if (updateError) {
      setProcessingReportId(null);
      alert('Error al actualizar el reporte: ' + updateError.message);
      return;
    }

    // 2. Eliminar la reseña correspondiente en public.reviews (si aún existe)
    if (report.review_id) {
      const { error: deleteError } = await supabase
        .from('reviews')
        .delete()
        .eq('id', report.review_id);

      if (deleteError) {
        setProcessingReportId(null);
        alert('Error al eliminar la reseña: ' + deleteError.message);
        return;
      }

      setReviews((prev) => prev.filter((r) => r.id !== report.review_id));
      await logAuditEventSafely(
        'DELETE_REVIEW',
        { review_id: report.review_id, report_id: report.id, reason: report.reason },
        { deleted: true, status: 'resolved' }
      );
    }

    setProcessingReportId(null);
    setReviewReports((prev) =>
      prev.map((item) =>
        item.id === report.id ||
        (report.review_id && item.review_id === report.review_id)
          ? { ...item, status: 'resolved', reviews: null }
          : item
      )
    );
    await refreshAuditLogs();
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
          Esta sección es exclusiva para administradores y auditores de Orza.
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

  const pendingApprovalsCount = approvals.filter((a) => a.status === 'pending').length;
  const displayedUsers = searchedUsers !== null ? searchedUsers : recentUsers;

  const sortedStudioRequests = [...studioRequests].sort((a, b) => {
    const orderA = REQUEST_STATUS_META[a.status || 'pending']?.order ?? 9;
    const orderB = REQUEST_STATUS_META[b.status || 'pending']?.order ?? 9;
    if (orderA !== orderB) return orderA - orderB;
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });

  const pendingRequestsCount = studioRequests.filter(
    (r) => (r.status || 'pending') === 'pending'
  ).length;
  const approvedRequestsCount = studioRequests.filter(
    (r) => r.status === 'approved'
  ).length;
  const rejectedRequestsCount = studioRequests.filter(
    (r) => r.status === 'rejected'
  ).length;

  const filteredStudioRequests = sortedStudioRequests.filter(
    (r) => (r.status || 'pending') === requestStatusFilter
  );

  const reviewsById = reviews.reduce((acc, rev) => {
    acc[rev.id] = rev;
    return acc;
  }, {});

  const sortedReviewReports = [...reviewReports].sort((a, b) => {
    const orderA = REPORT_STATUS_META[a.status || 'pending']?.order ?? 9;
    const orderB = REPORT_STATUS_META[b.status || 'pending']?.order ?? 9;
    if (orderA !== orderB) return orderA - orderB;
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });

  const pendingReportsCount = reviewReports.filter(
    (r) => (r.status || 'pending') === 'pending'
  ).length;
  const resolvedReportsCount = reviewReports.filter(
    (r) => r.status === 'resolved'
  ).length;
  const dismissedReportsCount = reviewReports.filter(
    (r) => r.status === 'dismissed'
  ).length;

  const filteredReviewReports = sortedReviewReports.filter(
    (r) => (r.status || 'pending') === reportStatusFilter
  );

  const filteredStudios = studios.filter((s) =>
    matchesSearchTokens(studioQuery, [
      s.name,
      s.zone,
      s.slug,
      s.plan_tier || 'free',
    ])
  );

  return (
    <main className="max-w-md md:max-w-3xl mx-auto min-h-screen px-4 pt-6 pb-16">
      {/* Header */}
      <header className="mb-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <OrzaBrandLink variant="compact" />
          <Link
            href="/perfil"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-navy/60 hover:text-navy transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Volver a Perfil
          </Link>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-coral text-[10px] font-bold uppercase tracking-[0.2em]">
            <Shield className="w-3.5 h-3.5" /> {ROLE_LABELS[myRole] || 'Admin'}
          </div>
          {isAuditor && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-navy/10 text-navy">
              <Eye className="w-3 h-3" /> Solo Lectura
            </span>
          )}
        </div>
        <h1
          className="text-3xl font-semibold text-navy leading-none mt-1"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          Panel Maestro
        </h1>
      </header>

      {/* Filtro Auditoría: Reales vs Fake/Demo */}
      <div className="flex items-center justify-between bg-white rounded-2xl p-2 border border-navy/10 mb-3">
        <span className="text-[11px] font-semibold text-navy/70 pl-2">
          Datos Check-ins:
        </span>
        <div className="flex gap-1">
          {[
            { id: 'real', label: 'Reales' },
            { id: 'demo', label: 'Fake / Demo' },
            { id: 'all', label: 'Todos' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setAuditFilter(opt.id)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition ${
                auditFilter === opt.id
                  ? 'bg-coral text-white'
                  : 'text-navy/60 hover:bg-cream'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-3 gap-2.5 mb-5">
        <div className="bg-navy text-cream rounded-2xl p-3.5">
          <Users className="w-4 h-4 text-coral mb-2" />
          <p className="text-2xl font-bold leading-none">{usersCount}</p>
          <p className="text-[10px] uppercase tracking-wider text-cream/65 mt-1">
            Usuarios
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm">
          <Stamp className="w-4 h-4 text-coral mb-2" />
          <p className="text-2xl font-bold text-navy leading-none">
            {checkinsCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/50 mt-1">
            Check-ins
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
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-white p-1 border border-navy/10 mb-4">
        <button
          onClick={() => setTab('reviews')}
          className={`flex-1 shrink-0 whitespace-nowrap px-2.5 py-2 rounded-lg text-[11px] font-semibold transition ${
            tab === 'reviews' ? 'bg-navy text-cream' : 'text-navy/60 hover:text-navy'
          }`}
        >
          Reseñas
        </button>
        <button
          onClick={() => setTab('reports')}
          className={`flex-1 shrink-0 whitespace-nowrap px-2.5 py-2 rounded-lg text-[11px] font-semibold transition inline-flex items-center justify-center gap-1.5 ${
            tab === 'reports' ? 'bg-navy text-cream' : 'text-navy/60 hover:text-navy'
          }`}
        >
          <span>Reportes</span>
          {pendingReportsCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                tab === 'reports'
                  ? 'bg-coral text-white'
                  : 'bg-coral/15 text-coral'
              }`}
            >
              {pendingReportsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('studios')}
          className={`flex-1 shrink-0 whitespace-nowrap px-2.5 py-2 rounded-lg text-[11px] font-semibold transition ${
            tab === 'studios' ? 'bg-navy text-cream' : 'text-navy/60 hover:text-navy'
          }`}
        >
          Estudios
        </button>
        <button
          onClick={() => setTab('requests')}
          className={`flex-1 shrink-0 whitespace-nowrap px-2.5 py-2 rounded-lg text-[11px] font-semibold transition inline-flex items-center justify-center gap-1.5 ${
            tab === 'requests' ? 'bg-navy text-cream' : 'text-navy/60 hover:text-navy'
          }`}
        >
          <span>Solicitudes</span>
          {pendingRequestsCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                tab === 'requests'
                  ? 'bg-coral text-white'
                  : 'bg-coral/15 text-coral'
              }`}
            >
              {pendingRequestsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('users')}
          className={`flex-1 shrink-0 whitespace-nowrap px-2.5 py-2 rounded-lg text-[11px] font-semibold transition ${
            tab === 'users' ? 'bg-navy text-cream' : 'text-navy/60 hover:text-navy'
          }`}
        >
          Roles/Emb
        </button>
        <button
          onClick={() => setTab('approvals')}
          className={`flex-1 shrink-0 whitespace-nowrap px-2.5 py-2 rounded-lg text-[11px] font-semibold transition relative ${
            tab === 'approvals' ? 'bg-navy text-cream' : 'text-navy/60 hover:text-navy'
          }`}
        >
          Bitácora {pendingApprovalsCount > 0 ? `(${pendingApprovalsCount})` : ''}
        </button>
      </div>

      {/* PESTAÑA 1: RESEÑAS */}
      {tab === 'reviews' &&
        (reviews.length === 0 ? (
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
                        {rev.studio_rating ?? rev.rating}
                      </span>
                    </p>
                  </div>
                  {isAdmin1 && (
                    <button
                      onClick={() => handleDeleteReview(rev.id)}
                      className="p-2 rounded-xl bg-coral/10 text-coral hover:bg-coral hover:text-white transition"
                      title="Eliminar reseña (Solo Admin 1)"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {rev.coach_name && (
                  <p className="text-[11px] text-navy/65">
                    Coach: <strong>{rev.coach_name}</strong>
                    {rev.coach_rating ? ` · ★ ${rev.coach_rating}` : ''}
                  </p>
                )}

                <p className="text-xs text-navy/85 leading-relaxed bg-cream/60 p-3 rounded-xl">
                  {rev.comment}
                </p>
              </div>
            ))}
          </div>
        ))}

      {/* PESTAÑA 2: ESTUDIOS (Plan B2B + Dueños) */}
      {tab === 'studios' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-navy/40" />
            <input
              type="text"
              placeholder="Buscar estudio, zona o plan (free/partner/featured)..."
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
              const currentOwnerLabel = st.owner_id
                ? ownerLabels[st.owner_id] || st.owner_id.slice(0, 8)
                : null;

              const currentPlan = st.plan_tier || 'free';
              const draftPlan = pendingPlans[st.id] ?? currentPlan;
              const currentFeaturedDate = toDateInputValue(st.featured_until);
              const draftFeaturedDate =
                pendingFeaturedUntil[st.id] !== undefined
                  ? pendingFeaturedUntil[st.id]
                  : currentFeaturedDate;
              const planChanged =
                draftPlan !== currentPlan ||
                (draftPlan === 'featured' &&
                  draftFeaturedDate !== currentFeaturedDate);
              const isSavingPlan = savingPlanStudioId === st.id;
              const isSavedPlan = savedPlanStudioId === st.id;

              return (
                <div
                  key={st.id}
                  className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy truncate">
                        {st.name}
                      </p>
                      <p className="text-[11px] text-navy/55 truncate">
                        {st.zone}
                        {st.dropin_price ? ` · Drop-in $${st.dropin_price}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          currentPlan === 'featured'
                            ? 'bg-coral text-white'
                            : currentPlan === 'partner'
                            ? 'bg-sky/40 text-navy'
                            : 'bg-navy/10 text-navy/70'
                        }`}
                      >
                        {currentPlan === 'featured' ? (
                          <Award className="w-3 h-3" />
                        ) : currentPlan === 'partner' ? (
                          <BadgeCheck className="w-3 h-3" />
                        ) : null}
                        {PLAN_TIERS[currentPlan]?.label || currentPlan}
                      </span>
                      {rewardsCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-coral/15 text-coral">
                          <Gift className="w-3 h-3" /> {rewardsCount}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Gestión de Plan B2B (plan_tier + featured_until) */}
                  {canWrite && (
                    <div className="p-2.5 rounded-xl bg-cream/70 border border-navy/5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-navy/60">
                          Plan B2B
                        </span>
                        {st.featured_until && currentPlan === 'featured' && (
                          <span className="text-[10px] text-coral font-semibold">
                            Destacado hasta{' '}
                            {new Date(st.featured_until).toLocaleDateString(
                              'es-MX',
                              { day: '2-digit', month: 'short', year: 'numeric' }
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={draftPlan}
                          onChange={(e) =>
                            setPendingPlans((prev) => ({
                              ...prev,
                              [st.id]: e.target.value,
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-semibold text-navy outline-none"
                        >
                          <option value="free">Free</option>
                          <option value="partner">Partner</option>
                          <option value="featured">Featured</option>
                        </select>

                        {draftPlan === 'featured' && (
                          <input
                            type="date"
                            value={draftFeaturedDate}
                            onChange={(e) =>
                              setPendingFeaturedUntil((prev) => ({
                                ...prev,
                                [st.id]: e.target.value,
                              }))
                            }
                            title="Vigencia featured_until"
                            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-white border border-navy/10 text-[11px] text-navy outline-none"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => handleSaveStudioPlan(st)}
                          disabled={isSavingPlan || (!planChanged && !isSavedPlan)}
                          className={`ml-auto px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                            isSavedPlan
                              ? 'bg-navy text-cream'
                              : planChanged
                              ? 'bg-coral text-white'
                              : 'bg-navy/10 text-navy/35 cursor-not-allowed'
                          }`}
                        >
                          {isSavingPlan ? (
                            '...'
                          ) : isSavedPlan ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : isAdmin2 ? (
                            'Solicitar (50%)'
                          ) : (
                            'Guardar plan'
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {currentOwnerLabel && (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-cream/80 text-[11px] text-navy">
                      <span className="truncate">
                        Dueño: <strong>{currentOwnerLabel}</strong>
                      </span>
                      {isAdmin1 && (
                        <button
                          type="button"
                          onClick={() => handleClearOwner(st.id)}
                          disabled={savingStudioId === st.id}
                          className="text-navy/45 hover:text-coral transition shrink-0"
                          title="Quitar dueño"
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {canWrite && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="email"
                        placeholder="Correo del dueño en Orza..."
                        value={emailInputs[st.id] || ''}
                        onChange={(e) =>
                          setEmailInputs((prev) => ({
                            ...prev,
                            [st.id]: e.target.value,
                          }))
                        }
                        className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-cream/70 border border-navy/10 text-xs text-navy outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => handleAssignByEmail(st.id, false)}
                        disabled={savingStudioId === st.id}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                          savedStudioId === st.id
                            ? 'bg-navy text-cream'
                            : 'bg-coral text-white'
                        }`}
                      >
                        {savingStudioId === st.id ? (
                          '...'
                        ) : savedStudioId === st.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : isAdmin2 ? (
                          'Solicitar (50%)'
                        ) : (
                          'Asignar'
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PESTAÑA 3: ROLES DE USUARIO + CÓDIGOS DE EMBAJADOR */}
      {tab === 'users' && (
        <div className="space-y-4">
          {isAdmin1 && (
            <form
              onSubmit={handleCreateAmbassadorVoucher}
              className="bg-navy text-cream rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-coral text-[10px] font-bold uppercase tracking-wider">
                <Ticket className="w-3.5 h-3.5" /> Generar Cortesía Embajador
              </div>
              <input
                type="email"
                placeholder="Correo del embajador..."
                value={voucherEmail}
                onChange={(e) => setVoucherEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-cream placeholder:text-cream/50 outline-none"
              />
              <select
                value={voucherStudioId}
                onChange={(e) => setVoucherStudioId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-cream outline-none"
              >
                <option value="" className="text-navy">
                  Válido en cualquier estudio aliado
                </option>
                {studios.map((s) => (
                  <option key={s.id} value={s.id} className="text-navy">
                    {s.name} ({s.zone})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Descripción (ej. 1 Proteína o Clase cortesía)"
                value={voucherDesc}
                onChange={(e) => setVoucherDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-cream placeholder:text-cream/50 outline-none"
              />
              <button
                type="submit"
                disabled={creatingVoucher}
                className="w-full py-2 rounded-xl bg-coral text-white text-xs font-semibold"
              >
                {creatingVoucher ? 'Generando...' : 'Crear código descubierto'}
              </button>
            </form>
          )}

          <form onSubmit={handleSearchUsers} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-navy/40" />
              <input
                type="text"
                placeholder="Buscar usuario por correo o nombre..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-navy/10 text-xs outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searchingUsers}
              className="px-3.5 py-2 rounded-xl bg-navy text-cream text-xs font-semibold"
            >
              {searchingUsers ? '...' : 'Buscar'}
            </button>
          </form>

          {/* Lista de usuarios con selector y botón explícito "Guardar" */}
          <div className="space-y-2.5">
            {displayedUsers.map((u) => {
              const draftRole = pendingRoles[u.id] ?? u.role ?? 'user';
              const hasChanged = draftRole !== (u.role || 'user');
              const isSaving = savingUserId === u.id;
              const isSaved = savedUserId === u.id;

              return (
                <div
                  key={u.id}
                  className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy truncate">
                        {u.name || 'Sin nombre'}
                      </p>
                      <p className="text-[11px] text-navy/55 truncate">{u.email}</p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-navy/10 text-navy shrink-0">
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </div>

                  {isAdmin1 && (
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-navy/5">
                      <span className="text-[11px] text-navy/55 shrink-0">
                        Perfil:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={draftRole}
                          onChange={(e) =>
                            setPendingRoles((prev) => ({
                              ...prev,
                              [u.id]: e.target.value,
                            }))
                          }
                          className="text-xs font-semibold text-navy bg-cream px-2.5 py-1.5 rounded-lg border border-navy/10 outline-none"
                        >
                          <option value="user">Usuario</option>
                          <option value="ambassador">Embajador</option>
                          <option value="demo_user">Demo User</option>
                          <option value="demo_studio">Demo Studio</option>
                          <option value="auditor">Auditor</option>
                          <option value="admin_2">Admin 2</option>
                          <option value="admin_1">Admin 1</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleSaveUserRole(u)}
                          disabled={isSaving || (!hasChanged && !isSaved)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                            isSaved
                              ? 'bg-navy text-cream'
                              : hasChanged
                              ? 'bg-coral text-white'
                              : 'bg-navy/10 text-navy/35 cursor-not-allowed'
                          }`}
                        >
                          {isSaving ? (
                            '...'
                          ) : isSaved ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            'Guardar'
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PESTAÑA 4: BITÁCORA INMUTABLE, DOBLE FIRMA Y VOUCHERS */}
      {tab === 'approvals' && (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-navy text-xs font-bold uppercase tracking-wider">
              <History className="w-3.5 h-3.5 text-coral" /> Bitácora de Movimientos
            </div>
            {auditLogs.length === 0 ? (
              <div className="bg-white rounded-2xl p-5 text-center border border-navy/5">
                <p className="text-xs text-navy/55">
                  Aún no hay movimientos registrados en la bitácora.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-white rounded-2xl p-3 border border-navy/5 shadow-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-navy/10 text-navy">
                        {ACTION_LABELS[log.action] || log.action}
                      </span>
                      <span className="text-[10px] text-navy/45">
                        {new Date(log.created_at).toLocaleString('es-MX', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="text-[11px] text-navy/80">
                      Ejecutado por:{' '}
                      <strong className="uppercase">{log.actor_role}</strong>
                    </p>

                    {log.action === 'CHANGE_ROLE' && (
                      <p className="text-[11px] text-navy/65">
                        {log.new_data?.email}:{' '}
                        <span className="line-through">{log.old_data?.role}</span> →{' '}
                        <strong>{log.new_data?.role}</strong>
                      </p>
                    )}

                    {log.action === 'ASSIGN_STUDIO_OWNER' && (
                      <p className="text-[11px] text-navy/65">
                        Estudio: <strong>{log.new_data?.studio}</strong> (
                        {log.new_data?.owner_id ? 'Asignado' : 'Desvinculado'})
                      </p>
                    )}

                    {log.action === 'CHANGE_STUDIO_PLAN' && (
                      <p className="text-[11px] text-navy/65">
                        Estudio: <strong>{log.new_data?.studio}</strong> ·{' '}
                        <span className="line-through">
                          {log.old_data?.plan_tier || 'free'}
                        </span>{' '}
                        → <strong>{log.new_data?.plan_tier}</strong>
                      </p>
                    )}

                    {log.action === 'DELETE_REVIEW' && (
                      <p className="text-[11px] text-navy/65 truncate">
                        Reseña de: {log.old_data?.author_name || 'Miembro'} — &ldquo;
                        {log.old_data?.comment}&rdquo;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-navy/60">
              Solicitudes Doble Firma (50% + 50%)
            </h2>
            {approvals.length === 0 ? (
              <div className="bg-white rounded-2xl p-5 text-center border border-navy/5">
                <p className="text-xs text-navy/55">
                  No hay solicitudes pendientes de doble firma.
                </p>
              </div>
            ) : (
              approvals.map((app) => {
                const isPending = app.status === 'pending';
                const canISign = canWrite && isPending && app.requested_by !== myUserId;

                return (
                  <div
                    key={app.id}
                    className="bg-white rounded-2xl p-3.5 border border-navy/5 shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-cream text-navy">
                        {app.action_type}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          app.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : app.status === 'rejected'
                            ? 'bg-coral/15 text-coral'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {app.status === 'pending'
                          ? '50% Pendiente'
                          : app.status === 'approved'
                          ? '100% Aprobado'
                          : 'Rechazado'}
                      </span>
                    </div>

                    <p className="text-xs text-navy/80">
                      Detalle:{' '}
                      <strong>
                        {app.action_type === 'change_studio_plan'
                          ? `${app.payload?.studio || 'Estudio'} (${
                              app.payload?.old_plan_tier || 'free'
                            } → ${app.payload?.plan_tier})`
                          : app.payload?.owner_email ||
                            JSON.stringify(app.payload)}
                      </strong>
                    </p>

                    {canISign && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => handleResolveApproval(app, 'approved')}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-navy text-cream text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Firmar (50%)
                        </button>
                        <button
                          onClick={() => handleResolveApproval(app, 'rejected')}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-coral/15 text-coral text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Rechazar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-navy/60">
              Últimos Códigos de Embajador
            </h2>
            {vouchers.map((v) => (
              <div
                key={v.id}
                className="bg-white rounded-2xl p-3 border border-navy/5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-navy">{v.code}</p>
                  <p className="text-[11px] text-navy/60 truncate">
                    {v.profiles?.email} · {v.benefit_description}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    v.is_redeemed
                      ? 'bg-navy/10 text-navy/60'
                      : 'bg-coral/15 text-coral'
                  }`}
                >
                  {v.is_redeemed ? 'Canjeado' : 'Activo'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PESTAÑA: REPORTES DE RESEÑAS (MODERACIÓN UGC) */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flag className="w-4 h-4 text-coral" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-navy/70">
                Reportes de reseñas
              </h2>
              {pendingReportsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-coral/15 text-coral text-[10px] font-bold">
                  {pendingReportsCount} pendiente{pendingReportsCount === 1 ? '' : 's'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 bg-white rounded-xl p-1 border border-navy/10">
              {[
                { id: 'pending', label: 'Pendientes', count: pendingReportsCount },
                { id: 'resolved', label: 'Resueltos', count: resolvedReportsCount },
                { id: 'dismissed', label: 'Descartados', count: dismissedReportsCount },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportStatusFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                    reportStatusFilter === opt.id
                      ? 'bg-navy text-cream'
                      : 'text-navy/60 hover:bg-cream'
                  }`}
                >
                  {opt.label} ({opt.count})
                </button>
              ))}
            </div>
          </div>

          {filteredReviewReports.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-navy/5 space-y-1">
              <p className="text-xs font-semibold text-navy/70">
                No hay reportes en esta categoría.
              </p>
              <p className="text-[11px] text-navy/50">
                Los reportes de reseñas enviados por la comunidad aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviewReports.map((report) => {
                const statusKey = report.status || 'pending';
                const statusMeta =
                  REPORT_STATUS_META[statusKey] || REPORT_STATUS_META.pending;
                const linkedReview =
                  report.reviews || (report.review_id ? reviewsById[report.review_id] : null);
                const reportNotes = report.details || report.comment || '';
                const isPending = statusKey === 'pending';

                return (
                  <div
                    key={report.id}
                    className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-navy">
                            Motivo: {report.reason || 'Sin especificar'}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-navy/55">
                          {linkedReview?.studios?.name
                            ? `${linkedReview.studios.name} · `
                            : ''}
                          {report.created_at ? formatRequestDate(report.created_at) : ''}
                        </p>
                      </div>
                    </div>

                    {linkedReview ? (
                      <div className="rounded-xl bg-cream/70 border border-navy/10 p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-navy">
                            {linkedReview.author_name || 'Miembro'}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-bold text-navy">
                            <Star className="w-3 h-3 fill-coral text-coral" />
                            {linkedReview.studio_rating ?? linkedReview.rating ?? '—'}
                          </span>
                        </div>
                        <p className="text-xs text-navy/80 leading-relaxed">
                          “{linkedReview.comment}”
                        </p>
                      </div>
                    ) : (
                      <p className="text-[11px] italic text-navy/45 bg-cream/50 px-3 py-2 rounded-xl">
                        La reseña asociada ya fue eliminada.
                      </p>
                    )}

                    {reportNotes && (
                      <p className="text-xs text-navy/70">
                        <strong className="text-navy/80">Comentario del reporte:</strong>{' '}
                        {reportNotes}
                      </p>
                    )}

                    {isPending && canWrite && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-navy/5">
                        <button
                          type="button"
                          onClick={() => handleDismissReviewReport(report)}
                          disabled={processingReportId === report.id}
                          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-navy/5 text-navy text-xs font-semibold hover:bg-navy/10 transition disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Descartar reporte
                        </button>
                        {isAdmin1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReportedReview(report)}
                            disabled={processingReportId === report.id}
                            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {processingReportId === report.id
                              ? 'Procesando...'
                              : 'Eliminar reseña'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA: SOLICITUDES DE ESTUDIOS */}
      {tab === 'requests' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-coral" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-navy/70">
                Solicitudes de estudios
              </h2>
              {pendingRequestsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-coral/15 text-coral text-[10px] font-bold">
                  {pendingRequestsCount} pendiente{pendingRequestsCount === 1 ? '' : 's'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 bg-white rounded-xl p-1 border border-navy/10">
              {[
                { id: 'pending', label: 'Pendientes', count: pendingRequestsCount },
                { id: 'approved', label: 'Aprobados', count: approvedRequestsCount },
                { id: 'rejected', label: 'Descartados', count: rejectedRequestsCount },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRequestStatusFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                    requestStatusFilter === opt.id
                      ? 'bg-navy text-cream'
                      : 'text-navy/60 hover:bg-cream'
                  }`}
                >
                  {opt.label} ({opt.count})
                </button>
              ))}
            </div>
          </div>

          {filteredStudioRequests.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-navy/5 space-y-1">
              <p className="text-xs font-semibold text-navy/70">
                No hay solicitudes en esta categoría.
              </p>
              <p className="text-[11px] text-navy/50">
                Cuando alguien sugiera un estudio desde Explorar aparecerá aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudioRequests.map((req) => {
                const statusKey = req.status || 'pending';
                const statusMeta =
                  REQUEST_STATUS_META[statusKey] || REQUEST_STATUS_META.pending;
                const parsedLink = resolveStudioRequestLink(req.instagram_or_link);
                const isPending = statusKey === 'pending';

                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-navy leading-snug">
                            {req.studio_name}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-navy/60">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-coral shrink-0" />
                            {req.zone || 'Sin zona'}
                          </span>
                          {req.created_at && (
                            <span>{formatRequestDate(req.created_at)}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {(parsedLink || req.contact_email) && (
                      <div className="pt-0.5 flex flex-col gap-1.5">
                        {parsedLink && (
                          <div>
                            {parsedLink.href ? (
                              <a
                                href={parsedLink.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-coral hover:underline break-all"
                              >
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                <span>{parsedLink.label}</span>
                              </a>
                            ) : (
                              <span className="text-xs text-navy/65 break-all">
                                {parsedLink.label}
                              </span>
                            )}
                          </div>
                        )}
                        {req.contact_email && (
                          <div>
                            <a
                              href={`mailto:${String(req.contact_email).trim()}`}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-navy/75 hover:text-navy hover:underline break-all"
                            >
                              <Mail className="w-3.5 h-3.5 text-navy/50 shrink-0" />
                              <span>{String(req.contact_email).trim()}</span>
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {isPending && canWrite && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-navy/5">
                        <button
                          type="button"
                          onClick={() => openApproveStudioModal(req)}
                          disabled={processingRequestId === req.id}
                          className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Dar de alta estudio
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectStudioRequest(req)}
                          disabled={processingRequestId === req.id}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-coral/15 text-coral text-xs font-semibold hover:bg-coral/20 transition disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {processingRequestId === req.id ? 'Descartando...' : 'Descartar'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL: DAR DE ALTA ESTUDIO DESDE SOLICITUD */}
      {approvingRequest && (
        <div
          className="fixed inset-0 z-50 bg-navy/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={closeApproveStudioModal}
        >
          <div
            className="bg-cream w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-xl border border-navy/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral">
                  Alta desde solicitud
                </p>
                <h2
                  className="text-2xl font-semibold text-navy leading-tight mt-0.5"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  Dar de alta estudio
                </h2>
              </div>
              <button
                type="button"
                onClick={closeApproveStudioModal}
                aria-label="Cerrar"
                className="p-1.5 rounded-full bg-navy/5 text-navy hover:bg-navy/10 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApproveAndCreateStudio} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                  Nombre del estudio *
                </label>
                <input
                  type="text"
                  required
                  value={newStudioName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewStudioName(val);
                    if (!slugManuallyEdited) {
                      setNewStudioSlug(slugifyStudioName(val));
                    }
                  }}
                  placeholder="Ej. Síclo Polanco"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                    Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStudioSlug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      setNewStudioSlug(e.target.value);
                    }}
                    placeholder="ej-siclo-polanco"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy font-mono focus:outline-none focus:border-navy"
                  />
                  <p className="text-[10px] text-navy/45 mt-1">
                    URL final: /studio/{slugifyStudioName(newStudioSlug) || '...'}
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                    Zona / Colonia *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStudioZone}
                    onChange={(e) => setNewStudioZone(e.target.value)}
                    placeholder="Ej. Roma Norte, Polanco..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                  Dirección (opcional)
                </label>
                <input
                  type="text"
                  value={newStudioAddress}
                  onChange={(e) => setNewStudioAddress(e.target.value)}
                  placeholder="Calle, número y colonia"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                    Latitud (opcional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={newStudioLat}
                    onChange={(e) => setNewStudioLat(e.target.value)}
                    placeholder="19.4326"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                    Longitud (opcional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={newStudioLng}
                    onChange={(e) => setNewStudioLng(e.target.value)}
                    placeholder="-99.1332"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                  Instagram o sitio web (opcional)
                </label>
                <input
                  type="text"
                  value={newStudioLink}
                  onChange={(e) => setNewStudioLink(e.target.value)}
                  placeholder="@estudio o https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>

              {createStudioError && (
                <p className="text-xs text-coral bg-coral/10 px-3 py-2 rounded-xl">
                  {createStudioError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeApproveStudioModal}
                  disabled={creatingStudioFromRequest}
                  className="px-4 py-2.5 rounded-xl bg-navy/5 text-navy text-xs font-semibold hover:bg-navy/10 transition disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingStudioFromRequest}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {creatingStudioFromRequest ? 'Guardando...' : 'Crear estudio y aprobar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
