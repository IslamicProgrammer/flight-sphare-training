import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, UserRole, ROLE_LABELS, QualificationStatus } from '@/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Search, Pencil, Trash2, X, Check, UserPlus, Eye, EyeOff,
  Shield, Save, Library, Plane, Folder, Users as UsersIcon, KeyRound, Mail,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

// Staff tab shows non-pilot/cabin users only. Pilots are 'cadet' per the auth trigger
// in set-user-password and live in pilot_documents_*; we don't create cadets from this tab.
const baseRoles: UserRole[] = ['admin', 'training_manager', 'instructor', 'auditor'];
const STAFF_ROLES: UserRole[] = baseRoles;

// DB enum uses 'methodologist' for the role we surface as 'training_manager' in the UI.
type DbRole = 'admin' | 'methodologist' | 'instructor' | 'cadet' | 'auditor';
const uiToDbRole = (r: UserRole): DbRole => (r === 'training_manager' ? 'methodologist' : r);
const dbToUiRole = (r: DbRole): UserRole => (r === 'methodologist' ? 'training_manager' : r);

const PasswordCell: React.FC<{ value?: string | null }> = ({ value }) => {
  const [show, setShow] = useState(false);
  if (!value) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="inline-flex items-center gap-1.5">
      <code className="text-xs font-mono px-2 py-0.5 rounded bg-muted/60 text-foreground select-all">
        {show ? value : '•'.repeat(Math.min(value.length, 10))}
      </code>
      <button
        type="button"
        onClick={() => setShow(s => !s)}
        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition"
        title={show ? 'Скрыть' : 'Показать'}
      >
        {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        onClick={() => { navigator.clipboard.writeText(value); toast.success('Пароль скопирован'); }}
        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition"
        title="Копировать"
      >
        <KeyRound className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

// Все модули системы
const ALL_MODULES: { id: string; label: string; group?: string }[] = [
  { id: 'dashboard', label: 'Дашборд' },
  { id: 'qualification-control', label: 'Контроль квалификаций' },
  { id: 'competencies', label: 'Компетенции / Бланки' },
  { id: 'training', label: 'Обучение / Программы' },
  { id: 'documents', label: 'Документы' },
  { id: 'assessment', label: 'Тесты' },
  { id: 'analytics', label: 'Аналитика' },
  { id: 'reports', label: 'Отчёты' },
  { id: 'automation', label: 'Автоматизация' },
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'crew-planning', label: 'Планирование экипажей' },
  { id: 'e-market', label: 'E-Market' },
  { id: 'references', label: 'Справочники' },
  { id: 'users', label: 'Пользователи' },
];

// Уровень доступа
type AccessLevel = 'none' | 'view' | 'full';
const LEVEL_LABEL: Record<AccessLevel, string> = {
  none: 'Нет',
  view: 'Просмотр',
  full: 'Полный',
};
const LEVEL_COLORS: Record<AccessLevel, string> = {
  none: 'bg-muted text-muted-foreground border-border',
  view: 'bg-info/10 text-info border-info/30',
  full: 'bg-success/10 text-success border-success/30',
};

type Permissions = Record<string, AccessLevel>;

interface CustomRole {
  id: string;
  name: string;
  description: string | null;
  base_role: UserRole;
  permissions: Permissions;
}

// Заготовки прав для базовых ролей
const presetForBase = (base: UserRole): Permissions => {
  const perms: Permissions = {};
  ALL_MODULES.forEach(m => { perms[m.id] = 'none'; });
  if (base === 'admin') {
    ALL_MODULES.forEach(m => { perms[m.id] = 'full'; });
  } else if (base === 'training_manager') {
    ['dashboard', 'qualification-control', 'competencies', 'training', 'documents', 'assessment', 'analytics', 'reports', 'automation', 'onboarding', 'references', 'crew-planning']
      .forEach(id => { perms[id] = 'full'; });
  } else if (base === 'instructor') {
    ['dashboard', 'competencies', 'training', 'documents', 'assessment'].forEach(id => { perms[id] = 'full'; });
    ['qualification-control', 'analytics', 'reports'].forEach(id => { perms[id] = 'view'; });
  } else if (base === 'auditor') {
    ALL_MODULES.forEach(m => { perms[m.id] = 'view'; });
    perms['users'] = 'none'; perms['automation'] = 'none';
  } else {
    // cadet
    perms['dashboard'] = 'full';
    perms['e-market'] = 'full';
  }
  return perms;
};

interface FormState {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  position: string;
  department: string;
  baseRole: UserRole;
  customRoleId: string | 'new' | '';
  customRoleName: string;
  permissions: Permissions;
}

const emptyForm = (): FormState => ({
  firstName: '', lastName: '', email: '', password: '',
  position: '', department: '',
  baseRole: 'instructor',
  customRoleId: '',
  customRoleName: '',
  permissions: presetForBase('instructor'),
});

const UserManagement: React.FC = () => {
  const navigate = useNavigate();
  const [userList, setUserList] = useState<User[]>([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'pilots' | 'cabin' | 'staff'>('pilots');

  // Rosters from documents modules
  const [pilots, setPilots] = useState<any[]>([]);
  const [cabin, setCabin] = useState<any[]>([]);
  const [rosterLoading, setRosterLoading] = useState(true);

  const loadStaff = async () => {
    setStaffLoading(true);
    const [profilesRes, rolesRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, user_id, first_name, last_name, full_name, email, position, department, aircraft_type, base_location, employee_number, module_access, active, custom_role_id, custom_role_name')
        .eq('active', true)
        .order('full_name'),
      supabase.from('user_roles').select('user_id, role'),
    ]);
    if (profilesRes.error) { toast.error(profilesRes.error.message); setStaffLoading(false); return; }
    if (rolesRes.error)    { toast.error(rolesRes.error.message);    setStaffLoading(false); return; }

    const roleByUserId = new Map<string, UserRole>();
    (rolesRes.data || []).forEach((r) => {
      const ui = dbToUiRole(r.role as DbRole);
      // If the user has multiple roles, prefer the most privileged.
      const ranking: UserRole[] = ['admin', 'training_manager', 'instructor', 'auditor', 'cadet'];
      const existing = roleByUserId.get(r.user_id);
      if (!existing || ranking.indexOf(ui) < ranking.indexOf(existing)) {
        roleByUserId.set(r.user_id, ui);
      }
    });

    type ProfileRow = NonNullable<typeof profilesRes.data>[number];
    const mapped: User[] = (profilesRes.data || [])
      .map((p: ProfileRow): User | null => {
        const role = roleByUserId.get(p.user_id);
        if (!role || !STAFF_ROLES.includes(role)) return null;
        return {
          id: p.user_id,
          employeeNumber: p.employee_number || '',
          firstName: p.first_name || '',
          lastName: p.last_name || '',
          fullName: p.full_name || `${p.last_name || ''} ${p.first_name || ''}`.trim(),
          email: p.email || '',
          phone: '',
          role,
          personnelType: 'Наземный персонал',
          position: p.position || '',
          department: p.department || '',
          baseLocation: p.base_location || '',
          aircraftType: p.aircraft_type || '',
          assignedProgramId: null,
          groupId: null,
          hireDate: '',
          trainingStartDate: null,
          trainingEndDate: null,
          qualificationStatus: 'active' as QualificationStatus,
          active: p.active,
          moduleAccess: p.module_access || [],
        };
      })
      .filter((u): u is User => u !== null);
    setUserList(mapped);
    setStaffLoading(false);
  };

  useEffect(() => { loadStaff(); }, []);

  // Access dialog (issue login credentials to pilot / cabin)
  const [accessTarget, setAccessTarget] = useState<any | null>(null);
  const [accessEmail, setAccessEmail] = useState('');
  const [accessPassword, setAccessPassword] = useState('');
  const [accessShowPw, setAccessShowPw] = useState(false);
  const [accessSaving, setAccessSaving] = useState(false);

  const loadRosters = async () => {
    setRosterLoading(true);
    const [a, b, c] = await Promise.all([
      supabase.from('pilot_documents_airbus').select('id, full_name, tab_number, position, email, auth_user_id, access_password').order('full_name'),
      supabase.from('pilot_documents_boeing').select('id, full_name, tab_number, position, email, auth_user_id, access_password').order('full_name'),
      supabase.from('cabin_documents').select('id, full_name, tab_number, position, email, auth_user_id, access_password').order('full_name'),
    ]);
    const airbus = (a.data || []).map((r: any) => ({ ...r, source: 'airbus', aircraft: 'A320/A330' }));
    const boeing = (b.data || []).map((r: any) => ({ ...r, source: 'boeing', aircraft: 'B757/B767' }));
    setPilots([...airbus, ...boeing].sort((x, y) => (x.full_name || '').localeCompare(y.full_name || '', 'ru')));
    setCabin((c.data || []).map((r: any) => ({ ...r, source: 'cabin' })));
    setRosterLoading(false);
  };

  useEffect(() => { loadRosters(); }, []);

  const openAccess = (row: any) => {
    setAccessTarget(row);
    setAccessEmail(row.email || '');
    setAccessPassword(row.access_password || '');
    setAccessShowPw(false);
  };

  const tableFor = (source: string) =>
    source === 'airbus' ? 'pilot_documents_airbus'
      : source === 'boeing' ? 'pilot_documents_boeing'
      : source === 'cabin' ? 'cabin_documents'
      : null;

  const issueAccess = async () => {
    if (!accessTarget) return;
    const email = accessEmail.trim();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      toast.error('Укажите корректный email');
      return;
    }
    if (accessPassword.length < 6) {
      toast.error('Пароль должен быть не короче 6 символов');
      return;
    }
    setAccessSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('set-user-password', {
        body: {
          email,
          password: accessPassword,
          full_name: accessTarget.full_name,
          position: accessTarget.position,
          auth_user_id: accessTarget.auth_user_id || null,
        },
      });
      if (error || (data as any)?.error) {
        toast.error((data as any)?.error || error?.message || 'Ошибка');
        setAccessSaving(false);
        return;
      }
      const authUserId = (data as any)?.user_id || accessTarget.auth_user_id || null;
      const table = tableFor(accessTarget.source);
      if (table) {
        const { error: upErr } = await supabase
          .from(table as any)
          .update({ email, auth_user_id: authUserId, access_password: accessPassword } as any)
          .eq('id', accessTarget.id);
        if (upErr) { toast.error(upErr.message); setAccessSaving(false); return; }
      } else if (accessTarget.source === 'staff') {
        // Email may have changed on the auth user — keep profiles.email in sync.
        const { error: upErr } = await supabase
          .from('profiles')
          .update({ email })
          .eq('user_id', authUserId);
        if (upErr) { toast.error(upErr.message); setAccessSaving(false); return; }
      }
      toast.success((data as any)?.created ? 'Доступ выдан. Можно входить сразу.' : 'Пароль обновлён. Можно входить с новым паролем.');
      setAccessTarget(null);
      if (accessTarget.source === 'staff') await loadStaff();
      else await loadRosters();
    } catch (e: any) {
      toast.error(e?.message || 'Ошибка');
    } finally {
      setAccessSaving(false);
    }
  };


  const [customRoles, setCustomRoles] = useState<CustomRole[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);

  useEffect(() => { loadCustomRoles(); }, []);

  const loadCustomRoles = async () => {
    const { data, error } = await supabase.from('custom_roles').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error(error);
      return;
    }
    setCustomRoles((data || []).map(r => ({
      id: r.id,
      name: r.name,
      description: r.description,
      base_role: (r.base_role === 'methodologist' ? 'training_manager' : r.base_role) as UserRole,
      permissions: (r.permissions as Permissions) || {},
    })));
  };

  const filtered = userList.filter(u => {
    if (search && !u.fullName.toLowerCase().includes(search.toLowerCase()) && !u.email.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterRole && u.role !== filterRole) return false;
    return true;
  });

  const openAdd = () => { setForm(emptyForm()); setShowForm(true); };
  const openEdit = (u: User) => {
    setForm({
      id: u.id, firstName: u.firstName, lastName: u.lastName, email: u.email,
      password: '', position: u.position || '', department: u.department || '',
      baseRole: u.role, customRoleId: '', customRoleName: '',
      permissions: presetForBase(u.role),
    });
    setShowForm(true);
  };

  const setBaseRole = (r: UserRole) => {
    setForm(p => ({ ...p, baseRole: r, permissions: presetForBase(r), customRoleId: '', customRoleName: '' }));
  };

  const applyCustomRole = (id: string) => {
    if (id === 'new') {
      setForm(p => ({ ...p, customRoleId: 'new', customRoleName: '' }));
      return;
    }
    if (!id) {
      setForm(p => ({ ...p, customRoleId: '', customRoleName: '' }));
      return;
    }
    const role = customRoles.find(r => r.id === id);
    if (!role) return;
    setForm(p => ({
      ...p,
      customRoleId: id,
      customRoleName: role.name,
      baseRole: role.base_role,
      permissions: { ...presetForBase(role.base_role), ...role.permissions },
    }));
  };

  const cycleAccess = (moduleId: string) => {
    setForm(p => {
      const cur = p.permissions[moduleId] || 'none';
      const next: AccessLevel = cur === 'none' ? 'view' : cur === 'view' ? 'full' : 'none';
      return { ...p, permissions: { ...p.permissions, [moduleId]: next } };
    });
  };

  const setAllAccess = (level: AccessLevel) => {
    const perms: Permissions = {};
    ALL_MODULES.forEach(m => { perms[m.id] = level; });
    setForm(p => ({ ...p, permissions: perms }));
  };

  const saveAsNewRole = async () => {
    if (!form.customRoleName.trim()) {
      toast.error('Укажите название роли');
      return;
    }
    const { data, error } = await supabase
      .from('custom_roles')
      .insert([{
        name: form.customRoleName.trim(),
        base_role: form.baseRole === 'training_manager' ? 'methodologist' : form.baseRole,
        permissions: form.permissions as any,
      }] as any)
      .select()
      .single();
    if (error) { toast.error(error.message); return; }
    toast.success('Роль сохранена в библиотеку');
    await loadCustomRoles();
    setForm(p => ({ ...p, customRoleId: data.id }));
  };

  const deleteCustomRole = async (id: string) => {
    if (!confirm('Удалить роль из библиотеки?')) return;
    const { error } = await supabase.from('custom_roles').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    toast.success('Роль удалена');
    loadCustomRoles();
  };

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      toast.error('Заполните имя, фамилию и email');
      return;
    }
    if (!form.id && form.password.length < 6) {
      toast.error('Пароль должен быть не короче 6 символов');
      return;
    }

    setSaving(true);
    const fullName = `${form.lastName} ${form.firstName}`.trim();
    // Список модулей с доступом view/full — для legacy moduleAccess
    const moduleAccess = Object.entries(form.permissions).filter(([_, v]) => v !== 'none').map(([k]) => k);
    const customRoleId = form.customRoleId && form.customRoleId !== 'new' ? form.customRoleId : null;
    const customRoleName = form.customRoleName || null;

    try {
      if (form.id) {
        const userId = form.id;
        const { error: profileErr } = await supabase
          .from('profiles')
          .update({
            first_name: form.firstName,
            last_name: form.lastName,
            full_name: fullName,
            position: form.position || null,
            department: form.department || null,
            module_access: moduleAccess,
            custom_role_id: customRoleId,
            custom_role_name: customRoleName,
          })
          .eq('user_id', userId);
        if (profileErr) { toast.error(profileErr.message); setSaving(false); return; }

        // Replace the user's role: delete existing then insert new (UNIQUE on (user_id, role)).
        const { error: delErr } = await supabase.from('user_roles').delete().eq('user_id', userId);
        if (delErr) { toast.error(delErr.message); setSaving(false); return; }
        const { error: insErr } = await supabase
          .from('user_roles')
          .insert([{ user_id: userId, role: uiToDbRole(form.baseRole) }]);
        if (insErr) { toast.error(insErr.message); setSaving(false); return; }

        toast.success('Пользователь обновлён');
        await loadStaff();
      } else {
        const { error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              first_name: form.firstName,
              last_name: form.lastName,
              full_name: fullName,
              position: form.position,
              department: form.department,
              role: uiToDbRole(form.baseRole),
              module_access: moduleAccess,
              custom_role_id: customRoleId,
              custom_role_name: customRoleName,
              permissions: form.permissions,
            },
          },
        });
        if (error) { toast.error(error.message); setSaving(false); return; }

        toast.success('Пользователь создан. Письмо для подтверждения отправлено.');
        await loadStaff();
      }
      setShowForm(false);
    } catch (e: any) {
      toast.error(e?.message || 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Деактивировать пользователя? Запись останется в базе, но больше не будет отображаться в списке.')) return;
    const { error } = await supabase.from('profiles').update({ active: false }).eq('user_id', id);
    if (error) { toast.error(error.message); return; }
    toast.success('Пользователь деактивирован');
    await loadStaff();
  };

  const openStaffPasswordReset = (u: User) => {
    setAccessTarget({ id: u.id, source: 'staff', auth_user_id: u.id, full_name: u.fullName, position: u.position, tab_number: '' });
    setAccessEmail(u.email);
    setAccessPassword('');
    setAccessShowPw(false);
  };

  const q = search.trim().toLowerCase();
  const filterRoster = (list: any[]) =>
    !q ? list : list.filter(r =>
      (r.full_name || '').toLowerCase().includes(q) ||
      (r.tab_number || '').toLowerCase().includes(q) ||
      (r.position || '').toLowerCase().includes(q)
    );

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Управление пользователями</h1>
          <p className="text-muted-foreground text-sm mt-1">Пилоты, бортпроводники и сотрудники (Кастом) с гибкой матрицей доступа</p>
        </div>
        {activeTab === 'staff' && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowLibrary(true)} className="rounded-xl gap-2">
              <Library className="w-4 h-4" /> Библиотека ролей
            </Button>
            <Button onClick={openAdd} className="rounded-xl gap-2">
              <UserPlus className="w-4 h-4" /> Добавить сотрудника
            </Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={v => setActiveTab(v as any)}>
        <TabsList className="mb-4">
          <TabsTrigger value="pilots" className="gap-2">
            <Plane className="w-4 h-4" /> Пилоты <Badge variant="secondary" className="ml-1">{pilots.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="cabin" className="gap-2">
            <UsersIcon className="w-4 h-4" /> Бортпроводники <Badge variant="secondary" className="ml-1">{cabin.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="staff" className="gap-2">
            <Shield className="w-4 h-4" /> Касмот <Badge variant="secondary" className="ml-1">{userList.length}</Badge>
          </TabsTrigger>
        </TabsList>

        {/* Search */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск по ФИО, табельному, должности..." className="pl-9 rounded-xl" />
          </div>
          {activeTab === 'staff' && (
            <select value={filterRole} onChange={e => setFilterRole(e.target.value)} className="h-9 px-3 rounded-xl border border-input bg-background text-sm">
              <option value="">Все роли</option>
              {baseRoles.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          )}
        </div>

        <TabsContent value="pilots">
          <div className="bg-card rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="text-left px-4 py-3 font-semibold text-foreground">ФИО</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Таб. №</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Должность</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Тип ВС</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Email для входа</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Пароль</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {rosterLoading && <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">Загрузка...</td></tr>}
                  {!rosterLoading && filterRoster(pilots).map((p) => (
                    <tr key={`${p.source}_${p.id}`} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{p.full_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.tab_number || '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.position || '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.aircraft}</td>
                      <td className="px-4 py-3">
                        {p.email ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
                            <Mail className="w-3.5 h-3.5 text-success" /> {p.email}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">— не выдан —</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><PasswordCell value={p.access_password} /></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => navigate(`/personal-file/${p.source}/${p.id}`)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition"
                          >
                            <Folder className="w-3.5 h-3.5" /> Личное дело
                          </button>
                          <button
                            onClick={() => openAccess(p)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition',
                              p.auth_user_id
                                ? 'bg-success/10 text-success hover:bg-success/20'
                                : 'bg-warning/10 text-warning hover:bg-warning/20'
                            )}
                          >
                            <KeyRound className="w-3.5 h-3.5" /> {p.auth_user_id ? 'Изменить email/пароль' : 'Выдать доступ'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="cabin">
          <div className="bg-card rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="text-left px-4 py-3 font-semibold text-foreground">ФИО</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Таб. №</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Должность</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Email для входа</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Пароль</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {rosterLoading && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Загрузка...</td></tr>}
                  {!rosterLoading && filterRoster(cabin).map((p) => (
                    <tr key={p.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{p.full_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.tab_number || '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.position || '—'}</td>
                      <td className="px-4 py-3">
                        {p.email ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
                            <Mail className="w-3.5 h-3.5 text-success" /> {p.email}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">— не выдан —</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><PasswordCell value={p.access_password} /></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => navigate(`/personal-file/cabin/${p.id}`)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition"
                          >
                            <Folder className="w-3.5 h-3.5" /> Личное дело
                          </button>
                          <button
                            onClick={() => openAccess(p)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition',
                              p.auth_user_id
                                ? 'bg-success/10 text-success hover:bg-success/20'
                                : 'bg-warning/10 text-warning hover:bg-warning/20'
                            )}
                          >
                            <KeyRound className="w-3.5 h-3.5" /> {p.auth_user_id ? 'Изменить email/пароль' : 'Выдать доступ'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="staff">
          <div className="bg-card rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="text-left px-4 py-3 font-semibold text-foreground">ФИО</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Email</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Роль</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Должность</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Департамент</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Модули</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {staffLoading && <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">Загрузка...</td></tr>}
                  {!staffLoading && filtered.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">Сотрудники не найдены</td></tr>
                  )}
                  {!staffLoading && filtered.map(u => {
                    const access = u.moduleAccess || ['dashboard'];
                    return (
                      <tr key={u.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">{u.fullName}</td>
                        <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">{ROLE_LABELS[u.role]}</span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{u.position}</td>
                        <td className="px-4 py-3 text-muted-foreground">{u.department || '—'}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs text-muted-foreground">{access.length} мод.</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <button onClick={() => openEdit(u)} title="Редактировать" className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button onClick={() => openStaffPasswordReset(u)} title="Сменить пароль" className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                              <KeyRound className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(u.id)} title="Деактивировать" className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Access (issue login) modal */}
      {accessTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setAccessTarget(null)}>
          <div className="bg-card rounded-2xl w-full max-w-md card-shadow p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-primary" />
                {accessTarget.auth_user_id ? 'Изменить email и пароль' : 'Выдать доступ на платформу'}
              </h2>
              <button onClick={() => setAccessTarget(null)} className="p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>
            <div className="mb-4 p-3 rounded-xl bg-muted/30 border border-border">
              <div className="text-sm font-medium text-foreground">{accessTarget.full_name}</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {accessTarget.position || '—'}{accessTarget.tab_number ? ` · таб. ${accessTarget.tab_number}` : ''}
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Email *</label>
                <Input type="email" value={accessEmail} onChange={e => setAccessEmail(e.target.value)} className="rounded-xl" placeholder="user@example.com" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">
                  {accessTarget.auth_user_id ? 'Новый пароль *' : 'Пароль *'}
                </label>
                <div className="relative">
                  <Input type={accessShowPw ? 'text' : 'password'} value={accessPassword}
                    onChange={e => setAccessPassword(e.target.value)}
                    className="rounded-xl pr-10" placeholder="Минимум 6 символов" />
                  <button type="button" onClick={() => setAccessShowPw(!accessShowPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {accessShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Пользователь войдёт по этим данным и увидит только раздел «Личное дело» со своей информацией.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <Button variant="outline" onClick={() => setAccessTarget(null)} className="rounded-xl">Отмена</Button>
              <Button onClick={issueAccess} className="rounded-xl gap-2" disabled={accessSaving}>
                <Check className="w-4 h-4" /> {accessSaving ? 'Сохранение...' : (accessTarget.auth_user_id ? 'Сохранить' : 'Выдать доступ')}
              </Button>
            </div>
          </div>
        </div>
      )}



      {/* User Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-card rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto card-shadow p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-foreground">
                {form.id ? 'Редактировать пользователя' : 'Новый пользователь'}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>

            {/* Basic fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Имя *</label>
                <Input value={form.firstName} onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))} className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Фамилия *</label>
                <Input value={form.lastName} onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))} className="rounded-xl" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium text-foreground mb-1 block">Email *</label>
                <Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className="rounded-xl" disabled={!!form.id} />
              </div>
              {!form.id && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-foreground mb-1 block">Пароль *</label>
                  <div className="relative">
                    <Input type={showPw ? 'text' : 'password'} value={form.password}
                      onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                      className="rounded-xl pr-10" placeholder="Минимум 6 символов" />
                    <button type="button" onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Должность</label>
                <Input value={form.position} onChange={e => setForm(p => ({ ...p, position: e.target.value }))} className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Департамент</label>
                <Input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} className="rounded-xl" />
              </div>
            </div>

            {/* Role section */}
            <div className="mt-6 rounded-2xl border border-border bg-muted/20 p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-foreground">Роль и доступ</h3>
              </div>

              {/* Custom role selector */}
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Шаблон роли</label>
                <div className="flex gap-2 flex-wrap">
                  <select
                    value={form.customRoleId}
                    onChange={e => applyCustomRole(e.target.value)}
                    className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border border-input bg-background text-sm"
                  >
                    <option value="">— Без шаблона (базовая роль) —</option>
                    {customRoles.map(r => (
                      <option key={r.id} value={r.id}>{r.name} · {ROLE_LABELS[r.base_role]}</option>
                    ))}
                    <option value="new">+ Создать новую кастомную роль</option>
                  </select>
                </div>

                {form.customRoleId === 'new' && (
                  <div className="mt-3 flex gap-2">
                    <Input
                      placeholder="Название кастомной роли (напр. «Шеф-пилот A320»)"
                      value={form.customRoleName}
                      onChange={e => setForm(p => ({ ...p, customRoleName: e.target.value }))}
                      className="rounded-xl"
                    />
                    <Button type="button" onClick={saveAsNewRole} variant="outline" className="rounded-xl gap-2 shrink-0">
                      <Save className="w-4 h-4" /> В библиотеку
                    </Button>
                  </div>
                )}
              </div>

              {/* Base role tabs */}
              <div>
                <label className="text-xs font-medium text-foreground mb-2 block">Базовая роль (RBAC)</label>
                <div className="flex flex-wrap gap-2">
                  {baseRoles.map(r => (
                    <button key={r} onClick={() => setBaseRole(r)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-medium transition border',
                        form.baseRole === r
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-muted-foreground border-border hover:border-primary/40'
                      )}>
                      {ROLE_LABELS[r]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Permissions matrix */}
              <div>
                <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                  <label className="text-xs font-medium text-foreground">Доступ к модулям</label>
                  <div className="flex gap-1.5 text-[11px]">
                    <button onClick={() => setAllAccess('none')} className="px-2 py-1 rounded-md bg-muted text-muted-foreground hover:bg-muted/70">Очистить</button>
                    <button onClick={() => setAllAccess('view')} className="px-2 py-1 rounded-md bg-info/10 text-info hover:bg-info/20">Все: Просмотр</button>
                    <button onClick={() => setAllAccess('full')} className="px-2 py-1 rounded-md bg-success/10 text-success hover:bg-success/20">Все: Полный</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_MODULES.map(m => {
                    const lvl: AccessLevel = form.permissions[m.id] || 'none';
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => cycleAccess(m.id)}
                        className={cn(
                          'flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-sm transition text-left',
                          LEVEL_COLORS[lvl]
                        )}
                        title="Клик переключает: Нет → Просмотр → Полный"
                      >
                        <span className="text-foreground font-medium">{m.label}</span>
                        <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-semibold')}>
                          {LEVEL_LABEL[lvl]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground mt-2">
                  Клик по модулю переключает: <b>Нет → Просмотр → Полный</b>
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-xl">Отмена</Button>
              <Button onClick={handleSave} className="rounded-xl gap-2" disabled={saving}>
                <Check className="w-4 h-4" /> {saving ? 'Сохранение...' : 'Сохранить'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Library Modal */}
      {showLibrary && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowLibrary(false)}>
          <div className="bg-card rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto card-shadow p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Library className="w-5 h-5" /> Библиотека ролей
              </h2>
              <button onClick={() => setShowLibrary(false)} className="p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>

            {customRoles.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                Пока нет сохранённых ролей.<br />
                Создайте кастомную роль при добавлении пользователя.
              </div>
            ) : (
              <div className="space-y-2">
                {customRoles.map(r => {
                  const granted = Object.values(r.permissions).filter(v => v !== 'none').length;
                  return (
                    <div key={r.id} className="rounded-xl border border-border p-3 flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-foreground">{r.name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Базовая: <b>{ROLE_LABELS[r.base_role]}</b> · Доступ к {granted} модулям
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {ALL_MODULES.filter(m => r.permissions[m.id] && r.permissions[m.id] !== 'none').slice(0, 6).map(m => (
                            <span key={m.id} className={cn('text-[10px] px-1.5 py-0.5 rounded border', LEVEL_COLORS[r.permissions[m.id] as AccessLevel])}>
                              {m.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button onClick={() => deleteCustomRole(r.id)}
                        className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
