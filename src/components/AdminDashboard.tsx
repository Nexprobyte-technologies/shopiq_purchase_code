import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  UserRound,
  Users,
  XCircle,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  buildWhatsAppLink,
  formatINR,
  PAYMENT_SUCCESS_URL,
  type AdminAuthStatus,
  type AdminDashboardData,
  type CustomerRecord,
  type EnquiryRecord,
  type EnquiryStatus,
  type FaqItem,
  type HardwareProduct,
  type HeroContent,
  type LogoContent,
  type NavbarContent,
  type PaymentOrderRecord,
  type PricingPlan,
} from '../types/shopiq.ts';
import { ShopiQLogo } from './ShopiQLogo.tsx';

interface AdminDashboardProps {
  onBack: () => void;
  onCatalogUpdated: () => Promise<void>;
  logo?: LogoContent;
}

type AdminTab =
  | 'orders'
  | 'hero'
  | 'branding'
  | 'enquiries'
  | 'customers'
  | 'plans'
  | 'hardware'
  | 'faqs';

type ListKey = 'orders' | 'enquiries' | 'customers' | 'plans' | 'hardware' | 'faqs';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  itemLabel,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  itemLabel: string;
}) {
  if (total === 0) {
    return null;
  }
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  const pages: number[] = [];
  for (let p = 1; p <= totalPages; p += 1) {
    pages.push(p);
  }
  return (
    <div className="flex flex-col gap-3 border-t border-[#070A2E]/8 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-[#070A2E]/60">
        Showing{' '}
        <span className="font-semibold text-[#070A2E]">
          {start}–{end}
        </span>{' '}
        of <span className="font-semibold text-[#070A2E]">{total}</span> {itemLabel}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          aria-label="Items per page"
          className="mr-1 rounded-lg border border-[#070A2E]/15 bg-white px-2 py-1.5 text-xs font-medium text-[#070A2E] focus:border-[#0090FF] focus:outline-none"
        >
          {PAGE_SIZE_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n} / page
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#070A2E]/15 text-[#070A2E] hover:bg-[#F6F4FF] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold ${
              p === page
                ? 'shopiq-gradient-bg text-white shadow-sm shadow-[#0090FF]/25'
                : 'border border-[#070A2E]/15 text-[#070A2E] hover:bg-[#F6F4FF]'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#070A2E]/15 text-[#070A2E] hover:bg-[#F6F4FF] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

const STATUS_OPTIONS: EnquiryStatus[] = [
  'New',
  'Contacted',
  'Demo Scheduled',
  'Converted',
  'Closed',
];

function getStatusClass(status: EnquiryStatus): string {
  switch (status) {
    case 'New':
      return 'bg-[#0090FF]/12 text-[#0090FF]';
    case 'Contacted':
      return 'bg-amber-100 text-amber-800';
    case 'Demo Scheduled':
      return 'bg-[#7B2CFF]/12 text-[#7B2CFF]';
    case 'Converted':
      return 'bg-emerald-100 text-emerald-800';
    case 'Closed':
      return 'bg-slate-200 text-slate-700';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

export function AdminDashboard({ onBack, onCatalogUpdated, logo }: AdminDashboardProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  // Session token lives strictly in React state memory
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(true);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('orders');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [enquiryQuery, setEnquiryQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EnquiryStatus>('ALL');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  // Payment request confirmation & login creation state
  const [orderCreds, setOrderCreds] = useState<
    Record<string, { username: string; password: string; purchaseUrl: string }>
  >({});
  const [orderBusyId, setOrderBusyId] = useState<string | null>(null);
  const [resetDrafts, setResetDrafts] = useState<Record<string, string>>({});
  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>({});

  // Enquiry edit state
  const [editingEnquiryId, setEditingEnquiryId] = useState<string | null>(null);
  const [approvingEnquiryId, setApprovingEnquiryId] = useState<string | null>(null);
  const [approvalDraft, setApprovalDraft] = useState<{
    username: string;
    password: string;
    purchaseUrl: string;
  } | null>(null);
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [enquiryDraft, setEnquiryDraft] = useState<{
    name: string;
    phone: string;
    email: string;
    businessName: string;
    businessType: string;
    city: string;
    selectedPlan: string;
    selectedHardware: string;
    gstMode: 'GST' | 'Non-GST' | 'Both';
    purchaseUrl: string;
    message: string;
    status: EnquiryStatus;
    notes: string;
  } | null>(null);

  // Customer edit state
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [customerDraft, setCustomerDraft] = useState<{
    name: string;
    phone: string;
    email: string;
    businessName: string;
    businessType: string;
    city: string;
  } | null>(null);
  const [customerBusyId, setCustomerBusyId] = useState<string | null>(null);

  // Pagination state for every admin list
  const [listPages, setListPages] = useState<
    Record<ListKey, { page: number; pageSize: number }>
  >({
    orders: { page: 1, pageSize: 5 },
    enquiries: { page: 1, pageSize: 5 },
    customers: { page: 1, pageSize: 10 },
    plans: { page: 1, pageSize: 10 },
    hardware: { page: 1, pageSize: 10 },
    faqs: { page: 1, pageSize: 10 },
  });

  const setListPage = (key: ListKey, page: number) =>
    setListPages((prev) => ({ ...prev, [key]: { ...prev[key], page } }));

  const setListPageSize = (key: ListKey, pageSize: number) =>
    setListPages((prev) => ({ ...prev, [key]: { page: 1, pageSize } }));

  const paginate = <T,>(items: T[], key: ListKey) => {
    const { page: requestedPage, pageSize } = listPages[key];
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const page = Math.min(Math.max(1, requestedPage), totalPages);
    return {
      items: items.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      totalPages,
      total: items.length,
    };
  };

  // Hero section content edit state
  const [heroDraft, setHeroDraft] = useState<{
    eyebrow: string;
    titleLead: string;
    titleHighlight: string;
    titleTail: string;
    subtitle: string;
    primaryCtaLabel: string;
    primaryCtaUrl: string;
    bulletsText: string;
    imageUrl: string;
  } | null>(null);
  const [heroSaving, setHeroSaving] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);

  // Navbar & logo branding edit state
  const [brandDraft, setBrandDraft] = useState<{
    logo: LogoContent;
    navbar: NavbarContent;
  } | null>(null);
  const [brandSaving, setBrandSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);

  // Plan edit state
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planDraft, setPlanDraft] = useState<{
    name: string;
    tagline: string;
    originalPrice: string;
    offerPrice: string;
    popular: boolean;
    featuresText: string;
    warrantyLabel: string;
    supportLabel: string;
    ctaLabel: string;
  } | null>(null);

  // Hardware edit/create state
  const [editingHardwareId, setEditingHardwareId] = useState<string | null>(null);
  const [creatingHardware, setCreatingHardware] = useState(false);
  const [hardwareDraft, setHardwareDraft] = useState({
    name: '',
    category: '',
    shortDescription: '',
    warranty: '1-Year Replacement Warranty',
    compatibility: 'All ShopiQ Bundles',
    imageUrl: '/src/assets/images/hardware_pos_papers_1797830346835.jpg',
    specsText: '',
  });

  // FAQ edit/create state
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [creatingFaq, setCreatingFaq] = useState(false);
  const [faqDraft, setFaqDraft] = useState({ category: 'General', question: '', answer: '' });

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      if (!token) throw new Error('Not signed in');
      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${token}`);
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        setToken(null);
        setDashboard(null);
        throw new Error('Session expired. Please sign in again.');
      }
      return res;
    },
    [token]
  );

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const res = await adminFetch('/api/admin/dashboard');
      const data = (await res.json()) as AdminDashboardData & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to load dashboard.');
      setDashboard(data);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load dashboard.',
      });
    } finally {
      setLoadingData(false);
    }
  }, [adminFetch, token]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth-status')
      .then((res) => res.json())
      .then((data: AdminAuthStatus) => {
        if (active) setAuthStatus(data);
      })
      .catch(() => {
        if (active) setAuthError('Unable to reach server authentication status.');
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (token) {
      void loadDashboard();
    }
  }, [token, loadDashboard]);

  useEffect(() => {
    if (dashboard && !heroDraft) {
      setHeroDraft({
        eyebrow: dashboard.hero.eyebrow,
        titleLead: dashboard.hero.titleLead,
        titleHighlight: dashboard.hero.titleHighlight,
        titleTail: dashboard.hero.titleTail,
        subtitle: dashboard.hero.subtitle,
        primaryCtaLabel: dashboard.hero.primaryCtaLabel,
        primaryCtaUrl: dashboard.hero.primaryCtaUrl,
        bulletsText: dashboard.hero.bullets.join('\n'),
        imageUrl: dashboard.hero.imageUrl,
      });
    }
  }, [dashboard, heroDraft]);

  useEffect(() => {
    if (dashboard && !brandDraft) {
      setBrandDraft({
        logo: { ...dashboard.logo },
        navbar: {
          ...dashboard.navbar,
          navLinks: dashboard.navbar.navLinks.map((link) => ({ ...link })),
        },
      });
    }
  }, [dashboard, brandDraft]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const endpoint =
        authStatus?.mode === 'unclaimed' ? '/api/admin/claim' : '/api/admin/login';
      const body =
        authStatus?.mode === 'unclaimed'
          ? { password, confirmPassword }
          : { username, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        token?: string;
        mode?: 'env' | 'claimed';
        error?: string;
      };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Sign-in failed.');
      }
      setToken(data.token);
      if (data.mode) {
        setAuthStatus({ mode: data.mode, configured: true });
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    setToken(null);
    setDashboard(null);
  };

  const filteredEnquiries = useMemo(() => {
    const list = dashboard?.enquiries ?? [];
    const q = enquiryQuery.trim().toLowerCase();
    return list.filter((e) => {
      const statusMatch = statusFilter === 'ALL' || e.status === statusFilter;
      if (!statusMatch) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.businessName.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.selectedPlan.toLowerCase().includes(q)
      );
    });
  }, [dashboard, enquiryQuery, statusFilter]);

  const pagedOrders = paginate(dashboard?.orders ?? [], 'orders');
  const pagedEnquiries = paginate(filteredEnquiries, 'enquiries');
  const pagedCustomers = paginate(dashboard?.customers ?? [], 'customers');
  const pagedPlans = paginate(dashboard?.plans ?? [], 'plans');
  const pagedHardware = paginate(dashboard?.hardware ?? [], 'hardware');
  const pagedFaqs = paginate(dashboard?.faqs ?? [], 'faqs');

  const handleUpdateEnquiry = async (
    id: string,
    payload: { status?: EnquiryStatus; notes?: string }
  ) => {
    try {
      const res = await adminFetch(`/api/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      await loadDashboard();
      showNotice('ok', 'Enquiry updated.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteOrder = async (order: PaymentOrderRecord) => {
    const confirmed = window.confirm(
      `Delete payment request ${order.id} for ${order.customerName}? This also removes the customer login created for this order.`
    );
    if (!confirmed) return;
    const key = `del-${order.id}`;
    setOrderBusyId(key);
    try {
      const res = await adminFetch(`/api/admin/orders/${order.id}`, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not delete payment request.');
      await loadDashboard();
      showNotice('ok', 'Payment request deleted.');
    } catch (err) {
      showNotice(
        'err',
        err instanceof Error ? err.message : 'Could not delete payment request.'
      );
    } finally {
      setOrderBusyId(null);
    }
  };

  const startApproveEnquiry = (enq: EnquiryRecord) => {
    setApprovingEnquiryId(enq.id);
    setEditingEnquiryId(null);
    setEnquiryDraft(null);
    const digits = enq.phone.replace(/\D/g, '');
    const base = `shop${digits.slice(-6) || 'user'}`;
    const taken = new Set((dashboard?.accounts ?? []).map((a) => a.username));
    let suggestion = base;
    let suffix = 2;
    while (taken.has(suggestion)) {
      suggestion = `${base}${suffix}`;
      suffix += 1;
    }
    setApprovalDraft({
      username: suggestion,
      password: '',
      purchaseUrl: enq.purchaseUrl || PAYMENT_SUCCESS_URL,
    });
  };

  const handleApproveEnquiry = async (id: string) => {
    if (!approvalDraft) return;
    setApprovalBusy(true);
    try {
      const res = await adminFetch(`/api/admin/enquiries/${id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify(approvalDraft),
      });
      const data = (await res.json()) as {
        account?: { username: string };
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not approve request and create login.');
      }
      const username = data.account?.username ?? approvalDraft.username;
      setApprovingEnquiryId(null);
      setApprovalDraft(null);
      await loadDashboard();
      showNotice(
        'ok',
        `Request approved. Customer login "${username}" created and moved to Payment Requests.`
      );
    } catch (err) {
      showNotice(
        'err',
        err instanceof Error ? err.message : 'Could not approve request and create login.'
      );
    } finally {
      setApprovalBusy(false);
    }
  };

  const startEditEnquiry = (enq: EnquiryRecord) => {
    setEditingEnquiryId(enq.id);
    setEnquiryDraft({
      name: enq.name,
      phone: enq.phone,
      email: enq.email,
      businessName: enq.businessName,
      businessType: enq.businessType,
      city: enq.city,
      selectedPlan: enq.selectedPlan,
      selectedHardware: enq.selectedHardware,
      gstMode: enq.gstMode,
      purchaseUrl: enq.purchaseUrl || '',
      message: enq.message,
      status: enq.status,
      notes: notesDraft[enq.id] ?? enq.notes,
    });
  };

  const handleSaveEnquiry = async (id: string) => {
    if (!enquiryDraft) return;
    try {
      const res = await adminFetch(`/api/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(enquiryDraft),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update enquiry.');
      setEditingEnquiryId(null);
      setEnquiryDraft(null);
      setNotesDraft((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await loadDashboard();
      showNotice('ok', 'Enquiry updated.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not update enquiry.');
    }
  };

  const startEditCustomer = (cust: CustomerRecord) => {
    setEditingCustomerId(cust.id);
    setCustomerDraft({
      name: cust.name,
      phone: cust.phone,
      email: cust.email,
      businessName: cust.businessName,
      businessType: cust.businessType,
      city: cust.city,
    });
  };

  const handleSaveCustomer = async (id: string) => {
    if (!customerDraft) return;
    setCustomerBusyId(id);
    try {
      const res = await adminFetch(`/api/admin/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(customerDraft),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update customer.');
      setEditingCustomerId(null);
      setCustomerDraft(null);
      await loadDashboard();
      showNotice('ok', 'Customer updated.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not update customer.');
    } finally {
      setCustomerBusyId(null);
    }
  };

  const handleDeleteCustomer = async (cust: CustomerRecord) => {
    const confirmed = window.confirm(
      `Delete customer ${cust.name}? This removes the customer record only; payment requests and portal logins are not affected.`
    );
    if (!confirmed) return;
    setCustomerBusyId(cust.id);
    try {
      const res = await adminFetch(`/api/admin/customers/${cust.id}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not delete customer.');
      if (editingCustomerId === cust.id) {
        setEditingCustomerId(null);
        setCustomerDraft(null);
      }
      await loadDashboard();
      showNotice('ok', 'Customer deleted.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not delete customer.');
    } finally {
      setCustomerBusyId(null);
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/enquiries/${id}`, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      await loadDashboard();
      showNotice('ok', 'Enquiry deleted.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const getOrderCred = (order: PaymentOrderRecord) => {
    const existing = orderCreds[order.id];
    if (existing) return existing;
    const digits = order.phone.replace(/\D/g, '');
    const base = `shop${digits.slice(-6) || 'user'}`;
    const taken = new Set((dashboard?.accounts ?? []).map((a) => a.username));
    let suggestion = base;
    let suffix = 2;
    while (taken.has(suggestion)) {
      suggestion = `${base}${suffix}`;
      suffix += 1;
    }
    return {
      username: order.loginUsername || suggestion,
      password: '',
      purchaseUrl: order.purchaseUrl || PAYMENT_SUCCESS_URL,
    };
  };

  const updateOrderCred = (
    order: PaymentOrderRecord,
    patch: Partial<{ username: string; password: string; purchaseUrl: string }>
  ) => {
    setOrderCreds((prev) => ({
      ...prev,
      [order.id]: { ...getOrderCred(order), ...patch },
    }));
  };

  const handleConfirmOrder = async (order: PaymentOrderRecord) => {
    const cred = getOrderCred(order);
    setOrderBusyId(order.id);
    try {
      const res = await adminFetch(`/api/admin/orders/${order.id}/confirm`, {
        method: 'PATCH',
        body: JSON.stringify({
          username: cred.username,
          password: cred.password,
          purchaseUrl: cred.purchaseUrl,
        }),
      });
      const data = (await res.json()) as {
        account?: { username: string };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not confirm payment.');
      setOrderCreds((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      await loadDashboard();
      showNotice(
        'ok',
        `Payment confirmed. Customer login "${data.account?.username ?? cred.username}" created.`
      );
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not confirm payment.');
    } finally {
      setOrderBusyId(null);
    }
  };

  const handleRejectOrder = async (order: PaymentOrderRecord) => {
    setOrderBusyId(order.id);
    try {
      const res = await adminFetch(`/api/admin/orders/${order.id}/reject`, {
        method: 'PATCH',
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not reject payment.');
      await loadDashboard();
      showNotice('ok', 'Payment request rejected.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not reject payment.');
    } finally {
      setOrderBusyId(null);
    }
  };

  const handleResetPassword = async (accountId: string, key: string) => {
    const password = resetDrafts[key] ?? '';
    if (password.length < 6) {
      showNotice('err', 'Password must be at least 6 characters.');
      return;
    }
    setOrderBusyId(key);
    try {
      const res = await adminFetch(`/api/admin/accounts/${accountId}`, {
        method: 'PATCH',
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not reset password.');
      setResetDrafts((prev) => ({ ...prev, [key]: '' }));
      showNotice('ok', 'Customer password updated.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setOrderBusyId(null);
    }
  };

  const handleSaveLink = async (orderId: string, key: string, fallbackUrl: string) => {
    const purchaseUrl = linkDrafts[key] ?? fallbackUrl;
    setOrderBusyId(key);
    try {
      const res = await adminFetch(`/api/admin/orders/${orderId}/link`, {
        method: 'PATCH',
        body: JSON.stringify({ purchaseUrl }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save purchase link.');
      setLinkDrafts((prev) => ({ ...prev, [key]: '' }));
      await loadDashboard();
      showNotice('ok', 'Purchase website link updated for customer.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save purchase link.');
    } finally {
      setOrderBusyId(null);
    }
  };

  const handleSaveHero = async () => {
    if (!heroDraft) return;
    setHeroSaving(true);
    try {
      const res = await adminFetch('/api/admin/hero', {
        method: 'PUT',
        body: JSON.stringify({
          eyebrow: heroDraft.eyebrow,
          titleLead: heroDraft.titleLead,
          titleHighlight: heroDraft.titleHighlight,
          titleTail: heroDraft.titleTail,
          subtitle: heroDraft.subtitle,
          primaryCtaLabel: heroDraft.primaryCtaLabel,
          primaryCtaUrl: heroDraft.primaryCtaUrl,
          bullets: heroDraft.bulletsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          imageUrl: heroDraft.imageUrl,
        }),
      });
      const data = (await res.json()) as { hero?: HeroContent; error?: string };
      if (!res.ok || !data.hero) {
        throw new Error(data.error || 'Could not save hero section.');
      }
      const saved = data.hero;
      setHeroDraft({
        eyebrow: saved.eyebrow,
        titleLead: saved.titleLead,
        titleHighlight: saved.titleHighlight,
        titleTail: saved.titleTail,
        subtitle: saved.subtitle,
        primaryCtaLabel: saved.primaryCtaLabel,
        primaryCtaUrl: saved.primaryCtaUrl,
        bulletsText: saved.bullets.join('\n'),
        imageUrl: saved.imageUrl,
      });
      await Promise.all([loadDashboard(), onCatalogUpdated()]);
      showNotice('ok', 'Hero section updated and synced to the website.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save hero section.');
    } finally {
      setHeroSaving(false);
    }
  };

  const handleHeroImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotice('err', 'Please choose a PNG, JPG, WEBP, or GIF image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showNotice('err', 'Image must be 5 MB or smaller.');
      return;
    }
    setHeroUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the selected image.'));
        reader.readAsDataURL(file);
      });
      const res = await adminFetch('/api/admin/hero/image', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'Could not upload the hero image.');
      }
      const uploadedUrl = data.imageUrl;
      setHeroDraft((prev) => (prev ? { ...prev, imageUrl: uploadedUrl } : prev));
      showNotice('ok', 'Image uploaded. Click Save Changes to publish it on the website.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not upload the hero image.');
    } finally {
      setHeroUploading(false);
    }
  };

  const handleSaveBranding = async () => {
    if (!brandDraft) return;
    setBrandSaving(true);
    try {
      const res = await adminFetch('/api/admin/branding', {
        method: 'PUT',
        body: JSON.stringify({
          logo: brandDraft.logo,
          navbar: {
            ...brandDraft.navbar,
            navLinks: brandDraft.navbar.navLinks
              .map((link) => ({ label: link.label.trim(), href: link.href.trim() }))
              .filter((link) => link.label.length > 0 && link.href.length > 0),
          },
        }),
      });
      const data = (await res.json()) as {
        logo?: LogoContent;
        navbar?: NavbarContent;
        error?: string;
      };
      if (!res.ok || !data.logo || !data.navbar) {
        throw new Error(data.error || 'Could not save navbar and logo.');
      }
      const savedLogo = data.logo;
      const savedNavbar = data.navbar;
      setBrandDraft({
        logo: { ...savedLogo },
        navbar: {
          ...savedNavbar,
          navLinks: savedNavbar.navLinks.map((link) => ({ ...link })),
        },
      });
      await Promise.all([loadDashboard(), onCatalogUpdated()]);
      showNotice('ok', 'Navbar and logo content updated and synced to the website.');
    } catch (err) {
      showNotice(
        'err',
        err instanceof Error ? err.message : 'Could not save navbar and logo.'
      );
    } finally {
      setBrandSaving(false);
    }
  };

  const handleLogoImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotice('err', 'Please choose a PNG, JPG, WEBP, or GIF image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showNotice('err', 'Image must be 5 MB or smaller.');
      return;
    }
    setLogoUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the selected image.'));
        reader.readAsDataURL(file);
      });
      const res = await adminFetch('/api/admin/logo/image', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'Could not upload the logo image.');
      }
      const uploadedUrl = data.imageUrl;
      setBrandDraft((prev) =>
        prev ? { ...prev, logo: { ...prev.logo, imageUrl: uploadedUrl } } : prev
      );
      showNotice('ok', 'Logo image uploaded. Click Save Changes to publish it.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not upload the logo image.');
    } finally {
      setLogoUploading(false);
    }
  };

  const startEditPlan = (plan: PricingPlan) => {
    setEditingPlanId(plan.id);
    setPlanDraft({
      name: plan.name,
      tagline: plan.tagline,
      originalPrice: String(plan.originalPrice),
      offerPrice: String(plan.offerPrice),
      popular: plan.popular,
      featuresText: plan.features.join('\n'),
      warrantyLabel: plan.warrantyLabel,
      supportLabel: plan.supportLabel,
      ctaLabel: plan.ctaLabel,
    });
  };

  const handleSavePlan = async (planId: string) => {
    if (!planDraft) return;
    try {
      const res = await adminFetch(`/api/admin/plans/${planId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: planDraft.name,
          tagline: planDraft.tagline,
          originalPrice: Number(planDraft.originalPrice),
          offerPrice: Number(planDraft.offerPrice),
          popular: planDraft.popular,
          features: planDraft.featuresText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          warrantyLabel: planDraft.warrantyLabel,
          supportLabel: planDraft.supportLabel,
          ctaLabel: planDraft.ctaLabel,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update plan.');
      setEditingPlanId(null);
      setPlanDraft(null);
      await Promise.all([loadDashboard(), onCatalogUpdated()]);
      showNotice('ok', 'Pricing plan saved and synced to website.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not update plan.');
    }
  };

  const startEditHardware = (item: HardwareProduct) => {
    setCreatingHardware(false);
    setEditingHardwareId(item.id);
    setHardwareDraft({
      name: item.name,
      category: item.category,
      shortDescription: item.shortDescription,
      warranty: item.warranty,
      compatibility: item.compatibility,
      imageUrl: item.imageUrl,
      specsText: item.specs.join('\n'),
    });
  };

  const handleSaveHardware = async () => {
    const payload = {
      name: hardwareDraft.name,
      category: hardwareDraft.category,
      shortDescription: hardwareDraft.shortDescription,
      warranty: hardwareDraft.warranty,
      compatibility: hardwareDraft.compatibility,
      imageUrl: hardwareDraft.imageUrl,
      specs: hardwareDraft.specsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      const url = editingHardwareId
        ? `/api/admin/hardware/${editingHardwareId}`
        : '/api/admin/hardware';
      const method = editingHardwareId ? 'PUT' : 'POST';
      const res = await adminFetch(url, { method, body: JSON.stringify(payload) });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save hardware item.');
      setEditingHardwareId(null);
      setCreatingHardware(false);
      await Promise.all([loadDashboard(), onCatalogUpdated()]);
      showNotice('ok', 'Hardware catalog updated.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save hardware item.');
    }
  };

  const handleDeleteHardware = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/hardware/${id}`, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      await Promise.all([loadDashboard(), onCatalogUpdated()]);
      showNotice('ok', 'Hardware item removed.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const startEditFaq = (faq: FaqItem) => {
    setCreatingFaq(false);
    setEditingFaqId(faq.id);
    setFaqDraft({ category: faq.category, question: faq.question, answer: faq.answer });
  };

  const handleSaveFaq = async () => {
    try {
      const url = editingFaqId ? `/api/admin/faqs/${editingFaqId}` : '/api/admin/faqs';
      const method = editingFaqId ? 'PUT' : 'POST';
      const res = await adminFetch(url, { method, body: JSON.stringify(faqDraft) });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save FAQ.');
      setEditingFaqId(null);
      setCreatingFaq(false);
      await Promise.all([loadDashboard(), onCatalogUpdated()]);
      showNotice('ok', 'FAQ updated.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save FAQ.');
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/faqs/${id}`, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      await Promise.all([loadDashboard(), onCatalogUpdated()]);
      showNotice('ok', 'FAQ removed.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  if (!token) {
    return (
      <div className="shopiq-hero-mesh relative flex min-h-screen flex-col overflow-hidden text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-[#0090FF]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#7B2CFF]/25 blur-3xl"
        />

        <header className="relative z-10 px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <ShopiQLogo variant="light" size="md" showTagline content={logo} />
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Website</span>
            </button>
          </div>
        </header>

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-6">
          <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-[#070A2E]/50 backdrop-blur-xl lg:grid-cols-[1.05fr_1fr]">
            <div className="hidden flex-col justify-between p-9 lg:flex">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#00C6FF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  ShopiQ Admin Console
                </span>
                <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight">
                  Manage payments.{' '}
                  <span className="shopiq-gradient-text">Approve customers.</span> Grow
                  faster.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-white/70">
                  Confirm customer purchases, create login credentials, and update pricing,
                  hardware, and FAQs — all from one dashboard.
                </p>
                <ul className="mt-7 space-y-3 text-sm text-white/80">
                  {[
                    'Confirm pending payments & create customer logins',
                    'Set each customer’s purchase website link',
                    'Manage pricing plans, hardware showcase & FAQs',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-8 inline-flex items-center gap-2 text-xs text-white/55">
                <ShieldCheck className="h-4 w-4 text-[#00C6FF]" />
                Secure admin access · Nexprobyte Technologies
              </p>
            </div>

            <div className="bg-white p-7 text-[#070A2E] sm:p-9">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl shopiq-gradient-bg text-white shadow-lg shadow-[#0090FF]/25">
                <Lock className="h-6 w-6" />
              </div>

              {authLoading ? (
                <div className="mt-6 flex items-center gap-2 text-sm text-[#070A2E]/70">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Checking admin access...</span>
                </div>
              ) : (
                <>
                  <h1 className="mt-5 font-display text-2xl font-bold text-[#070A2E]">
                    {authStatus?.mode === 'unclaimed'
                      ? 'Create Admin Password'
                      : 'Admin Sign In'}
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#070A2E]/68">
                    {authStatus?.mode === 'unclaimed'
                      ? 'Set your private admin password once to protect enquiries, pricing plans, hardware items, and FAQs.'
                      : 'Sign in with your admin username and password to manage the ShopiQ console.'}
                  </p>

                  <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                    {authError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
                      >
                        {authError}
                      </div>
                    )}

                    {authStatus?.mode !== 'unclaimed' && (
                      <div>
                        <label
                          htmlFor="admin-username"
                          className="block text-xs font-semibold text-[#070A2E]"
                        >
                          Admin Username
                        </label>
                        <div className="relative mt-1.5">
                          <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#070A2E]/35" />
                          <input
                            id="admin-username"
                            type="text"
                            required
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter admin username"
                            className="w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/50 py-2.5 pl-10 pr-3.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="admin-password"
                        className="block text-xs font-semibold text-[#070A2E]"
                      >
                        {authStatus?.mode === 'unclaimed'
                          ? 'New Password (min 8 chars)'
                          : 'Admin Password'}
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#070A2E]/35" />
                        <input
                          id="admin-password"
                          type="password"
                          required
                          minLength={authStatus?.mode === 'unclaimed' ? 8 : 1}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter password"
                          className="w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/50 py-2.5 pl-10 pr-3.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                        />
                      </div>
                    </div>

                    {authStatus?.mode === 'unclaimed' && (
                      <div>
                        <label
                          htmlFor="admin-confirm"
                          className="block text-xs font-semibold text-[#070A2E]"
                        >
                          Confirm Password
                        </label>
                        <div className="relative mt-1.5">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#070A2E]/35" />
                          <input
                            id="admin-confirm"
                            type="password"
                            required
                            minLength={8}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            className="w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/50 py-2.5 pl-10 pr-3.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0090FF]/25 transition-transform hover:scale-[1.01] disabled:opacity-65"
                    >
                      {authSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>
                        {authStatus?.mode === 'unclaimed' ? 'Save & Open Dashboard' : 'Sign In'}
                      </span>
                    </button>
                  </form>

                  <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#070A2E]/50">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Protected admin area · ShopiQ Billing Software
                  </p>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F4FF] text-[#070A2E]">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070A2E]/95 text-white shadow-lg shadow-[#070A2E]/15 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShopiQLogo variant="light" size="sm" content={dashboard?.logo ?? logo} />
            <span className="hidden h-5 w-px bg-white/15 sm:block" />
            <span className="hidden items-center gap-1.5 rounded-full border border-[#00C6FF]/25 bg-[#00C6FF]/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#00C6FF] sm:inline-flex">
              <Sparkles className="h-3 w-3" />
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/85 transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-xl shopiq-gradient-bg px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-[#0090FF]/25 transition-transform hover:scale-[1.02] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>View Site</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Hero Banner */}
        <section className="shopiq-hero-mesh relative overflow-hidden rounded-3xl px-6 py-7 text-white shadow-xl shadow-[#7B2CFF]/15 sm:px-8 sm:py-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-[#00C6FF]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-[#E040FB]/15 blur-3xl"
          />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#00C6FF]">
                <Sparkles className="h-3 w-3" />
                ShopiQ Billing · Admin Console
              </span>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Welcome back, <span className="shopiq-gradient-text">Admin</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">
                Confirm customer payments, create login credentials, and keep the ShopiQ
                storefront up to date.
              </p>
            </div>

            {dashboard && (
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-3 rounded-2xl border border-white/12 bg-white/8 px-4 py-3 backdrop-blur">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#F97316] text-white">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-display text-xl font-extrabold leading-none tabular-nums">
                      {dashboard.stats.pendingOrders}
                    </p>
                    <p className="mt-1 text-[11px] text-white/65">Pending Payments</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/12 bg-white/8 px-4 py-3 backdrop-blur">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-display text-xl font-extrabold leading-none tabular-nums">
                      {dashboard.stats.approvedOrders}
                    </p>
                    <p className="mt-1 text-[11px] text-white/65">Confirmed Orders</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {feedback && (
          <div
            role="status"
            className={`fixed left-1/2 top-20 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
              feedback.type === 'ok'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* KPI Strip */}
        {dashboard && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {[
              {
                label: 'Pending Payments',
                value: dashboard.stats.pendingOrders,
                icon: Clock,
                accent: 'from-[#F59E0B] to-[#F97316]',
              },
              {
                label: 'Confirmed Orders',
                value: dashboard.stats.approvedOrders,
                icon: CheckCircle2,
                accent: 'from-[#10B981] to-[#059669]',
              },
              {
                label: 'Customer Logins',
                value: dashboard.stats.customerAccounts,
                icon: KeyRound,
                accent: 'from-[#00C6FF] to-[#0090FF]',
              },
              {
                label: 'Total Enquiries',
                value: dashboard.stats.totalEnquiries,
                icon: Inbox,
                accent: 'from-[#0090FF] to-[#7B2CFF]',
              },
              {
                label: 'New Requests',
                value: dashboard.stats.newEnquiries,
                icon: Sparkles,
                accent: 'from-[#7B2CFF] to-[#E040FB]',
              },
              {
                label: 'Demos Scheduled',
                value: dashboard.stats.scheduledDemos,
                icon: CalendarCheck,
                accent: 'from-[#6366F1] to-[#7B2CFF]',
              },
              {
                label: 'Converted',
                value: dashboard.stats.converted,
                icon: TrendingUp,
                accent: 'from-[#22C55E] to-[#14B8A6]',
              },
              {
                label: 'Customers',
                value: dashboard.stats.totalCustomers,
                icon: Users,
                accent: 'from-[#E040FB] to-[#7B2CFF]',
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="group rounded-2xl border border-[#070A2E]/8 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#7B2CFF]/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#070A2E]/50">
                      {stat.label}
                    </p>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${stat.accent} text-white shadow-sm`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-3xl font-extrabold text-[#070A2E] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Dashboard Body: Sidebar Navigation + Content */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <nav
              aria-label="Admin sections"
              className="flex gap-2 overflow-x-auto rounded-2xl border border-[#070A2E]/8 bg-white p-2 shadow-sm lg:flex-col lg:overflow-visible"
            >
              {(
                [
                  {
                    id: 'orders',
                    label: 'Payment Requests',
                    icon: CreditCard,
                    badge: dashboard?.stats.pendingOrders,
                  },
                  { id: 'hero', label: 'Hero Section', icon: ImageIcon },
                  { id: 'branding', label: 'Navbar & Logo', icon: Menu },
                  {
                    id: 'enquiries',
                    label: 'Enquiries',
                    icon: Inbox,
                    badge: dashboard?.stats.newEnquiries,
                  },
                  { id: 'customers', label: 'Customers', icon: Users },
                  { id: 'plans', label: 'Pricing Plans', icon: Tag },
                  { id: 'hardware', label: 'Hardware', icon: Package },
                  { id: 'faqs', label: 'FAQs', icon: HelpCircle },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                const badge = 'badge' in item ? item.badge : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'shopiq-gradient-bg text-white shadow-md shadow-[#0090FF]/25'
                        : 'text-[#070A2E]/70 hover:bg-[#F6F4FF] hover:text-[#070A2E]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {typeof badge === 'number' && badge > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#7B2CFF]/10 text-[#7B2CFF]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="shopiq-hero-mesh mt-4 hidden rounded-2xl p-5 text-white shadow-lg shadow-[#7B2CFF]/15 lg:block">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#00C6FF]">
                <Sparkles className="h-3.5 w-3.5" />
                Quick Workflow
              </p>
              <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-white/75">
                {[
                  'Customer pays through the website checkout.',
                  'Confirm payment & create their username + password.',
                  'Customer signs in and opens their purchase website.',
                ].map((step, index) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-[#00C6FF]">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </aside>

          <div className="min-w-0 space-y-5">
            {/* HERO SECTION TAB */}
            {tab === 'hero' && dashboard && (
              <section className="rounded-3xl border border-[#070A2E]/8 bg-white p-6 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#070A2E]">
                      Hero Section
                    </h2>
                    <p className="mt-0.5 max-w-lg text-xs leading-relaxed text-[#070A2E]/60">
                      Edit the homepage hero text, button, highlights, and image. Saved
                      changes appear on the website immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={heroSaving || !heroDraft}
                    onClick={() => void handleSaveHero()}
                    className="inline-flex items-center gap-1.5 rounded-xl shopiq-gradient-bg px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#0090FF]/25 transition-transform hover:scale-[1.02] disabled:opacity-60"
                  >
                    {heroSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>Save Changes</span>
                  </button>
                </div>

                {heroDraft && (
                  <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="hero-eyebrow"
                          className="block text-xs font-semibold text-[#070A2E]"
                        >
                          Top Eyebrow Text
                        </label>
                        <input
                          id="hero-eyebrow"
                          type="text"
                          value={heroDraft.eyebrow}
                          onChange={(e) =>
                            setHeroDraft({ ...heroDraft, eyebrow: e.target.value })
                          }
                          placeholder="e.g., GST & Non-GST POS Software · By Nexprobyte Technologies"
                          className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor="hero-title-lead"
                            className="block text-xs font-semibold text-[#070A2E]"
                          >
                            Headline Start
                          </label>
                          <input
                            id="hero-title-lead"
                            type="text"
                            value={heroDraft.titleLead}
                            onChange={(e) =>
                              setHeroDraft({ ...heroDraft, titleLead: e.target.value })
                            }
                            placeholder="Smart Billing."
                            className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="hero-title-highlight"
                            className="block text-xs font-semibold text-[#070A2E]"
                          >
                            Gradient Highlight
                          </label>
                          <input
                            id="hero-title-highlight"
                            type="text"
                            value={heroDraft.titleHighlight}
                            onChange={(e) =>
                              setHeroDraft({ ...heroDraft, titleHighlight: e.target.value })
                            }
                            placeholder="Smarter Business."
                            className="mt-1.5 w-full rounded-xl border border-[#7B2CFF]/25 bg-[#7B2CFF]/5 px-3.5 py-2.5 text-sm focus:border-[#7B2CFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7B2CFF]/20"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="hero-title-tail"
                            className="block text-xs font-semibold text-[#070A2E]"
                          >
                            Headline End
                          </label>
                          <input
                            id="hero-title-tail"
                            type="text"
                            value={heroDraft.titleTail}
                            onChange={(e) =>
                              setHeroDraft({ ...heroDraft, titleTail: e.target.value })
                            }
                            placeholder="Faster Growth."
                            className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="hero-subtitle"
                          className="block text-xs font-semibold text-[#070A2E]"
                        >
                          Subtitle Paragraph
                        </label>
                        <textarea
                          id="hero-subtitle"
                          rows={3}
                          value={heroDraft.subtitle}
                          onChange={(e) =>
                            setHeroDraft({ ...heroDraft, subtitle: e.target.value })
                          }
                          placeholder="Describe your software and hardware bundle..."
                          className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="hero-cta-label"
                            className="block text-xs font-semibold text-[#070A2E]"
                          >
                            Primary Button Label
                          </label>
                          <input
                            id="hero-cta-label"
                            type="text"
                            value={heroDraft.primaryCtaLabel}
                            onChange={(e) =>
                              setHeroDraft({ ...heroDraft, primaryCtaLabel: e.target.value })
                            }
                            placeholder="Request Free Demo"
                            className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="hero-cta-url"
                            className="block text-xs font-semibold text-[#070A2E]"
                          >
                            Primary Button Link
                          </label>
                          <input
                            id="hero-cta-url"
                            type="url"
                            value={heroDraft.primaryCtaUrl}
                            onChange={(e) =>
                              setHeroDraft({ ...heroDraft, primaryCtaUrl: e.target.value })
                            }
                            placeholder="https://..."
                            className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="hero-bullets"
                          className="block text-xs font-semibold text-[#070A2E]"
                        >
                          Highlight Points (one per line)
                        </label>
                        <textarea
                          id="hero-bullets"
                          rows={3}
                          value={heroDraft.bulletsText}
                          onChange={(e) =>
                            setHeroDraft({ ...heroDraft, bulletsText: e.target.value })
                          }
                          placeholder={'Bundles from ₹3,599\n1-Year Replacement Warranty'}
                          className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                        />
                      </div>
                    </div>

                    <div className="h-fit space-y-3 rounded-2xl border border-[#070A2E]/8 bg-[#F6F4FF]/60 p-4">
                      <p className="text-xs font-semibold text-[#070A2E]">Hero Image</p>
                      <div className="overflow-hidden rounded-xl border border-[#070A2E]/10 bg-[#070A2E] shadow-sm">
                        <img
                          src={heroDraft.imageUrl}
                          alt="Hero section preview"
                          className="aspect-video w-full object-cover"
                        />
                      </div>
                      <label
                        className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25 transition-transform hover:scale-[1.01] ${
                          heroUploading ? 'pointer-events-none opacity-60' : ''
                        }`}
                      >
                        {heroUploading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <span>{heroUploading ? 'Uploading...' : 'Upload New Image'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          disabled={heroUploading}
                          onChange={(e) => void handleHeroImageUpload(e)}
                        />
                      </label>
                      <div>
                        <label
                          htmlFor="hero-image-url"
                          className="block text-xs font-semibold text-[#070A2E]"
                        >
                          Image Path / URL
                        </label>
                        <input
                          id="hero-image-url"
                          type="text"
                          value={heroDraft.imageUrl}
                          onChange={(e) =>
                            setHeroDraft({ ...heroDraft, imageUrl: e.target.value })
                          }
                          placeholder="/uploads/hero.jpg or https://..."
                          className="mt-1.5 w-full rounded-lg border border-[#070A2E]/15 bg-white px-3 py-2 text-xs focus:border-[#0090FF] focus:outline-none"
                        />
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#070A2E]/55">
                        PNG, JPG, WEBP, or GIF up to 5 MB. Recommended 16:9 ratio
                        (2000 × 1125). Click Save Changes after uploading.
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* NAVBAR & LOGO BRANDING TAB */}
            {tab === 'branding' && dashboard && (
              <section className="rounded-3xl border border-[#070A2E]/8 bg-white p-6 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#070A2E]">
                      Navbar &amp; Logo Content
                    </h2>
                    <p className="mt-0.5 max-w-lg text-xs leading-relaxed text-[#070A2E]/60">
                      Edit the website logo text, tagline, offer bar, navigation links, and
                      header buttons. Saved changes appear on the website immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={brandSaving || !brandDraft}
                    onClick={() => void handleSaveBranding()}
                    className="inline-flex items-center gap-1.5 rounded-xl shopiq-gradient-bg px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#0090FF]/25 transition-transform hover:scale-[1.02] disabled:opacity-60"
                  >
                    {brandSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>Save Changes</span>
                  </button>
                </div>

                {brandDraft && (
                  <div className="mt-6 space-y-7">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#070A2E]">
                        Logo Content
                      </h3>
                      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="logo-brand-lead"
                                className="block text-xs font-semibold text-[#070A2E]"
                              >
                                Brand Name (First Part)
                              </label>
                              <input
                                id="logo-brand-lead"
                                type="text"
                                value={brandDraft.logo.brandLead}
                                onChange={(e) =>
                                  setBrandDraft({
                                    ...brandDraft,
                                    logo: { ...brandDraft.logo, brandLead: e.target.value },
                                  })
                                }
                                placeholder="Shop"
                                className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="logo-brand-highlight"
                                className="block text-xs font-semibold text-[#070A2E]"
                              >
                                Brand Name (Gradient Part)
                              </label>
                              <input
                                id="logo-brand-highlight"
                                type="text"
                                value={brandDraft.logo.brandHighlight}
                                onChange={(e) =>
                                  setBrandDraft({
                                    ...brandDraft,
                                    logo: { ...brandDraft.logo, brandHighlight: e.target.value },
                                  })
                                }
                                placeholder="iQ"
                                className="mt-1.5 w-full rounded-xl border border-[#7B2CFF]/25 bg-[#7B2CFF]/5 px-3.5 py-2.5 text-sm focus:border-[#7B2CFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7B2CFF]/20"
                              />
                            </div>
                          </div>
                          <div>
                            <label
                              htmlFor="logo-tagline"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Logo Tagline
                            </label>
                            <input
                              id="logo-tagline"
                              type="text"
                              value={brandDraft.logo.tagline}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  logo: { ...brandDraft.logo, tagline: e.target.value },
                                })
                              }
                              placeholder="Billing Software"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="logo-image-url"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Logo Image Path / URL (optional)
                            </label>
                            <input
                              id="logo-image-url"
                              type="text"
                              value={brandDraft.logo.imageUrl}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  logo: { ...brandDraft.logo, imageUrl: e.target.value },
                                })
                              }
                              placeholder="Leave empty to use the default icon"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                        </div>

                        <div className="h-fit space-y-3 rounded-2xl border border-[#070A2E]/8 bg-[#F6F4FF]/60 p-4">
                          <p className="text-xs font-semibold text-[#070A2E]">Logo Preview</p>
                          <div className="flex min-h-[92px] items-center justify-center overflow-hidden rounded-xl border border-[#070A2E]/10 bg-[#070A2E] px-4 py-5 shadow-sm">
                            <ShopiQLogo
                              variant="light"
                              size="md"
                              showTagline
                              content={brandDraft.logo}
                            />
                          </div>
                          <label
                            className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25 transition-transform hover:scale-[1.01] ${
                              logoUploading ? 'pointer-events-none opacity-60' : ''
                            }`}
                          >
                            {logoUploading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>{logoUploading ? 'Uploading...' : 'Upload Logo Image'}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              className="hidden"
                              disabled={logoUploading}
                              onChange={(e) => void handleLogoImageUpload(e)}
                            />
                          </label>
                          {brandDraft.logo.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setBrandDraft({
                                  ...brandDraft,
                                  logo: { ...brandDraft.logo, imageUrl: '' },
                                })
                              }
                              className="w-full rounded-xl border border-[#070A2E]/15 px-4 py-2 text-xs font-semibold text-[#070A2E] hover:bg-white"
                            >
                              Remove Image (Use Default Icon)
                            </button>
                          )}
                          <p className="text-[11px] leading-relaxed text-[#070A2E]/55">
                            PNG, JPG, WEBP, or GIF up to 5 MB. Click Save Changes after
                            uploading.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#070A2E]/8 pt-6">
                      <h3 className="font-display text-sm font-bold text-[#070A2E]">
                        Navbar Content
                      </h3>

                      <div className="mt-4 space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
                          <div>
                            <label
                              htmlFor="navbar-offer-text"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Offer Bar Text
                            </label>
                            <input
                              id="navbar-offer-text"
                              type="text"
                              value={brandDraft.navbar.offerBarText}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    offerBarText: e.target.value,
                                  },
                                })
                              }
                              placeholder="Limited-Period Offer: Complete Billing Software..."
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="navbar-offer-price"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Offer Highlight Price
                            </label>
                            <input
                              id="navbar-offer-price"
                              type="text"
                              value={brandDraft.navbar.offerBarPrice}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    offerBarPrice: e.target.value,
                                  },
                                })
                              }
                              placeholder="₹3,599"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="navbar-offer-link-label"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Offer Bar Link Label
                            </label>
                            <input
                              id="navbar-offer-link-label"
                              type="text"
                              value={brandDraft.navbar.offerBarLinkLabel}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    offerBarLinkLabel: e.target.value,
                                  },
                                })
                              }
                              placeholder="View Plans"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="navbar-offer-link-href"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Offer Bar Link URL / Anchor
                            </label>
                            <input
                              id="navbar-offer-link-href"
                              type="text"
                              value={brandDraft.navbar.offerBarLinkHref}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    offerBarLinkHref: e.target.value,
                                  },
                                })
                              }
                              placeholder="#pricing"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label
                              htmlFor="navbar-contact-label"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Mobile Menu Contact Label
                            </label>
                            <input
                              id="navbar-contact-label"
                              type="text"
                              value={brandDraft.navbar.contactLabel}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    contactLabel: e.target.value,
                                  },
                                })
                              }
                              placeholder="Contact"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="navbar-login-label"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Customer Login Button Label
                            </label>
                            <input
                              id="navbar-login-label"
                              type="text"
                              value={brandDraft.navbar.customerLoginLabel}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    customerLoginLabel: e.target.value,
                                  },
                                })
                              }
                              placeholder="Customer Login"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="navbar-demo-label"
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Demo Button Label
                            </label>
                            <input
                              id="navbar-demo-label"
                              type="text"
                              value={brandDraft.navbar.demoButtonLabel}
                              onChange={(e) =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    demoButtonLabel: e.target.value,
                                  },
                                })
                              }
                              placeholder="Request Free Demo"
                              className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="block text-xs font-semibold text-[#070A2E]">
                              Navigation Links
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setBrandDraft({
                                  ...brandDraft,
                                  navbar: {
                                    ...brandDraft.navbar,
                                    navLinks: [
                                      ...brandDraft.navbar.navLinks,
                                      { label: '', href: '' },
                                    ].slice(0, 8),
                                  },
                                })
                              }
                              disabled={brandDraft.navbar.navLinks.length >= 8}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#070A2E]/15 px-2.5 py-1.5 text-xs font-semibold text-[#070A2E] hover:bg-[#F6F4FF] disabled:opacity-50"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Add Link</span>
                            </button>
                          </div>
                          <div className="mt-2 space-y-2">
                            {brandDraft.navbar.navLinks.map((link, index) => (
                              <div
                                key={index}
                                className="grid grid-cols-1 gap-2 rounded-xl border border-[#070A2E]/8 bg-[#F6F4FF]/40 p-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                              >
                                <input
                                  type="text"
                                  value={link.label}
                                  aria-label={`Navigation link ${index + 1} label`}
                                  onChange={(e) => {
                                    const next = brandDraft.navbar.navLinks.map((item, i) =>
                                      i === index ? { ...item, label: e.target.value } : item
                                    );
                                    setBrandDraft({
                                      ...brandDraft,
                                      navbar: { ...brandDraft.navbar, navLinks: next },
                                    });
                                  }}
                                  placeholder="Link label (e.g., Pricing)"
                                  className="rounded-lg border border-[#070A2E]/15 bg-white px-3 py-2 text-xs focus:border-[#0090FF] focus:outline-none"
                                />
                                <input
                                  type="text"
                                  value={link.href}
                                  aria-label={`Navigation link ${index + 1} URL`}
                                  onChange={(e) => {
                                    const next = brandDraft.navbar.navLinks.map((item, i) =>
                                      i === index ? { ...item, href: e.target.value } : item
                                    );
                                    setBrandDraft({
                                      ...brandDraft,
                                      navbar: { ...brandDraft.navbar, navLinks: next },
                                    });
                                  }}
                                  placeholder="Anchor / URL (e.g., #pricing)"
                                  className="rounded-lg border border-[#070A2E]/15 bg-white px-3 py-2 text-xs focus:border-[#0090FF] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={brandDraft.navbar.navLinks.length <= 1}
                                  onClick={() => {
                                    const next = brandDraft.navbar.navLinks.filter(
                                      (_item, i) => i !== index
                                    );
                                    setBrandDraft({
                                      ...brandDraft,
                                      navbar: { ...brandDraft.navbar, navLinks: next },
                                    });
                                  }}
                                  aria-label={`Remove navigation link ${index + 1}`}
                                  className="inline-flex h-9 w-9 items-center justify-center justify-self-end rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                          <p className="mt-2 text-[11px] leading-relaxed text-[#070A2E]/55">
                            Use section anchors like <code>#features</code>,{' '}
                            <code>#pricing</code>, <code>#hardware</code>, or full
                            <code> https://</code> links. Up to 8 links.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* PAYMENT REQUESTS TAB */}
        {tab === 'orders' && dashboard && (
          <section className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-[#0090FF]/15 bg-gradient-to-r from-[#0090FF]/8 via-[#7B2CFF]/6 to-[#E040FB]/8 px-4 py-3.5 text-xs leading-relaxed text-[#070A2E]/75">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shopiq-gradient-bg text-white shadow-sm">
                <CreditCard className="h-4 w-4" />
              </span>
              <span>
                When an enquiry is approved or a customer pays from the website, the request
                appears here automatically. The customer can then sign in from the
                website&apos;s <strong className="text-[#070A2E]">Customer Login</strong> with
                the username and password you created.
              </span>
            </div>

            {dashboard.orders.length === 0 ? (
              <div className="rounded-2xl border border-[#070A2E]/8 bg-white p-10 text-center text-sm text-[#070A2E]/65">
                No payment requests yet. Paid purchases from the website will appear here
                for confirmation.
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {pagedOrders.items.map((order) => {
                  const paid = order.status === 'paid';
                  const pending = paid && order.approvalStatus === 'pending';
                  const approved = order.approvalStatus === 'approved';
                  const rejected = order.approvalStatus === 'rejected';
                  const cred = getOrderCred(order);
                  const account = dashboard.accounts.find((a) => a.orderId === order.id);
                  const busy = orderBusyId === order.id;
                  const resetKey = `reset-${order.id}`;
                  const resetBusy = orderBusyId === resetKey;
                  const linkKey = `link-${order.id}`;
                  const linkBusy = orderBusyId === linkKey;
                  const deleteBusy = orderBusyId === `del-${order.id}`;
                  const currentLink = order.purchaseUrl || PAYMENT_SUCCESS_URL;

                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-[#070A2E]/10 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="font-display text-base font-bold text-[#070A2E]">
                              {order.planName} — {formatINR(Math.round(order.amount / 100))}
                            </h3>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                approved
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : rejected
                                    ? 'bg-red-100 text-red-700'
                                    : pending
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {approved
                                ? 'Confirmed'
                                : rejected
                                  ? 'Rejected'
                                  : pending
                                    ? 'Awaiting Confirmation'
                                    : 'Payment Pending'}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-[#070A2E]">
                            {order.customerName}
                          </p>
                          <p className="mt-0.5 text-xs text-[#070A2E]/70 tabular-nums">
                            {order.phone}
                            {order.email ? ` · ${order.email}` : ''}
                            {order.businessName ? ` · ${order.businessName}` : ''}
                            {order.city ? ` · ${order.city}` : ''}
                          </p>
                          {order.notes && (
                            <p className="mt-2 rounded-xl bg-[#F6F4FF] px-3.5 py-2 text-xs text-[#070A2E]/80">
                              {order.notes}
                            </p>
                          )}
                          <p className="mt-2 break-all text-[11px] text-[#070A2E]/55">
                            Order: {order.id}
                            {order.razorpayPaymentId
                              ? ` · Payment: ${order.razorpayPaymentId}`
                              : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {pending && (
                            <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                              <CreditCard className="h-3.5 w-3.5" />
                              <span>Paid</span>
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={deleteBusy}
                            onClick={() => void handleDeleteOrder(order)}
                            aria-label={`Delete payment request ${order.id}`}
                            title="Delete payment request"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                          >
                            {deleteBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {pending && (
                        <div className="mt-4 space-y-3 border-t border-[#070A2E]/8 pt-4">
                          <div>
                            <label
                              htmlFor={`order-link-${order.id}`}
                              className="block text-xs font-semibold text-[#070A2E]"
                            >
                              Purchase Website Link (opens for customer in their portal)
                            </label>
                            <input
                              id={`order-link-${order.id}`}
                              type="url"
                              value={cred.purchaseUrl}
                              onChange={(e) =>
                                updateOrderCred(order, { purchaseUrl: e.target.value })
                              }
                              placeholder="https://your-purchase-website.com/"
                              className="mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3 py-2 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`order-user-${order.id}`}
                                className="block text-xs font-semibold text-[#070A2E]"
                              >
                                Customer Login Username
                              </label>
                              <input
                                id={`order-user-${order.id}`}
                                type="text"
                                value={cred.username}
                                onChange={(e) =>
                                  updateOrderCred(order, { username: e.target.value })
                                }
                                placeholder="e.g., shop1234"
                                className="mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3 py-2 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`order-pass-${order.id}`}
                                className="block text-xs font-semibold text-[#070A2E]"
                              >
                                Customer Login Password
                              </label>
                              <input
                                id={`order-pass-${order.id}`}
                                type="text"
                                value={cred.password}
                                onChange={(e) =>
                                  updateOrderCred(order, { password: e.target.value })
                                }
                                placeholder="Min 6 characters"
                                className="mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3 py-2 text-sm focus:border-[#0090FF] focus:bg-white focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleConfirmOrder(order)}
                              className="inline-flex items-center gap-1.5 rounded-lg shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25 disabled:opacity-60"
                            >
                              {busy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              <span>Confirm Payment &amp; Create Login</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRejectOrder(order)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {approved && (
                        <div className="mt-4 space-y-3 border-t border-[#070A2E]/8 pt-4">
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                            <KeyRound className="h-4 w-4 shrink-0" />
                            <span>
                              Login active for customer:{' '}
                              <strong className="font-bold">
                                {order.loginUsername || account?.username}
                              </strong>
                            </span>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              type="url"
                              value={linkDrafts[linkKey] ?? currentLink}
                              onChange={(e) =>
                                setLinkDrafts((prev) => ({
                                  ...prev,
                                  [linkKey]: e.target.value,
                                }))
                              }
                              placeholder="https://your-purchase-website.com/"
                              aria-label="Purchase website link for customer"
                              className="flex-1 rounded-lg border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3 py-2 text-xs focus:border-[#0090FF] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={linkBusy}
                              onClick={() => void handleSaveLink(order.id, linkKey, currentLink)}
                              className="inline-flex items-center justify-center rounded-lg border border-[#070A2E]/15 px-4 py-2 text-xs font-semibold text-[#070A2E] hover:bg-[#F6F4FF] disabled:opacity-60"
                            >
                              {linkBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              <span className="ml-1.5">Save Link</span>
                            </button>
                          </div>
                          {account && (
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                              <input
                                type="text"
                                value={resetDrafts[resetKey] ?? ''}
                                onChange={(e) =>
                                  setResetDrafts((prev) => ({
                                    ...prev,
                                    [resetKey]: e.target.value,
                                  }))
                                }
                                placeholder="Set a new password (min 6 chars)"
                                className="flex-1 rounded-lg border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3 py-2 text-xs focus:border-[#0090FF] focus:bg-white focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={resetBusy}
                                onClick={() => void handleResetPassword(account.id, resetKey)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#070A2E]/15 px-4 py-2 text-xs font-semibold text-[#070A2E] hover:bg-[#F6F4FF] disabled:opacity-60"
                              >
                                {resetBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Lock className="h-3.5 w-3.5" />
                                )}
                                <span>Reset Password</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {rejected && (
                        <p className="mt-4 border-t border-[#070A2E]/8 pt-3 text-xs font-medium text-red-600">
                          This payment request was rejected and the customer login was not
                          created.
                        </p>
                      )}
                    </article>
                  );
                  })}
                </div>
                <Pagination
                  page={pagedOrders.page}
                  pageSize={pagedOrders.pageSize}
                  total={pagedOrders.total}
                  onPageChange={(p) => setListPage('orders', p)}
                  onPageSizeChange={(s) => setListPageSize('orders', s)}
                  itemLabel="payment requests"
                />
              </>
            )}
          </section>
        )}

        {/* ENQUIRIES TAB */}
        {tab === 'enquiries' && dashboard && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#070A2E]/40" />
                <input
                  type="text"
                  value={enquiryQuery}
                  onChange={(e) => {
                    setEnquiryQuery(e.target.value);
                    setListPage('enquiries', 1);
                  }}
                  placeholder="Search name, phone, shop, or city..."
                  className="w-full rounded-xl border border-[#070A2E]/12 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#0090FF] focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'ALL' | EnquiryStatus);
                  setListPage('enquiries', 1);
                }}
                aria-label="Filter enquiries by status"
                className="rounded-xl border border-[#070A2E]/12 bg-white px-3 py-2 text-sm font-medium focus:border-[#0090FF] focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {filteredEnquiries.length === 0 ? (
              <div className="rounded-2xl border border-[#070A2E]/8 bg-white p-10 text-center text-sm text-[#070A2E]/65">
                No enquiries match your current view. Demo and contact form submissions from
                the website appear here automatically.
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {pagedEnquiries.items.map((enq) => {
                  const currentNotes = notesDraft[enq.id] ?? enq.notes;
                  const linkedAccount = dashboard.accounts.find((a) => a.orderId === enq.id);
                  const inputClass =
                    'mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3 py-2 text-xs focus:border-[#0090FF] focus:bg-white focus:outline-none';
                  return (
                    <article
                      key={enq.id}
                      className="rounded-2xl border border-[#070A2E]/10 bg-white p-5 shadow-sm"
                    >
                      {editingEnquiryId === enq.id && enquiryDraft ? (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-display text-base font-bold text-[#070A2E]">
                              Edit Enquiry
                            </h3>
                            <span className="text-[11px] text-[#070A2E]/45">{enq.id}</span>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Full Name
                              </label>
                              <input
                                type="text"
                                value={enquiryDraft.name}
                                onChange={(e) =>
                                  setEnquiryDraft({ ...enquiryDraft, name: e.target.value })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Phone / WhatsApp
                              </label>
                              <input
                                type="tel"
                                value={enquiryDraft.phone}
                                onChange={(e) =>
                                  setEnquiryDraft({ ...enquiryDraft, phone: e.target.value })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Email
                              </label>
                              <input
                                type="email"
                                value={enquiryDraft.email}
                                onChange={(e) =>
                                  setEnquiryDraft({ ...enquiryDraft, email: e.target.value })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Shop / Business Name
                              </label>
                              <input
                                type="text"
                                value={enquiryDraft.businessName}
                                onChange={(e) =>
                                  setEnquiryDraft({
                                    ...enquiryDraft,
                                    businessName: e.target.value,
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Business Type
                              </label>
                              <input
                                type="text"
                                value={enquiryDraft.businessType}
                                onChange={(e) =>
                                  setEnquiryDraft({
                                    ...enquiryDraft,
                                    businessType: e.target.value,
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                City / District
                              </label>
                              <input
                                type="text"
                                value={enquiryDraft.city}
                                onChange={(e) =>
                                  setEnquiryDraft({ ...enquiryDraft, city: e.target.value })
                                }
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Selected Plan
                              </label>
                              <input
                                type="text"
                                value={enquiryDraft.selectedPlan}
                                onChange={(e) =>
                                  setEnquiryDraft({
                                    ...enquiryDraft,
                                    selectedPlan: e.target.value,
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Selected Hardware
                              </label>
                              <input
                                type="text"
                                value={enquiryDraft.selectedHardware}
                                onChange={(e) =>
                                  setEnquiryDraft({
                                    ...enquiryDraft,
                                    selectedHardware: e.target.value,
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                GST Mode
                              </label>
                              <select
                                value={enquiryDraft.gstMode}
                                onChange={(e) =>
                                  setEnquiryDraft({
                                    ...enquiryDraft,
                                    gstMode: e.target.value as 'GST' | 'Non-GST' | 'Both',
                                  })
                                }
                                className={inputClass}
                              >
                                <option value="GST">GST</option>
                                <option value="Non-GST">Non-GST</option>
                                <option value="Both">Both</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#070A2E]">
                              Purchase Website Link
                            </label>
                            <input
                              type="url"
                              value={enquiryDraft.purchaseUrl}
                              onChange={(e) =>
                                setEnquiryDraft({
                                  ...enquiryDraft,
                                  purchaseUrl: e.target.value,
                                })
                              }
                              placeholder="https://your-purchase-website.com/"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#070A2E]">
                              Message
                            </label>
                            <textarea
                              rows={2}
                              value={enquiryDraft.message}
                              onChange={(e) =>
                                setEnquiryDraft({ ...enquiryDraft, message: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Status
                              </label>
                              <select
                                value={enquiryDraft.status}
                                onChange={(e) =>
                                  setEnquiryDraft({
                                    ...enquiryDraft,
                                    status: e.target.value as EnquiryStatus,
                                  })
                                }
                                className={inputClass}
                              >
                                {STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#070A2E]">
                                Internal Notes
                              </label>
                              <input
                                type="text"
                                value={enquiryDraft.notes}
                                onChange={(e) =>
                                  setEnquiryDraft({ ...enquiryDraft, notes: e.target.value })
                                }
                                placeholder="Internal follow-up notes..."
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => void handleSaveEnquiry(enq.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                            >
                              <Save className="h-3.5 w-3.5" />
                              <span>Save Changes</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEnquiryId(null);
                                setEnquiryDraft(null);
                              }}
                              className="rounded-lg border border-[#070A2E]/15 px-4 py-2 text-xs font-semibold text-[#070A2E] hover:bg-[#F6F4FF]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <h3 className="font-display text-base font-bold text-[#070A2E]">
                                  {enq.name}
                                </h3>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusClass(
                                    enq.status
                                  )}`}
                                >
                                  {enq.status}
                                </span>
                                <span className="text-xs text-[#070A2E]/50">
                                  {enq.type} · {enq.selectedPlan} · {enq.gstMode}
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-[#070A2E]/75 tabular-nums">
                                {enq.phone}
                                {enq.email ? ` · ${enq.email}` : ''}
                                {enq.businessName ? ` · ${enq.businessName}` : ''}
                                {enq.city ? ` · ${enq.city}` : ''}
                              </p>
                              {enq.selectedHardware && (
                                <p className="mt-1 text-xs font-medium text-[#7B2CFF]">
                                  Hardware enquiry: {enq.selectedHardware}
                                </p>
                              )}
                              {enq.purchaseUrl && (
                                <p className="mt-1.5 text-xs">
                                  <span className="font-semibold text-[#070A2E]/60">
                                    Purchase link:{' '}
                                  </span>
                                  <a
                                    href={enq.purchaseUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="break-all font-medium text-[#0090FF] underline underline-offset-2"
                                  >
                                    {enq.purchaseUrl}
                                  </a>
                                </p>
                              )}
                              {enq.message && (
                                <p className="mt-2 rounded-xl bg-[#F6F4FF] px-3.5 py-2 text-sm text-[#070A2E]/80">
                                  {enq.message}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={enq.status}
                                onChange={(e) =>
                                  void handleUpdateEnquiry(enq.id, {
                                    status: e.target.value as EnquiryStatus,
                                  })
                                }
                                aria-label={`Update status for ${enq.name}`}
                                className="rounded-lg border border-[#070A2E]/15 bg-[#F6F4FF]/50 px-2.5 py-1.5 text-xs font-semibold"
                              >
                                {STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                              <a
                                href={buildWhatsAppLink(
                                  `Hello ${enq.name}, thank you for contacting ShopiQ Billing Software regarding the ${enq.selectedPlan} bundle.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#070A2E]/15 px-2.5 py-1.5 text-xs font-semibold text-[#070A2E] hover:bg-[#F6F4FF]"
                              >
                                <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
                                <span>WhatsApp</span>
                              </a>
                              {linkedAccount ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                                  <KeyRound className="h-3.5 w-3.5" />
                                  <span>Login: {linkedAccount.username}</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => startApproveEnquiry(enq)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Approve &amp; Create Login</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => startEditEnquiry(enq)}
                                className="inline-flex items-center gap-1 rounded-lg shopiq-gradient-bg px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteEnquiry(enq.id)}
                                aria-label={`Delete enquiry from ${enq.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {approvingEnquiryId === enq.id && approvalDraft && (
                            <div className="mt-4 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="font-display text-sm font-bold text-[#070A2E]">
                                  Approve Request &amp; Create Customer Login
                                </h4>
                                <span className="text-[11px] text-[#070A2E]/50">
                                  Plan: {enq.selectedPlan}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                  <label
                                    htmlFor={`approve-user-${enq.id}`}
                                    className="block text-xs font-semibold text-[#070A2E]"
                                  >
                                    Customer Login Username
                                  </label>
                                  <input
                                    id={`approve-user-${enq.id}`}
                                    type="text"
                                    value={approvalDraft.username}
                                    onChange={(e) =>
                                      setApprovalDraft({
                                        ...approvalDraft,
                                        username: e.target.value,
                                      })
                                    }
                                    placeholder="e.g., shop123456"
                                    className="mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-white px-3 py-2 text-sm focus:border-[#0090FF] focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor={`approve-pass-${enq.id}`}
                                    className="block text-xs font-semibold text-[#070A2E]"
                                  >
                                    Customer Login Password
                                  </label>
                                  <input
                                    id={`approve-pass-${enq.id}`}
                                    type="text"
                                    value={approvalDraft.password}
                                    onChange={(e) =>
                                      setApprovalDraft({
                                        ...approvalDraft,
                                        password: e.target.value,
                                      })
                                    }
                                    placeholder="Min 6 characters"
                                    className="mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-white px-3 py-2 text-sm focus:border-[#0090FF] focus:outline-none"
                                  />
                                </div>
                              </div>
                              <div>
                                <label
                                  htmlFor={`approve-link-${enq.id}`}
                                  className="block text-xs font-semibold text-[#070A2E]"
                                >
                                  Purchase Website Link (opens for customer in their portal)
                                </label>
                                <input
                                  id={`approve-link-${enq.id}`}
                                  type="url"
                                  value={approvalDraft.purchaseUrl}
                                  onChange={(e) =>
                                    setApprovalDraft({
                                      ...approvalDraft,
                                      purchaseUrl: e.target.value,
                                    })
                                  }
                                  placeholder="https://your-purchase-website.com/"
                                  className="mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-white px-3 py-2 text-sm focus:border-[#0090FF] focus:outline-none"
                                />
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={approvalBusy}
                                  onClick={() => void handleApproveEnquiry(enq.id)}
                                  className="inline-flex items-center gap-1.5 rounded-lg shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25 disabled:opacity-60"
                                >
                                  {approvalBusy ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  )}
                                  <span>Approve &amp; Create Login</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={approvalBusy}
                                  onClick={() => {
                                    setApprovingEnquiryId(null);
                                    setApprovalDraft(null);
                                  }}
                                  className="rounded-lg border border-[#070A2E]/15 bg-white px-4 py-2 text-xs font-semibold text-[#070A2E] hover:bg-[#F6F4FF]"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="mt-4 flex flex-col gap-2 border-t border-[#070A2E]/8 pt-3 sm:flex-row sm:items-center">
                            <input
                              type="text"
                              value={currentNotes}
                              onChange={(e) =>
                                setNotesDraft((prev) => ({ ...prev, [enq.id]: e.target.value }))
                              }
                              placeholder="Internal follow-up notes..."
                              className="flex-1 rounded-lg border border-[#070A2E]/12 bg-[#F6F4FF]/40 px-3 py-1.5 text-xs focus:border-[#0090FF] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void handleUpdateEnquiry(enq.id, { notes: currentNotes })
                              }
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg shopiq-gradient-bg px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25 whitespace-nowrap"
                            >
                              <Save className="h-3.5 w-3.5" />
                              <span>Save Note</span>
                            </button>
                          </div>
                        </>
                      )}
                    </article>
                  );
                  })}
                </div>
                <Pagination
                  page={pagedEnquiries.page}
                  pageSize={pagedEnquiries.pageSize}
                  total={pagedEnquiries.total}
                  onPageChange={(p) => setListPage('enquiries', p)}
                  onPageSizeChange={(s) => setListPageSize('enquiries', s)}
                  itemLabel="enquiries"
                />
              </>
            )}
          </section>
        )}

        {/* CUSTOMERS TAB */}
        {tab === 'customers' && dashboard && (
          <section className="overflow-hidden rounded-3xl border border-[#070A2E]/8 bg-white shadow-sm">
            {dashboard.customers.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#070A2E]/65">
                No customer records yet. Contacts are added automatically when visitors
                submit an enquiry or demo form.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead className="border-b border-[#070A2E]/10 bg-[#F6F4FF] text-xs font-semibold text-[#070A2E]/70">
                      <tr>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Phone</th>
                        <th className="px-5 py-3">Email</th>
                        <th className="px-5 py-3">Business</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">City</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#070A2E]/8">
                      {pagedCustomers.items.map((cust) => {
                        const busy = customerBusyId === cust.id;
                        const inputClass =
                          'mt-1 w-full rounded-lg border border-[#070A2E]/15 bg-white px-3 py-2 text-xs focus:border-[#0090FF] focus:outline-none';
                        return editingCustomerId === cust.id && customerDraft ? (
                          <tr key={cust.id} className="bg-[#F6F4FF]/50">
                            <td colSpan={7} className="px-5 py-4">
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <h3 className="font-display text-sm font-bold text-[#070A2E]">
                                    Edit Customer
                                  </h3>
                                  <span className="text-[11px] text-[#070A2E]/45">
                                    {cust.id}
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                  <div>
                                    <label className="block text-xs font-semibold text-[#070A2E]">
                                      Full Name
                                    </label>
                                    <input
                                      type="text"
                                      value={customerDraft.name}
                                      onChange={(e) =>
                                        setCustomerDraft({
                                          ...customerDraft,
                                          name: e.target.value,
                                        })
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#070A2E]">
                                      Phone / WhatsApp
                                    </label>
                                    <input
                                      type="tel"
                                      value={customerDraft.phone}
                                      onChange={(e) =>
                                        setCustomerDraft({
                                          ...customerDraft,
                                          phone: e.target.value,
                                        })
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#070A2E]">
                                      Email
                                    </label>
                                    <input
                                      type="email"
                                      value={customerDraft.email}
                                      onChange={(e) =>
                                        setCustomerDraft({
                                          ...customerDraft,
                                          email: e.target.value,
                                        })
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#070A2E]">
                                      Shop / Business Name
                                    </label>
                                    <input
                                      type="text"
                                      value={customerDraft.businessName}
                                      onChange={(e) =>
                                        setCustomerDraft({
                                          ...customerDraft,
                                          businessName: e.target.value,
                                        })
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#070A2E]">
                                      Business Type
                                    </label>
                                    <input
                                      type="text"
                                      value={customerDraft.businessType}
                                      onChange={(e) =>
                                        setCustomerDraft({
                                          ...customerDraft,
                                          businessType: e.target.value,
                                        })
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#070A2E]">
                                      City / District
                                    </label>
                                    <input
                                      type="text"
                                      value={customerDraft.city}
                                      onChange={(e) =>
                                        setCustomerDraft({
                                          ...customerDraft,
                                          city: e.target.value,
                                        })
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleSaveCustomer(cust.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25 disabled:opacity-60"
                                  >
                                    {busy ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Save className="h-3.5 w-3.5" />
                                    )}
                                    <span>Save Changes</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCustomerId(null);
                                      setCustomerDraft(null);
                                    }}
                                    className="rounded-lg border border-[#070A2E]/15 px-4 py-2 text-xs font-semibold text-[#070A2E] hover:bg-[#F6F4FF]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          <tr key={cust.id} className="hover:bg-[#F6F4FF]/40">
                            <td className="px-5 py-3 font-semibold">{cust.name}</td>
                            <td className="px-5 py-3 tabular-nums">{cust.phone}</td>
                            <td className="px-5 py-3 text-[#070A2E]/70">
                              {cust.email || '—'}
                            </td>
                            <td className="px-5 py-3">{cust.businessName || '—'}</td>
                            <td className="px-5 py-3 text-[#070A2E]/70">
                              {cust.businessType || '—'}
                            </td>
                            <td className="px-5 py-3 text-[#070A2E]/70">
                              {cust.city || '—'}
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditCustomer(cust)}
                                  aria-label={`Edit customer ${cust.name}`}
                                  className="inline-flex items-center gap-1 rounded-lg shopiq-gradient-bg px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteCustomer(cust)}
                                  aria-label={`Delete customer ${cust.name}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-60"
                                >
                                  {busy ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  page={pagedCustomers.page}
                  pageSize={pagedCustomers.pageSize}
                  total={pagedCustomers.total}
                  onPageChange={(p) => setListPage('customers', p)}
                  onPageSizeChange={(s) => setListPageSize('customers', s)}
                  itemLabel="customers"
                />
              </>
            )}
          </section>
        )}

        {/* PRICING PLANS TAB */}
        {tab === 'plans' && dashboard && (
          <section className="space-y-4">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {pagedPlans.items.map((plan) => {
              const isEditing = editingPlanId === plan.id && planDraft;
              return (
                <article
                  key={plan.id}
                  className="rounded-2xl border border-[#070A2E]/10 bg-white p-6 shadow-sm"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={planDraft.name}
                        onChange={(e) => setPlanDraft({ ...planDraft, name: e.target.value })}
                        className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-sm font-bold"
                        placeholder="Plan name"
                      />
                      <input
                        type="text"
                        value={planDraft.tagline}
                        onChange={(e) => setPlanDraft({ ...planDraft, tagline: e.target.value })}
                        className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs"
                        placeholder="Short tagline"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          value={planDraft.originalPrice}
                          onChange={(e) =>
                            setPlanDraft({ ...planDraft, originalPrice: e.target.value })
                          }
                          className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs tabular-nums"
                          placeholder="Original ₹"
                        />
                        <input
                          type="number"
                          value={planDraft.offerPrice}
                          onChange={(e) =>
                            setPlanDraft({ ...planDraft, offerPrice: e.target.value })
                          }
                          className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs tabular-nums"
                          placeholder="Offer ₹"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={planDraft.popular}
                          onChange={(e) =>
                            setPlanDraft({ ...planDraft, popular: e.target.checked })
                          }
                        />
                        <span>Highlight as Most Popular</span>
                      </label>
                      <textarea
                        rows={5}
                        value={planDraft.featuresText}
                        onChange={(e) =>
                          setPlanDraft({ ...planDraft, featuresText: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs"
                        placeholder="One feature per line"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleSavePlan(plan.id)}
                          className="flex-1 rounded-lg shopiq-gradient-bg px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                        >
                          Save Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlanId(null);
                            setPlanDraft(null);
                          }}
                          className="rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold">{plan.name}</h3>
                        {plan.popular && (
                          <span className="rounded-full shopiq-gradient-bg px-2.5 py-0.5 text-[11px] font-bold text-white">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#070A2E]/65">{plan.tagline}</p>
                      <p className="mt-4 font-display text-2xl font-extrabold tabular-nums">
                        {formatINR(plan.offerPrice)}{' '}
                        <span className="text-sm font-normal line-through text-[#070A2E]/45">
                          {formatINR(plan.originalPrice)}
                        </span>
                      </p>
                      <ul className="mt-4 space-y-1.5 text-xs text-[#070A2E]/80">
                        {plan.features.map((f) => (
                          <li key={f}>• {f}</li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => startEditPlan(plan)}
                        className="mt-5 w-full rounded-xl shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                      >
                        Edit Plan
                      </button>
                    </>
                  )}
                </article>
                );
              })}
            </div>
            <Pagination
              page={pagedPlans.page}
              pageSize={pagedPlans.pageSize}
              total={pagedPlans.total}
              onPageChange={(p) => setListPage('plans', p)}
              onPageSizeChange={(s) => setListPageSize('plans', s)}
              itemLabel="plans"
            />
          </section>
        )}

        {/* HARDWARE TAB */}
        {tab === 'hardware' && dashboard && (
          <section className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingHardwareId(null);
                  setCreatingHardware(true);
                  setHardwareDraft({
                    name: '',
                    category: 'Accessory',
                    shortDescription: '',
                    warranty: '1-Year Replacement Warranty',
                    compatibility: 'All ShopiQ Bundles',
                    imageUrl: '/src/assets/images/hardware_pos_papers_1797830346835.jpg',
                    specsText: '',
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
              >
                <Plus className="h-4 w-4" />
                <span>Add Hardware Product</span>
              </button>
            </div>

            {(creatingHardware || editingHardwareId) && (
              <div className="rounded-2xl border border-[#0090FF]/30 bg-white p-6 shadow-sm space-y-3">
                <h3 className="font-display text-base font-bold">
                  {editingHardwareId ? 'Edit Hardware Product' : 'New Hardware Product'}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={hardwareDraft.name}
                    onChange={(e) => setHardwareDraft({ ...hardwareDraft, name: e.target.value })}
                    placeholder="Product Name"
                    className="rounded-lg border border-[#070A2E]/15 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={hardwareDraft.category}
                    onChange={(e) =>
                      setHardwareDraft({ ...hardwareDraft, category: e.target.value })
                    }
                    placeholder="Category"
                    className="rounded-lg border border-[#070A2E]/15 px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={hardwareDraft.shortDescription}
                  onChange={(e) =>
                    setHardwareDraft({ ...hardwareDraft, shortDescription: e.target.value })
                  }
                  placeholder="Short description"
                  className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={hardwareDraft.warranty}
                    onChange={(e) =>
                      setHardwareDraft({ ...hardwareDraft, warranty: e.target.value })
                    }
                    placeholder="Warranty"
                    className="rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={hardwareDraft.compatibility}
                    onChange={(e) =>
                      setHardwareDraft({ ...hardwareDraft, compatibility: e.target.value })
                    }
                    placeholder="Compatibility"
                    className="rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={hardwareDraft.imageUrl}
                    onChange={(e) =>
                      setHardwareDraft({ ...hardwareDraft, imageUrl: e.target.value })
                    }
                    placeholder="Image path or URL"
                    className="rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={3}
                  value={hardwareDraft.specsText}
                  onChange={(e) =>
                    setHardwareDraft({ ...hardwareDraft, specsText: e.target.value })
                  }
                  placeholder="One spec bullet per line"
                  className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveHardware()}
                    className="rounded-lg shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                  >
                    Save Product
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHardwareId(null);
                      setCreatingHardware(false);
                    }}
                    className="rounded-lg border border-[#070A2E]/15 px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pagedHardware.items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col rounded-2xl border border-[#070A2E]/10 bg-white p-5 shadow-sm"
                >
                  <p className="text-xs font-medium text-[#0090FF]">{item.category}</p>
                  <h3 className="mt-1 font-display text-base font-bold">{item.name}</h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#070A2E]/70">
                    {item.shortDescription}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditHardware(item)}
                      className="flex-1 rounded-lg shopiq-gradient-bg px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteHardware(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <Pagination
              page={pagedHardware.page}
              pageSize={pagedHardware.pageSize}
              total={pagedHardware.total}
              onPageChange={(p) => setListPage('hardware', p)}
              onPageSizeChange={(s) => setListPageSize('hardware', s)}
              itemLabel="hardware products"
            />
          </section>
        )}

        {/* FAQS TAB */}
        {tab === 'faqs' && dashboard && (
          <section className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingFaqId(null);
                  setCreatingFaq(true);
                  setFaqDraft({ category: 'General', question: '', answer: '' });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
              >
                <Plus className="h-4 w-4" />
                <span>Add FAQ</span>
              </button>
            </div>

            {(creatingFaq || editingFaqId) && (
              <div className="rounded-2xl border border-[#0090FF]/30 bg-white p-6 shadow-sm space-y-3">
                <h3 className="font-display text-base font-bold">
                  {editingFaqId ? 'Edit FAQ' : 'New FAQ Item'}
                </h3>
                <input
                  type="text"
                  value={faqDraft.category}
                  onChange={(e) => setFaqDraft({ ...faqDraft, category: e.target.value })}
                  placeholder="Category"
                  className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={faqDraft.question}
                  onChange={(e) => setFaqDraft({ ...faqDraft, question: e.target.value })}
                  placeholder="Question"
                  className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-sm"
                />
                <textarea
                  rows={3}
                  value={faqDraft.answer}
                  onChange={(e) => setFaqDraft({ ...faqDraft, answer: e.target.value })}
                  placeholder="Answer"
                  className="w-full rounded-lg border border-[#070A2E]/15 px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveFaq()}
                    className="rounded-lg shopiq-gradient-bg px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                  >
                    Save FAQ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFaqId(null);
                      setCreatingFaq(false);
                    }}
                    className="rounded-lg border border-[#070A2E]/15 px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {pagedFaqs.items.map((faq) => (
                <article
                  key={faq.id}
                  className="rounded-2xl border border-[#070A2E]/10 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-[#7B2CFF]">{faq.category}</p>
                      <h3 className="mt-0.5 font-display text-sm font-bold">{faq.question}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#070A2E]/75">
                        {faq.answer}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEditFaq(faq)}
                        className="rounded-lg shopiq-gradient-bg px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#0090FF]/25"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteFaq(faq.id)}
                        aria-label={`Delete FAQ: ${faq.question}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <Pagination
              page={pagedFaqs.page}
              pageSize={pagedFaqs.pageSize}
              total={pagedFaqs.total}
              onPageChange={(p) => setListPage('faqs', p)}
              onPageSizeChange={(s) => setListPageSize('faqs', s)}
              itemLabel="FAQs"
            />
          </section>
        )}
          </div>
        </div>
      </main>
    </div>
  );
}
