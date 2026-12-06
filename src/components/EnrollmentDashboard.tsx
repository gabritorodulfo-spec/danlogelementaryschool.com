import { FormEvent, Fragment, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  BookOpen,
  Building2,
  Check,
  GraduationCap,
  Lock,
  Minus,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AcademicYear,
  DivisionFilter,
  FACULTY_BY_DEPARTMENT,
  GradeEnrollmentRow,
  SchoolDivision,
} from '../data/schoolData';
import type { StaffEmploymentStatus, StaffMemberRecord } from '../types/schoolConfig';

const TEACHER_GRADE_OPTIONS = [
  { id: 'k', label: 'Kindergarten · Primary Division' },
  { id: 'g1', label: 'Grade 1 · Primary Division' },
  { id: 'g2', label: 'Grade 2 · Primary Division' },
  { id: 'g3', label: 'Grade 3 · Primary Division' },
  { id: 'g4', label: 'Grade 4 · Intermediate Division' },
  { id: 'g5', label: 'Grade 5 · Intermediate Division' },
  { id: 'g6', label: 'Grade 6 · Intermediate Division' },
  { id: 'all', label: 'All Grades (K–6)' },
];

const CUSTOM_DEPARTMENT_VALUE = '__custom__';

type SortOption = 'grade' | 'enrollment' | 'teachers' | 'capacity' | 'fillRate' | 'ratio' | 'sections';

const DIVISION_TABS: DivisionFilter[] = [
  'All Grades',
  'Primary (K–3)',
  'Intermediate (4–6)',
];

const DEPARTMENT_SWATCHES = [
  'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]',
  'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
];

interface EnrollmentDashboardProps {
  enrollmentByYear: Record<AcademicYear, GradeEnrollmentRow[]>;
  staffRecords?: StaffMemberRecord[];
  defaultYear: AcademicYear;
  accentColor: string;
  canEdit: boolean;
  viewerRoleLabel?: string;
  onOpenAo2Portal?: () => void;
  onUpdateEnrollment: (
    year: AcademicYear,
    gradeId: string,
    field: 'enrolledStudents' | 'teachers',
    nextValue: number
  ) => Promise<void>;
  onCreateEnrollmentRow?: (payload: {
    year: AcademicYear;
    gradeLabel: string;
    division: SchoolDivision;
    enrolledStudents: number;
    capacity: number;
    teachers: number;
    sections: number;
    facultyLead: string;
    curriculumFocus: string;
    assignedTeacherIds?: string[];
  }) => Promise<{ ok: boolean; error?: string }>;
  onEditEnrollmentRow?: (
    year: AcademicYear,
    gradeId: string,
    payload: {
      gradeLabel: string;
      division: SchoolDivision;
      enrolledStudents: number;
      capacity: number;
      teachers: number;
      sections: number;
      facultyLead: string;
      curriculumFocus: string;
      assignedTeacherIds?: string[];
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteEnrollmentRow?: (
    year: AcademicYear,
    gradeId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onAddStaff?: (
    payload: Omit<StaffMemberRecord, 'id' | 'updatedAt'> & {
      createPortalLogin?: boolean;
      initialPassword?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateStaff?: (
    id: string,
    patch: Partial<Omit<StaffMemberRecord, 'id' | 'updatedAt'>> & { newPassword?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteStaff?: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

export function EnrollmentDashboard({
  enrollmentByYear,
  staffRecords = [],
  defaultYear,
  accentColor,
  canEdit,
  viewerRoleLabel,
  onOpenAo2Portal,
  onUpdateEnrollment,
  onCreateEnrollmentRow,
  onEditEnrollmentRow,
  onDeleteEnrollmentRow,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
}: EnrollmentDashboardProps) {
  const [academicYear, setAcademicYear] = useState<AcademicYear>(defaultYear);
  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>('All Grades');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('grade');
  const [hoveredGradeId, setHoveredGradeId] = useState<string | null>(null);
  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);

  // AO-II Teachers by Department CRUD state
  const [showAddTeacherForm, setShowAddTeacherForm] = useState(false);
  const [addDeptChoice, setAddDeptChoice] = useState('');
  const [addCustomDept, setAddCustomDept] = useState('');
  const [addFullName, setAddFullName] = useState('');
  const [addTitle, setAddTitle] = useState('Elementary Teacher');
  const [addGradeId, setAddGradeId] = useState('g1');
  const [addEmploymentStatus, setAddEmploymentStatus] =
    useState<StaffEmploymentStatus>('Regular / Permanent');
  const [addRoom, setAddRoom] = useState('Building 1 · Classroom');
  const [addEmail, setAddEmail] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addCreateLogin, setAddCreateLogin] = useState(false);
  const [addUsername, setAddUsername] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [isSavingTeacher, setIsSavingTeacher] = useState(false);

  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editDeptChoice, setEditDeptChoice] = useState('');
  const [editCustomDept, setEditCustomDept] = useState('');
  const [editTeacherDraft, setEditTeacherDraft] = useState<{
    fullName: string;
    title: string;
    assignedGradeId: string;
    assignedGradeLabel: string;
    employmentStatus: StaffEmploymentStatus;
    room: string;
    email: string;
    phone: string;
    portalUsername: string;
    newPassword: string;
  }>({
    fullName: '',
    title: '',
    assignedGradeId: 'g1',
    assignedGradeLabel: 'Grade 1 · Primary Division',
    employmentStatus: 'Regular / Permanent',
    room: '',
    email: '',
    phone: '',
    portalUsername: '',
    newPassword: '',
  });
  const [confirmDeleteTeacherId, setConfirmDeleteTeacherId] = useState<string | null>(null);
  const [deptFeedback, setDeptFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  // AO-II Grade-Level Enrollment & Teacher Roster CRUD state
  const [showAddRosterForm, setShowAddRosterForm] = useState(false);
  const [newRosterGradeLabel, setNewRosterGradeLabel] = useState('');
  const [newRosterDivision, setNewRosterDivision] = useState<SchoolDivision>('Primary (K–3)');
  const [newRosterSections, setNewRosterSections] = useState('2');
  const [newRosterEnrolled, setNewRosterEnrolled] = useState('45');
  const [newRosterCapacity, setNewRosterCapacity] = useState('60');
  const [newRosterTeachers, setNewRosterTeachers] = useState('1');
  const [newRosterLead, setNewRosterLead] = useState('');
  const [newRosterFocus, setNewRosterFocus] = useState('');
  const [newRosterTeacherIds, setNewRosterTeacherIds] = useState<string[]>([]);
  const [isSavingRoster, setIsSavingRoster] = useState(false);

  const [editingRosterId, setEditingRosterId] = useState<string | null>(null);
  const [editRosterDraft, setEditRosterDraft] = useState<{
    gradeLabel: string;
    division: SchoolDivision;
    sections: string;
    enrolledStudents: string;
    capacity: string;
    teachers: string;
    facultyLead: string;
    curriculumFocus: string;
    assignedTeacherIds: string[];
  }>({
    gradeLabel: '',
    division: 'Primary (K–3)',
    sections: '1',
    enrolledStudents: '0',
    capacity: '40',
    teachers: '1',
    facultyLead: '',
    curriculumFocus: '',
    assignedTeacherIds: [],
  });
  const [confirmDeleteRosterId, setConfirmDeleteRosterId] = useState<string | null>(null);
  const [rosterFeedback, setRosterFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setAcademicYear(defaultYear);
  }, [defaultYear]);

  const activeTeachers = useMemo(
    () => staffRecords.filter((s) => s.role === 'Teacher'),
    [staffRecords]
  );

  const hasLiveDirectory = staffRecords.length > 0;

  const currentYearRows = useMemo(() => {
    const baseRows = enrollmentByYear[academicYear] ?? [];
    return baseRows.map((row) => {
      const gradeTeachers = activeTeachers.filter(
        (s) =>
          s.assignedGradeId === row.id ||
          s.assignedGradeLabel.toLowerCase().startsWith(row.gradeLabel.toLowerCase())
      );
      if (!hasLiveDirectory || gradeTeachers.length === 0) {
        return {
          ...row,
          assignedTeachers: gradeTeachers,
        };
      }
      const leadMatch = gradeTeachers.find((t) => t.fullName === row.facultyLead);
      const orderedTeachers = leadMatch
        ? [leadMatch, ...gradeTeachers.filter((t) => t.id !== leadMatch.id)]
        : gradeTeachers;
      return {
        ...row,
        teachers: orderedTeachers.length,
        facultyLead: orderedTeachers[0]?.fullName ?? (row.facultyLead || 'Unassigned'),
        assignedTeachers: orderedTeachers,
      };
    });
  }, [enrollmentByYear, academicYear, activeTeachers, hasLiveDirectory]);

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = currentYearRows.filter((row) => {
      const matchesDivision =
        divisionFilter === 'All Grades' || row.division === divisionFilter;
      const matchesDepartment =
        !selectedDepartment ||
        !hasLiveDirectory ||
        row.assignedTeachers.some(
          (t) => (t.department || 'General Faculty').trim() === selectedDepartment
        );
      const matchesSearch =
        query.length === 0 ||
        row.gradeLabel.toLowerCase().includes(query) ||
        row.facultyLead.toLowerCase().includes(query) ||
        row.curriculumFocus.toLowerCase().includes(query) ||
        row.assignedTeachers.some(
          (t) =>
            t.fullName.toLowerCase().includes(query) ||
            t.title.toLowerCase().includes(query) ||
            t.department.toLowerCase().includes(query)
        );
      return matchesDivision && matchesDepartment && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'enrollment') return b.enrolledStudents - a.enrolledStudents;
      if (sortBy === 'teachers') return b.teachers - a.teachers;
      if (sortBy === 'capacity') return b.capacity - a.capacity;
      if (sortBy === 'sections') return b.sections - a.sections;
      if (sortBy === 'fillRate') {
        const fillA = a.capacity > 0 ? a.enrolledStudents / a.capacity : 0;
        const fillB = b.capacity > 0 ? b.enrolledStudents / b.capacity : 0;
        return fillB - fillA;
      }
      if (sortBy === 'ratio') {
        const rA = a.teachers > 0 ? a.enrolledStudents / a.teachers : 0;
        const rB = b.teachers > 0 ? b.enrolledStudents / b.teachers : 0;
        return rB - rA;
      }
      return a.gradeOrder - b.gradeOrder;
    });
  }, [
    currentYearRows,
    divisionFilter,
    selectedDepartment,
    hasLiveDirectory,
    searchQuery,
    sortBy,
  ]);

  const totals = useMemo(() => {
    const totalStudents = filteredRows.reduce((sum, r) => sum + r.enrolledStudents, 0);
    const totalCapacity = filteredRows.reduce((sum, r) => sum + r.capacity, 0);
    const totalTeachers = filteredRows.reduce((sum, r) => sum + r.teachers, 0);
    const totalSections = filteredRows.reduce((sum, r) => sum + r.sections, 0);
    const ratio = totalTeachers > 0 ? (totalStudents / totalTeachers).toFixed(1) : '0.0';
    const fillPct = totalCapacity > 0 ? Math.round((totalStudents / totalCapacity) * 100) : 0;

    return {
      totalStudents,
      totalCapacity,
      totalTeachers,
      totalSections,
      ratio,
      fillPct,
    };
  }, [filteredRows]);

  const departmentBreakdown = useMemo(() => {
    if (!hasLiveDirectory) {
      return FACULTY_BY_DEPARTMENT[academicYear].map((d) => ({
        department: d.department,
        divisionScope: d.divisionScope,
        teachers: d.teachers,
        metaLabel: `${d.advancedDegreesPct} Adv. Degrees`,
        members: [] as StaffMemberRecord[],
      }));
    }

    const groups = new Map<string, StaffMemberRecord[]>();
    for (const teacher of activeTeachers) {
      const deptName = (teacher.department || 'General Faculty').trim();
      const existing = groups.get(deptName) ?? [];
      existing.push(teacher);
      groups.set(deptName, existing);
    }

    const primaryIds = new Set(['k', 'g1', 'g2', 'g3']);
    const intermediateIds = new Set(['g4', 'g5', 'g6']);

    return Array.from(groups.entries()).map(([department, members]) => {
      const hasPrimary = members.some((m) => primaryIds.has(m.assignedGradeId));
      const hasIntermediate = members.some((m) => intermediateIds.has(m.assignedGradeId));
      const divisionScope =
        hasPrimary && hasIntermediate
          ? 'Grades K–6'
          : hasPrimary
            ? 'Primary (K–3)'
            : hasIntermediate
              ? 'Intermediate (4–6)'
              : 'All Grades';
      const regularCount = members.filter(
        (m) => m.employmentStatus === 'Regular / Permanent'
      ).length;
      return {
        department,
        divisionScope,
        teachers: members.length,
        metaLabel: `${regularCount}/${members.length} Regular / Permanent`,
        members,
      };
    });
  }, [hasLiveDirectory, academicYear, activeTeachers]);

  const existingDepartments = useMemo(() => {
    const names = departmentBreakdown.map((d) => d.department).filter(Boolean);
    return Array.from(new Set(names));
  }, [departmentBreakdown]);

  const selectedDepartmentGroup = useMemo(
    () => departmentBreakdown.find((d) => d.department === selectedDepartment) ?? null,
    [departmentBreakdown, selectedDepartment]
  );

  useEffect(() => {
    if (
      selectedDepartment &&
      hasLiveDirectory &&
      !departmentBreakdown.some((d) => d.department === selectedDepartment)
    ) {
      setSelectedDepartment(null);
      setEditingTeacherId(null);
      setConfirmDeleteTeacherId(null);
    }
  }, [selectedDepartment, hasLiveDirectory, departmentBreakdown]);

  const handleDelta = (
    row: GradeEnrollmentRow,
    field: 'enrolledStudents' | 'teachers',
    delta: number
  ) => {
    if (!canEdit) return;
    if (field === 'enrolledStudents') {
      const next = Math.max(0, Math.min(row.capacity + 10, row.enrolledStudents + delta));
      void onUpdateEnrollment(academicYear, row.id, field, next);
    } else {
      const next = Math.max(1, Math.min(25, row.teachers + delta));
      void onUpdateEnrollment(academicYear, row.id, field, next);
    }
  };

  const cycleDivision = () => {
    setSelectedDepartment(null);
    setDivisionFilter((prev) => {
      const idx = DIVISION_TABS.indexOf(prev);
      return DIVISION_TABS[(idx + 1) % DIVISION_TABS.length];
    });
  };

  const handleDepartmentClick = (deptName: string, scope: string) => {
    setEditingTeacherId(null);
    setConfirmDeleteTeacherId(null);
    if (selectedDepartment === deptName) {
      setSelectedDepartment(null);
      setDivisionFilter('All Grades');
      return;
    }
    setSelectedDepartment(deptName);
    if (hasLiveDirectory) {
      setDivisionFilter('All Grades');
      return;
    }
    const lower = scope.toLowerCase();
    if (lower.includes('primary') || lower.includes('k–3') || lower.includes('k-3')) {
      setDivisionFilter('Primary (K–3)');
    } else if (lower.includes('intermediate') || lower.includes('4–6') || lower.includes('4-6')) {
      setDivisionFilter('Intermediate (4–6)');
    } else {
      setDivisionFilter('All Grades');
    }
  };

  const openAddTeacherForm = (presetDepartment?: string) => {
    const initialDept =
      presetDepartment && existingDepartments.includes(presetDepartment)
        ? presetDepartment
        : existingDepartments[0] ?? CUSTOM_DEPARTMENT_VALUE;
    setAddDeptChoice(initialDept);
    setAddCustomDept(presetDepartment && initialDept === CUSTOM_DEPARTMENT_VALUE ? presetDepartment : '');
    setAddFullName('');
    setAddTitle('Elementary Teacher');
    setAddGradeId('g1');
    setAddEmploymentStatus('Regular / Permanent');
    setAddRoom('Building 1 · Classroom');
    setAddEmail('');
    setAddPhone('');
    setAddCreateLogin(false);
    setAddUsername('');
    setAddPassword('');
    setDeptFeedback(null);
    setShowAddTeacherForm(true);
  };

  const handleCreateTeacherSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !onAddStaff) return;

    const resolvedDepartment = (
      addDeptChoice === CUSTOM_DEPARTMENT_VALUE ? addCustomDept : addDeptChoice
    ).trim();
    if (resolvedDepartment.length < 2) {
      setDeptFeedback({
        kind: 'error',
        message: 'Select an existing department or enter a department name (at least 2 characters).',
      });
      return;
    }

    const gradeOpt = TEACHER_GRADE_OPTIONS.find((g) => g.id === addGradeId);
    setIsSavingTeacher(true);
    setDeptFeedback(null);
    const res = await onAddStaff({
      fullName: addFullName.trim(),
      role: 'Teacher',
      title: addTitle.trim() || 'Elementary Teacher',
      department: resolvedDepartment,
      assignedGradeId: addGradeId,
      assignedGradeLabel: gradeOpt?.label ?? 'All Grades (K–6)',
      email: addEmail.trim(),
      phone: addPhone.trim(),
      room: addRoom.trim() || 'Main Building',
      officeHours: 'Mon–Fri · 3:00 p.m. – 4:00 p.m.',
      employmentStatus: addEmploymentStatus,
      portalUsername: addCreateLogin && addUsername.trim() ? addUsername.trim() : undefined,
      createPortalLogin: addCreateLogin && Boolean(addUsername.trim()),
      initialPassword: addCreateLogin && addPassword.trim() ? addPassword.trim() : undefined,
    });
    setIsSavingTeacher(false);

    if (!res.ok) {
      setDeptFeedback({ kind: 'error', message: res.error || 'Could not add teacher.' });
      return;
    }

    setShowAddTeacherForm(false);
    setSelectedDepartment(resolvedDepartment);
    setDeptFeedback({
      kind: 'success',
      message: `Added ${addFullName.trim()} to ${resolvedDepartment}.`,
    });
  };

  const handleStartEditTeacher = (teacher: StaffMemberRecord) => {
    const deptName = (teacher.department || 'General Faculty').trim();
    const matchesExisting = existingDepartments.includes(deptName);
    setEditingTeacherId(teacher.id);
    setConfirmDeleteTeacherId(null);
    setDeptFeedback(null);
    setEditDeptChoice(matchesExisting ? deptName : CUSTOM_DEPARTMENT_VALUE);
    setEditCustomDept(matchesExisting ? '' : deptName);
    setEditTeacherDraft({
      fullName: teacher.fullName,
      title: teacher.title,
      assignedGradeId: teacher.assignedGradeId,
      assignedGradeLabel: teacher.assignedGradeLabel,
      employmentStatus: teacher.employmentStatus,
      room: teacher.room,
      email: teacher.email,
      phone: teacher.phone,
      portalUsername: teacher.portalUsername ?? '',
      newPassword: '',
    });
  };

  const handleSaveTeacherEdit = async (teacherId: string) => {
    if (!canEdit || !onUpdateStaff) return;
    const resolvedDepartment = (
      editDeptChoice === CUSTOM_DEPARTMENT_VALUE ? editCustomDept : editDeptChoice
    ).trim();
    if (resolvedDepartment.length < 2) {
      setDeptFeedback({
        kind: 'error',
        message: 'Department name must be at least 2 characters.',
      });
      return;
    }

    setIsSavingTeacher(true);
    setDeptFeedback(null);
    const res = await onUpdateStaff(teacherId, {
      fullName: editTeacherDraft.fullName.trim(),
      role: 'Teacher',
      title: editTeacherDraft.title.trim() || 'Elementary Teacher',
      department: resolvedDepartment,
      assignedGradeId: editTeacherDraft.assignedGradeId,
      assignedGradeLabel: editTeacherDraft.assignedGradeLabel,
      employmentStatus: editTeacherDraft.employmentStatus,
      room: editTeacherDraft.room.trim() || 'Main Building',
      email: editTeacherDraft.email.trim(),
      phone: editTeacherDraft.phone.trim(),
      portalUsername: editTeacherDraft.portalUsername.trim() || undefined,
      newPassword: editTeacherDraft.newPassword.trim() || undefined,
    });
    setIsSavingTeacher(false);

    if (!res.ok) {
      setDeptFeedback({ kind: 'error', message: res.error || 'Could not update teacher.' });
      return;
    }

    setEditingTeacherId(null);
    setSelectedDepartment(resolvedDepartment);
    setDeptFeedback({
      kind: 'success',
      message: `Updated ${editTeacherDraft.fullName.trim()} (${resolvedDepartment}).`,
    });
  };

  const handleConfirmDeleteTeacher = async (teacher: StaffMemberRecord) => {
    if (!canEdit || !onDeleteStaff) return;
    setIsSavingTeacher(true);
    setDeptFeedback(null);
    const res = await onDeleteStaff(teacher.id);
    setIsSavingTeacher(false);
    setConfirmDeleteTeacherId(null);

    if (!res.ok) {
      setDeptFeedback({ kind: 'error', message: res.error || 'Could not delete teacher.' });
      return;
    }
    if (editingTeacherId === teacher.id) {
      setEditingTeacherId(null);
    }
    setDeptFeedback({
      kind: 'success',
      message: `Removed ${teacher.fullName} from ${teacher.department}.`,
    });
  };

  return (
    <section
      id="dashboard"
      className="relative overflow-hidden py-12 lg:py-16 bg-transparent border-b border-[#D2DFD7]"
    >
      <div className="relative z-10 max-w-[1200px] mx-auto px-6 space-y-8">
        {/* Campus Backdrop Dashboard Header Card */}
        <div className="relative rounded-2xl overflow-hidden border border-[#1E4D3B]/40 shadow-sm">
          <div className="absolute inset-0 pointer-events-none select-none" aria-hidden="true">
            <img
              src="/src/assets/images/dashboard_campus_backdrop_1794821642444.jpg"
              alt=""
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09231A]/94 via-[#0E3326]/88 to-[#123344]/84" />
          </div>

          <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[#A7F3D0]">
                Enrollment &amp; Faculty Dashboard · Danlog Elementary School
              </p>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-white">
                Students enrolled per grade level and teaching faculty distribution.
              </h2>
              <p className="text-sm md:text-base text-[#D7E9E0]">
                Click any summary card, department, or table row to inspect Kindergarten through
                Grade 6 class sizes and seat capacities.
              </p>
            </div>

            <div
              role="group"
              aria-label="Academic year"
              className="inline-flex items-center p-1 bg-white/12 backdrop-blur-sm rounded-xl border border-white/25 shrink-0 self-start lg:self-auto"
            >
              {(['2026-2027'] as AcademicYear[]).map((year) => {
                const active = academicYear === year;
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => setAcademicYear(year)}
                    aria-pressed={active}
                    className={`px-3.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#0B291E] shadow-xs'
                        : 'text-[#E2F3EA] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {year}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4 Interactive Color-Coded Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() =>
              setSortBy((prev) => (prev === 'enrollment' ? 'grade' : 'enrollment'))
            }
            aria-pressed={sortBy === 'enrollment'}
            className={`text-left bg-gradient-to-br from-white to-[#ECFDF5] rounded-xl border overflow-hidden shadow-xs transition-all cursor-pointer ${
              sortBy === 'enrollment'
                ? 'border-[#15803D] ring-2 ring-[#15803D]/25'
                : 'border-[#BBF7D0] hover:border-[#15803D]'
            }`}
          >
            <div className="h-1 w-full bg-[#15803D]" />
            <div className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14532D]">Students Enrolled</span>
                <span className="w-7 h-7 rounded-lg bg-[#DCFCE7] text-[#15803D] inline-flex items-center justify-center">
                  <Users className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl font-semibold text-[#0B291E] tabular-nums">
                  {totals.totalStudents}
                </span>
                <span className="text-xs font-mono tabular-nums font-semibold text-[#15803D]">
                  {totals.fillPct}% of {totals.totalCapacity} seats
                </span>
              </div>
              <div className="text-[11px] font-medium text-[#15803D]">
                {sortBy === 'enrollment' ? 'Sorted by enrollment ↓' : 'Click to sort by enrollment'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setSortBy((prev) => (prev === 'teachers' ? 'grade' : 'teachers'))
            }
            aria-pressed={sortBy === 'teachers'}
            className={`text-left bg-gradient-to-br from-white to-[#EFF6FF] rounded-xl border overflow-hidden shadow-xs transition-all cursor-pointer ${
              sortBy === 'teachers'
                ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/25'
                : 'border-[#BFDBFE] hover:border-[#1D4ED8]'
            }`}
          >
            <div className="h-1 w-full bg-[#1D4ED8]" />
            <div className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E3A8A]">Instructional Teachers</span>
                <span className="w-7 h-7 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] inline-flex items-center justify-center">
                  <GraduationCap className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl font-semibold text-[#172554] tabular-nums">
                  {totals.totalTeachers}
                </span>
                <span className="text-xs font-medium text-[#1D4ED8]">Full-Time Faculty</span>
              </div>
              <div className="text-[11px] font-medium text-[#1D4ED8]">
                {sortBy === 'teachers' ? 'Sorted by teachers ↓' : 'Click to sort by faculty'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'ratio' ? 'grade' : 'ratio'))}
            aria-pressed={sortBy === 'ratio'}
            className={`text-left bg-gradient-to-br from-white to-[#FFFBEB] rounded-xl border overflow-hidden shadow-xs transition-all cursor-pointer ${
              sortBy === 'ratio'
                ? 'border-[#D97706] ring-2 ring-[#D97706]/25'
                : 'border-[#FDE68A] hover:border-[#D97706]'
            }`}
          >
            <div className="h-1 w-full bg-[#D97706]" />
            <div className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#78350F]">Student-to-Teacher Ratio</span>
                <span className="w-7 h-7 rounded-lg bg-[#FEF3C7] text-[#B45309] inline-flex items-center justify-center">
                  <BookOpen className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl font-semibold text-[#451A03] tabular-nums">
                  {totals.ratio} : 1
                </span>
                <span className="text-xs font-medium text-[#B45309]">Filtered Cohort</span>
              </div>
              <div className="text-[11px] font-medium text-[#B45309]">
                {sortBy === 'ratio' ? 'Sorted by ratio ↓' : 'Click to rank class ratios'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={cycleDivision}
            className={`text-left bg-gradient-to-br from-white to-[#F0FDFA] rounded-xl border overflow-hidden shadow-xs transition-all cursor-pointer ${
              divisionFilter !== 'All Grades'
                ? 'border-[#0F766E] ring-2 ring-[#0F766E]/25'
                : 'border-[#99F6E4] hover:border-[#0F766E]'
            }`}
          >
            <div className="h-1 w-full bg-[#0F766E]" />
            <div className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#134E4A]">Active Grade Sections</span>
                <span className="w-7 h-7 rounded-lg bg-[#CCFBF1] text-[#0F766E] inline-flex items-center justify-center">
                  <Building2 className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl font-semibold text-[#042F2E] tabular-nums">
                  {totals.totalSections}
                </span>
                <span className="text-xs font-mono tabular-nums font-medium text-[#0F766E]">
                  {filteredRows.length} Grade Levels
                </span>
              </div>
              <div className="text-[11px] font-medium text-[#0F766E]">
                Division: {divisionFilter} (click to cycle)
              </div>
            </div>
          </button>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="bg-white/95 backdrop-blur-xs rounded-xl border border-[#D2DFD7] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div
            role="group"
            aria-label="Filter by school division"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EAF2ED] rounded-lg border border-[#D2DFD7]"
          >
            {DIVISION_TABS.map((tab) => {
              const active = divisionFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setDivisionFilter(tab);
                    setSelectedDepartment(null);
                  }}
                  aria-pressed={active}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0F3D2E] text-white shadow-xs'
                      : 'text-[#3F4A44] hover:text-[#111315] hover:bg-white/60'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#4B5B53] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search grade or advisor..."
                aria-label="Search grade level or faculty advisor"
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-xs rounded-lg border border-[#CFDCD4] bg-[#F5F9F6] text-[#111315] placeholder:text-[#73847B] focus:outline-none focus:bg-white focus:border-[#0F3D2E]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort grade levels"
              className="px-3 py-2 text-xs rounded-lg border border-[#CFDCD4] bg-[#F5F9F6] text-[#111315] font-medium focus:outline-none focus:bg-white focus:border-[#0F3D2E]"
            >
              <option value="grade">Sort: Kindergarten → Grade 6</option>
              <option value="enrollment">Sort: Highest Enrollment</option>
              <option value="teachers">Sort: Most Teachers</option>
              <option value="fillRate">Sort: Highest Fill Rate</option>
              <option value="capacity">Sort: Seat Capacity</option>
              <option value="ratio">Sort: Pupil-Teacher Ratio</option>
              <option value="sections">Sort: Most Sections</option>
            </select>
          </div>
        </div>

        {/* Department Faculty Summary & AO-II Teachers by Department Management */}
        <div className="bg-white/95 backdrop-blur-xs rounded-xl border border-[#D2DFD7] overflow-hidden flex flex-col justify-between shadow-xs">
          <div className="px-6 py-4 bg-gradient-to-r from-[#EFF6FF]/90 to-[#F0FDFA]/90 border-b border-[#DCE6E0] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="font-display text-lg font-semibold text-[#111315]">
                Teachers by Department
              </h3>
              <p className="text-xs text-[#525866]">
                {canEdit
                  ? 'AO-II Edit Mode active — click any department to inspect, edit, or delete teachers, or add a teacher to a department.'
                  : 'Click a department to scope the dashboard to its grade division and inspect assigned faculty.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {selectedDepartment && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDepartment(null);
                    setDivisionFilter('All Grades');
                    setEditingTeacherId(null);
                    setConfirmDeleteTeacherId(null);
                  }}
                  className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
              {canEdit && onAddStaff ? (
                <button
                  type="button"
                  onClick={() =>
                    showAddTeacherForm
                      ? setShowAddTeacherForm(false)
                      : openAddTeacherForm(selectedDepartment ?? undefined)
                  }
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer hover:opacity-95 whitespace-nowrap shrink-0"
                >
                  {showAddTeacherForm ? (
                    <X className="w-3.5 h-3.5" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>{showAddTeacherForm ? 'Close Add Form' : 'Add Teacher'}</span>
                </button>
              ) : (
                onOpenAo2Portal && (
                  <button
                    type="button"
                    onClick={onOpenAo2Portal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg border border-[#CBD8D0] bg-white text-[#0F3D2E] hover:bg-[#ECFDF5] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Lock className="w-3 h-3" />
                    <span>AO-II Sign In to Edit</span>
                  </button>
                )
              )}
            </div>
          </div>

          {deptFeedback && (
            <div
              role={deptFeedback.kind === 'error' ? 'alert' : 'status'}
              className={`mx-5 mt-4 px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
                deptFeedback.kind === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
              }`}
            >
              <span>{deptFeedback.message}</span>
              <button
                type="button"
                onClick={() => setDeptFeedback(null)}
                aria-label="Dismiss message"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {canEdit && showAddTeacherForm && (
            <form
              onSubmit={handleCreateTeacherSubmit}
              className="mx-5 mt-4 p-5 rounded-xl border border-[#A7F3D0] bg-[#F7FCF9] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-[#111315]">
                    Add Teacher by Department
                  </h4>
                  <p className="text-[11px] text-[#525866]">
                    Assign the teacher to an existing department or create a new department name.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddTeacherForm(false)}
                  className="text-xs font-medium text-[#525866] hover:text-[#111315] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={addFullName}
                    onChange={(e) => setAddFullName(e.target.value)}
                    placeholder="e.g., Elena R. Mercado, LPT"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Department *
                  </label>
                  <select
                    value={addDeptChoice}
                    onChange={(e) => setAddDeptChoice(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  >
                    {existingDepartments.map((deptName) => (
                      <option key={deptName} value={deptName}>
                        {deptName}
                      </option>
                    ))}
                    <option value={CUSTOM_DEPARTMENT_VALUE}>+ New / Custom Department...</option>
                  </select>
                </div>

                {addDeptChoice === CUSTOM_DEPARTMENT_VALUE && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                      New Department Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={addCustomDept}
                      onChange={(e) => setAddCustomDept(e.target.value)}
                      placeholder="e.g., Mathematics & Numeracy"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Grade Assignment *
                  </label>
                  <select
                    value={addGradeId}
                    onChange={(e) => setAddGradeId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  >
                    {TEACHER_GRADE_OPTIONS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Position / Title
                  </label>
                  <input
                    type="text"
                    value={addTitle}
                    onChange={(e) => setAddTitle(e.target.value)}
                    placeholder="e.g., Teacher I · Grade 1 Adviser"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Employment Status
                  </label>
                  <select
                    value={addEmploymentStatus}
                    onChange={(e) =>
                      setAddEmploymentStatus(e.target.value as StaffEmploymentStatus)
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  >
                    <option value="Regular / Permanent">Regular / Permanent</option>
                    <option value="Contractual">Contractual</option>
                    <option value="Volunteer">Volunteer</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Room / Station
                  </label>
                  <input
                    type="text"
                    value={addRoom}
                    onChange={(e) => setAddRoom(e.target.value)}
                    placeholder="e.g., Building 1 · Room 105"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    placeholder="+63 917 555 0190"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-[#DCE6E0] space-y-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111315] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addCreateLogin}
                    onChange={(e) => setAddCreateLogin(e.target.checked)}
                  />
                  <span>Create Teacher Portal login credentials</span>
                </label>
                {addCreateLogin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                        Portal Username *
                      </label>
                      <input
                        type="text"
                        required={addCreateLogin}
                        value={addUsername}
                        onChange={(e) => setAddUsername(e.target.value)}
                        placeholder="e.g., e.mercado"
                        className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                        Initial Password (min 6 chars)
                      </label>
                      <input
                        type="password"
                        value={addPassword}
                        onChange={(e) => setAddPassword(e.target.value)}
                        placeholder="Default: DanlogFaculty#2026"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTeacherForm(false)}
                  className="px-3.5 py-2 text-xs font-semibold border border-[#DCE0E6] bg-white text-[#525866] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingTeacher}
                  style={{ backgroundColor: accentColor }}
                  className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {isSavingTeacher ? 'Saving...' : 'Save Teacher'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-5">
            {departmentBreakdown.map((dept, index) => {
              const badgeClass =
                DEPARTMENT_SWATCHES[index % DEPARTMENT_SWATCHES.length];
              const active = selectedDepartment === dept.department;
              return (
                <button
                  key={dept.department}
                  type="button"
                  onClick={() => handleDepartmentClick(dept.department, dept.divisionScope)}
                  aria-pressed={active}
                  className={`w-full text-left py-3 px-3.5 rounded-xl border flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#ECFDF5] border-[#15803D]/50 ring-1 ring-[#15803D]/25'
                      : 'bg-[#F9FBFA] border-[#E5ECE8] hover:bg-[#F3F8F5]'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-semibold text-[#111315] truncate">
                      {dept.department}
                    </div>
                    <div className="text-[11px] text-[#525866]">
                      {dept.divisionScope} · {dept.metaLabel}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums shrink-0 px-2.5 py-1 rounded-md border ${badgeClass}`}
                  >
                    {dept.teachers}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Expanded Selected Department Teachers Panel (Live Inspect & AO-II Edit/Delete/Add) */}
          {selectedDepartmentGroup && hasLiveDirectory && (
            <div className="mx-5 mb-5 rounded-xl border border-[#CBE0D3] bg-[#F8FBF9] overflow-hidden">
              <div className="px-4 py-3 bg-[#ECFDF5] border-b border-[#D2DFD7] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#0B291E]">
                    {selectedDepartmentGroup.department}
                  </div>
                  <div className="text-[11px] text-[#3F5348]">
                    {selectedDepartmentGroup.members.length} assigned{' '}
                    {selectedDepartmentGroup.members.length === 1 ? 'teacher' : 'teachers'} ·{' '}
                    {selectedDepartmentGroup.divisionScope}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canEdit && onAddStaff && (
                    <button
                      type="button"
                      onClick={() => openAddTeacherForm(selectedDepartmentGroup.department)}
                      style={{ backgroundColor: accentColor }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-white rounded-lg cursor-pointer hover:opacity-95"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add to Department</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDepartment(null);
                      setEditingTeacherId(null);
                      setConfirmDeleteTeacherId(null);
                    }}
                    className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-[#CBDAD0] bg-white text-[#525866] hover:text-[#111315] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#E4ECE7]">
                {selectedDepartmentGroup.members.map((teacher) => {
                  const isEditing = canEdit && editingTeacherId === teacher.id;
                  const isConfirmingDel = canEdit && confirmDeleteTeacherId === teacher.id;

                  if (isEditing) {
                    return (
                      <div key={teacher.id} className="p-4 bg-white space-y-3">
                        <div className="text-xs font-semibold text-[#0B291E]">
                          Edit Teacher Record
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Full Name *
                            </label>
                            <input
                              type="text"
                              value={editTeacherDraft.fullName}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({ ...p, fullName: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Department *
                            </label>
                            <select
                              value={editDeptChoice}
                              onChange={(e) => setEditDeptChoice(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            >
                              {existingDepartments.map((deptName) => (
                                <option key={deptName} value={deptName}>
                                  {deptName}
                                </option>
                              ))}
                              <option value={CUSTOM_DEPARTMENT_VALUE}>
                                + New / Custom Department...
                              </option>
                            </select>
                          </div>
                          {editDeptChoice === CUSTOM_DEPARTMENT_VALUE && (
                            <div>
                              <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                New Department Name *
                              </label>
                              <input
                                type="text"
                                value={editCustomDept}
                                onChange={(e) => setEditCustomDept(e.target.value)}
                                placeholder="Enter department name"
                                className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                              />
                            </div>
                          )}
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Grade Assignment
                            </label>
                            <select
                              value={editTeacherDraft.assignedGradeId}
                              onChange={(e) => {
                                const g = TEACHER_GRADE_OPTIONS.find(
                                  (opt) => opt.id === e.target.value
                                );
                                setEditTeacherDraft((p) => ({
                                  ...p,
                                  assignedGradeId: e.target.value,
                                  assignedGradeLabel: g?.label ?? p.assignedGradeLabel,
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            >
                              {TEACHER_GRADE_OPTIONS.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Position / Title
                            </label>
                            <input
                              type="text"
                              value={editTeacherDraft.title}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({ ...p, title: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Employment Status
                            </label>
                            <select
                              value={editTeacherDraft.employmentStatus}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({
                                  ...p,
                                  employmentStatus: e.target.value as StaffEmploymentStatus,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            >
                              <option value="Regular / Permanent">Regular / Permanent</option>
                              <option value="Contractual">Contractual</option>
                              <option value="Volunteer">Volunteer</option>
                              <option value="On Leave">On Leave</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Room / Station
                            </label>
                            <input
                              type="text"
                              value={editTeacherDraft.room}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({ ...p, room: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Email
                            </label>
                            <input
                              type="email"
                              value={editTeacherDraft.email}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({ ...p, email: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Phone
                            </label>
                            <input
                              type="text"
                              value={editTeacherDraft.phone}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({ ...p, phone: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Portal Username
                            </label>
                            <input
                              type="text"
                              value={editTeacherDraft.portalUsername}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({
                                  ...p,
                                  portalUsername: e.target.value,
                                }))
                              }
                              placeholder="Optional login username"
                              className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[#CBD5E1] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Reset Password (optional)
                            </label>
                            <input
                              type="password"
                              value={editTeacherDraft.newPassword}
                              onChange={(e) =>
                                setEditTeacherDraft((p) => ({
                                  ...p,
                                  newPassword: e.target.value,
                                }))
                              }
                              placeholder="Leave blank to keep"
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingTeacherId(null)}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold border border-[#DCE0E6] bg-white text-[#525866] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isSavingTeacher}
                            onClick={() => void handleSaveTeacherEdit(teacher.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#047857] text-white hover:bg-[#065F46] cursor-pointer disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isSavingTeacher ? 'Saving...' : 'Save Changes'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={teacher.id}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/80 hover:bg-white transition-colors"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#111315]">
                            {teacher.fullName}
                          </span>
                          <span className="text-[11px] font-medium text-[#15803D]">
                            {teacher.assignedGradeLabel}
                          </span>
                          <span className="text-[11px] text-[#525866]">
                            · {teacher.employmentStatus}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#525866]">
                          {teacher.title} · {teacher.room} · {teacher.email}
                          {teacher.portalUsername ? ` · @${teacher.portalUsername}` : ''}
                        </div>
                      </div>

                      {canEdit && (onUpdateStaff || onDeleteStaff) && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isConfirmingDel ? (
                            <>
                              <button
                                type="button"
                                disabled={isSavingTeacher}
                                onClick={() => void handleConfirmDeleteTeacher(teacher)}
                                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#B91C1C] text-white hover:bg-[#991B1B] cursor-pointer disabled:opacity-60"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteTeacherId(null)}
                                className="px-2 py-1 rounded-md text-[11px] border border-[#DCE0E6] bg-white text-[#525866] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              {onUpdateStaff && (
                                <button
                                  type="button"
                                  onClick={() => handleStartEditTeacher(teacher)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[#DCE0E6] bg-white text-[#111315] hover:bg-[#F1F5F9] cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                              )}
                              {onDeleteStaff && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteTeacherId(teacher.id);
                                    setEditingTeacherId(null);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="px-6 py-3.5 bg-[#0F3828] text-white flex items-center justify-between text-xs font-semibold">
            <span>Total Campus Instructional Faculty</span>
            <span className="font-mono tabular-nums text-[#A7F3D0]">
              {departmentBreakdown.reduce((sum, d) => sum + d.teachers, 0)} Teachers
            </span>
          </div>
        </div>

        {/* Grade-by-Grade Interactive Data Table */}
        <div className="bg-white/95 backdrop-blur-xs rounded-xl border border-[#D2DFD7] overflow-hidden shadow-xs">
          <div className="px-6 py-4 bg-gradient-to-r from-[#F3F8F5] via-white to-[#F0F7FC] border-b border-[#DCE6E0] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#111315]">
                Grade-Level Enrollment &amp; Teacher Roster
              </h3>
              <p className="text-xs text-[#525866]">
                {canEdit
                  ? 'AO-II Edit Mode active — add new grade levels, edit enrollment/capacity/faculty rosters, or delete rows.'
                  : 'Teacher counts and assigned faculty leads are synced live from the Active Faculty & Staff Directory.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {canEdit ? (
                <>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] text-[11px] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{viewerRoleLabel ?? 'AO-II Edit Access'}</span>
                  </span>
                  {onCreateEnrollmentRow && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddRosterForm((p) => !p);
                        setRosterFeedback(null);
                      }}
                      style={{ backgroundColor: accentColor }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg cursor-pointer hover:opacity-95 whitespace-nowrap shrink-0"
                    >
                      {showAddRosterForm ? (
                        <X className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>{showAddRosterForm ? 'Close Form' : 'Add Grade Level'}</span>
                    </button>
                  )}
                </>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D2DFD7] bg-[#F5F9F6] text-[#475569] text-[11px] font-medium">
                    <Lock className="w-3 h-3" />
                    <span>{viewerRoleLabel ?? 'View Only · AO-II Only'}</span>
                  </span>
                  {onOpenAo2Portal && (
                    <button
                      type="button"
                      onClick={onOpenAo2Portal}
                      className="text-[11px] font-semibold underline underline-offset-4 hover:opacity-80 cursor-pointer"
                      style={{ color: accentColor }}
                    >
                      AO-II Sign In
                    </button>
                  )}
                </div>
              )}
              <span className="font-mono text-xs tabular-nums text-[#525866]">
                Showing {filteredRows.length} of {currentYearRows.length} grades
              </span>
            </div>
          </div>

          {rosterFeedback && (
            <div
              role={rosterFeedback.kind === 'error' ? 'alert' : 'status'}
              className={`mx-5 mt-4 px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
                rosterFeedback.kind === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
              }`}
            >
              <span>{rosterFeedback.message}</span>
              <button
                type="button"
                onClick={() => setRosterFeedback(null)}
                aria-label="Dismiss roster message"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {canEdit && showAddRosterForm && onCreateEnrollmentRow && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setIsSavingRoster(true);
                setRosterFeedback(null);
                const selectedTeacherNames = activeTeachers
                  .filter((t) => newRosterTeacherIds.includes(t.id))
                  .map((t) => t.fullName);
                const res = await onCreateEnrollmentRow({
                  year: academicYear,
                  gradeLabel: newRosterGradeLabel.trim(),
                  division: newRosterDivision,
                  enrolledStudents: Number(newRosterEnrolled) || 0,
                  capacity: Number(newRosterCapacity) || 40,
                  teachers:
                    newRosterTeacherIds.length > 0
                      ? newRosterTeacherIds.length
                      : Number(newRosterTeachers) || 1,
                  sections: Number(newRosterSections) || 1,
                  facultyLead:
                    newRosterLead.trim() || selectedTeacherNames[0] || 'Unassigned',
                  curriculumFocus: newRosterFocus.trim(),
                  assignedTeacherIds: newRosterTeacherIds,
                });
                setIsSavingRoster(false);
                if (!res.ok) {
                  setRosterFeedback({
                    kind: 'error',
                    message: res.error || 'Could not add grade-level enrollment row.',
                  });
                  return;
                }
                setNewRosterGradeLabel('');
                setNewRosterLead('');
                setNewRosterFocus('');
                setNewRosterTeacherIds([]);
                setShowAddRosterForm(false);
                setRosterFeedback({
                  kind: 'success',
                  message: `Added "${newRosterGradeLabel.trim()}" to SY ${academicYear} enrollment & teacher roster.`,
                });
              }}
              className="mx-5 mt-4 mb-4 p-5 rounded-xl border border-[#A7F3D0] bg-[#F7FCF9] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-[#111315]">
                    Add Grade-Level Enrollment &amp; Teacher Roster Row
                  </h4>
                  <p className="text-[11px] text-[#525866]">
                    Create a new grade or special section row for SY {academicYear} and assign its
                    adviser / faculty roster.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddRosterForm(false)}
                  className="text-xs font-medium text-[#525866] hover:text-[#111315] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Grade Level Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newRosterGradeLabel}
                    onChange={(e) => setNewRosterGradeLabel(e.target.value)}
                    placeholder="e.g., Grade 1 · Annex or SPED"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Division *
                  </label>
                  <select
                    value={newRosterDivision}
                    onChange={(e) => setNewRosterDivision(e.target.value as SchoolDivision)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  >
                    <option value="Primary (K–3)">Primary (K–3)</option>
                    <option value="Intermediate (4–6)">Intermediate (4–6)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Sections
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={newRosterSections}
                    onChange={(e) => setNewRosterSections(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Students Enrolled
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={350}
                    value={newRosterEnrolled}
                    onChange={(e) => setNewRosterEnrolled(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Seat Capacity
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={newRosterCapacity}
                    onChange={(e) => setNewRosterCapacity(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Teachers Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={
                      newRosterTeacherIds.length > 0
                        ? String(newRosterTeacherIds.length)
                        : newRosterTeachers
                    }
                    disabled={newRosterTeacherIds.length > 0}
                    onChange={(e) => setNewRosterTeachers(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white disabled:bg-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Faculty Lead
                  </label>
                  <input
                    type="text"
                    value={newRosterLead}
                    onChange={(e) => setNewRosterLead(e.target.value)}
                    placeholder="Auto-filled from selected teachers"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                    Curriculum Focus
                  </label>
                  <input
                    type="text"
                    value={newRosterFocus}
                    onChange={(e) => setNewRosterFocus(e.target.value)}
                    placeholder="e.g., Foundational Reading & Math"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-white"
                  />
                </div>
              </div>

              {activeTeachers.length > 0 && (
                <div className="p-3.5 rounded-lg bg-white border border-[#DCE6E0] space-y-2">
                  <div className="text-[11px] font-semibold text-[#111315]">
                    Assign Teachers from Active Faculty Directory (Optional)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                    {activeTeachers.map((teacher) => {
                      const checked = newRosterTeacherIds.includes(teacher.id);
                      return (
                        <label
                          key={teacher.id}
                          className="inline-flex items-center gap-2 text-[11px] text-[#334155] cursor-pointer p-1 rounded hover:bg-[#F8FAFC]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setNewRosterTeacherIds((prev) =>
                                e.target.checked
                                  ? [...prev, teacher.id]
                                  : prev.filter((id) => id !== teacher.id)
                              );
                            }}
                          />
                          <span className="truncate">
                            <strong>{teacher.fullName}</strong> ({teacher.assignedGradeLabel})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRosterForm(false)}
                  className="px-3.5 py-2 text-xs font-semibold border border-[#DCE0E6] bg-white text-[#525866] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingRoster}
                  style={{ backgroundColor: accentColor }}
                  className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {isSavingRoster ? 'Saving...' : 'Add Grade Row'}
                </button>
              </div>
            </form>
          )}

          {filteredRows.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#525866]">
              No grade-level roster rows match your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F3828] text-[11px] font-semibold text-[#E2F3EA]">
                    <th className="py-3 px-6">
                      <button
                        type="button"
                        onClick={() => setSortBy('grade')}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                      >
                        <span>Grade Level</span>
                        <ArrowDownUp className="w-3 h-3 opacity-75" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Division</th>
                    <th className="py-3 px-4">Assigned Faculty (Active Directory)</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSortBy('sections')}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                      >
                        <span>Sections</span>
                        <ArrowDownUp className="w-3 h-3 opacity-75" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSortBy('enrollment')}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                      >
                        <span>Students Enrolled</span>
                        <ArrowDownUp className="w-3 h-3 opacity-75" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSortBy('capacity')}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                      >
                        <span>Capacity</span>
                        <ArrowDownUp className="w-3 h-3 opacity-75" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSortBy('fillRate')}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                      >
                        <span>Fill Rate</span>
                        <ArrowDownUp className="w-3 h-3 opacity-75" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSortBy('teachers')}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                      >
                        <span>Teachers</span>
                        <ArrowDownUp className="w-3 h-3 opacity-75" />
                      </button>
                    </th>
                    <th className="py-3 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => setSortBy('ratio')}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                      >
                        <span>Ratio</span>
                        <ArrowDownUp className="w-3 h-3 opacity-75" />
                      </button>
                    </th>
                    {canEdit && (onEditEnrollmentRow || onDeleteEnrollmentRow) && (
                      <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4ECE7] text-xs">
                  {filteredRows.map((row) => {
                    const fillRate =
                      row.capacity > 0 ? Math.round((row.enrolledStudents / row.capacity) * 100) : 0;
                    const ratio =
                      row.teachers > 0 ? `${(row.enrolledStudents / row.teachers).toFixed(1)}:1` : '—';
                    const isRowHighlighted =
                      hoveredGradeId === row.id || selectedGradeId === row.id;
                    const isPrimary = row.division === 'Primary (K–3)';
                    const isNearFull = fillRate >= 95;
                    const extraTeachers = row.assignedTeachers.slice(1);
                    const isEditingRow = canEdit && editingRosterId === row.id;
                    const isConfirmingDelRow = canEdit && confirmDeleteRosterId === row.id;

                    return (
                      <Fragment key={row.id}>
                        <tr
                          onClick={() =>
                            setSelectedGradeId((prev) => (prev === row.id ? null : row.id))
                          }
                          onMouseEnter={() => setHoveredGradeId(row.id)}
                          onMouseLeave={() => setHoveredGradeId(null)}
                          className={`transition-colors cursor-pointer ${
                            isRowHighlighted || isEditingRow ? 'bg-[#ECFDF5]/85' : 'hover:bg-[#F5F9F7]'
                          }`}
                        >
                          <td className="py-3.5 px-6 font-semibold text-[#111315] whitespace-nowrap">
                            {row.gradeLabel}
                          </td>
                          <td
                            className={`py-3.5 px-4 font-medium whitespace-nowrap ${
                              isPrimary ? 'text-[#15803D]' : 'text-[#0369A1]'
                            }`}
                          >
                            {row.division}
                          </td>
                          <td className="py-3.5 px-4 text-[#111315]">
                            <div className="font-medium">{row.facultyLead}</div>
                            {extraTeachers.length > 0 && (
                              <div className="text-[11px] text-[#525866] mt-0.5">
                                {extraTeachers.map((t) => t.fullName).join(' · ')}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#475569]">
                            {row.sections}
                          </td>
                          <td
                            className="py-3.5 px-4 text-right whitespace-nowrap"
                            onClick={(e) => {
                              if (canEdit) e.stopPropagation();
                            }}
                          >
                            {canEdit ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleDelta(row, 'enrolledStudents', -1)}
                                  aria-label={`Decrease enrolled students for ${row.gradeLabel}`}
                                  className="w-6 h-6 inline-flex items-center justify-center rounded border border-[#CBD8D0] bg-[#F5F9F6] text-[#3F4A44] hover:bg-white hover:text-[#111315] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="font-mono tabular-nums font-semibold text-[#111315] w-7 text-center">
                                  {row.enrolledStudents}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDelta(row, 'enrolledStudents', 1)}
                                  aria-label={`Increase enrolled students for ${row.gradeLabel}`}
                                  className="w-6 h-6 inline-flex items-center justify-center rounded border border-[#CBD8D0] bg-[#F5F9F6] text-[#3F4A44] hover:bg-white hover:text-[#111315] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <span className="font-mono tabular-nums font-semibold text-[#111315]">
                                {row.enrolledStudents}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#525866]">
                            {row.capacity}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              <div className="w-14 h-1.5 rounded-full bg-[#E4ECE7] overflow-hidden">
                                <div
                                  style={{ width: `${Math.min(100, fillRate)}%` }}
                                  className={`h-full rounded-full ${
                                    isNearFull ? 'bg-[#D97706]' : 'bg-[#15803D]'
                                  }`}
                                />
                              </div>
                              <span
                                className={`font-mono tabular-nums font-semibold ${
                                  isNearFull ? 'text-[#B45309]' : 'text-[#15803D]'
                                }`}
                              >
                                {fillRate}%
                              </span>
                            </div>
                          </td>
                          <td
                            className="py-3.5 px-4 text-right whitespace-nowrap"
                            onClick={(e) => {
                              if (canEdit && !hasLiveDirectory) e.stopPropagation();
                            }}
                          >
                            {canEdit && !hasLiveDirectory ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleDelta(row, 'teachers', -1)}
                                  aria-label={`Decrease teachers for ${row.gradeLabel}`}
                                  className="w-6 h-6 inline-flex items-center justify-center rounded border border-[#CBD8D0] bg-[#F5F9F6] text-[#3F4A44] hover:bg-white hover:text-[#111315] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span
                                  className={`font-mono tabular-nums font-semibold w-5 text-center ${
                                    isPrimary ? 'text-[#15803D]' : 'text-[#0369A1]'
                                  }`}
                                >
                                  {row.teachers}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDelta(row, 'teachers', 1)}
                                  aria-label={`Increase teachers for ${row.gradeLabel}`}
                                  className="w-6 h-6 inline-flex items-center justify-center rounded border border-[#CBD8D0] bg-[#F5F9F6] text-[#3F4A44] hover:bg-white hover:text-[#111315] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <span
                                className={`font-mono tabular-nums font-semibold ${
                                  isPrimary ? 'text-[#15803D]' : 'text-[#0369A1]'
                                }`}
                              >
                                {row.teachers}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#111315]">
                            {ratio}
                          </td>
                          {canEdit && (onEditEnrollmentRow || onDeleteEnrollmentRow) && (
                            <td
                              className="py-3.5 px-4 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {isConfirmingDelRow ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isSavingRoster}
                                    onClick={async () => {
                                      if (!onDeleteEnrollmentRow) return;
                                      setIsSavingRoster(true);
                                      setRosterFeedback(null);
                                      const res = await onDeleteEnrollmentRow(academicYear, row.id);
                                      setIsSavingRoster(false);
                                      setConfirmDeleteRosterId(null);
                                      if (!res.ok) {
                                        setRosterFeedback({
                                          kind: 'error',
                                          message:
                                            res.error || 'Could not delete grade-level row.',
                                        });
                                        return;
                                      }
                                      if (editingRosterId === row.id) setEditingRosterId(null);
                                      setRosterFeedback({
                                        kind: 'success',
                                        message: `Deleted "${row.gradeLabel}" from Grade-Level Enrollment & Teacher Roster.`,
                                      });
                                    }}
                                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#B91C1C] text-white hover:bg-[#991B1B] cursor-pointer disabled:opacity-60"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteRosterId(null)}
                                    className="px-2 py-1 rounded-md text-[11px] border border-[#DCE0E6] bg-white text-[#525866] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  {onEditEnrollmentRow && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (isEditingRow) {
                                          setEditingRosterId(null);
                                          return;
                                        }
                                        setConfirmDeleteRosterId(null);
                                        setRosterFeedback(null);
                                        setEditingRosterId(row.id);
                                        setEditRosterDraft({
                                          gradeLabel: row.gradeLabel,
                                          division: row.division,
                                          sections: String(row.sections),
                                          enrolledStudents: String(row.enrolledStudents),
                                          capacity: String(row.capacity),
                                          teachers: String(row.teachers),
                                          facultyLead: row.facultyLead,
                                          curriculumFocus: row.curriculumFocus,
                                          assignedTeacherIds: row.assignedTeachers.map((t) => t.id),
                                        });
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[#DCE0E6] bg-white text-[#111315] hover:bg-[#F1F5F9] cursor-pointer"
                                    >
                                      <Pencil className="w-3 h-3" />
                                      <span>{isEditingRow ? 'Close' : 'Edit'}</span>
                                    </button>
                                  )}
                                  {onDeleteEnrollmentRow && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteRosterId(row.id);
                                        setEditingRosterId(null);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Delete</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>
                          )}
                        </tr>

                        {isEditingRow && onEditEnrollmentRow && (
                          <tr key={`${row.id}-edit`} className="bg-[#F0FDF4]/80">
                            <td colSpan={10} className="p-5">
                              <div className="bg-white rounded-xl border border-[#A7F3D0] p-4 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="text-xs font-semibold text-[#0B291E]">
                                    Edit Grade-Level Enrollment &amp; Teacher Roster: {row.gradeLabel}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setEditingRosterId(null)}
                                    className="text-xs text-[#525866] hover:text-[#111315] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Grade Level Name *
                                    </label>
                                    <input
                                      type="text"
                                      value={editRosterDraft.gradeLabel}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          gradeLabel: e.target.value,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Division *
                                    </label>
                                    <select
                                      value={editRosterDraft.division}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          division: e.target.value as SchoolDivision,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                                    >
                                      <option value="Primary (K–3)">Primary (K–3)</option>
                                      <option value="Intermediate (4–6)">Intermediate (4–6)</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Sections
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={30}
                                      value={editRosterDraft.sections}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          sections: e.target.value,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Students Enrolled
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={350}
                                      value={editRosterDraft.enrolledStudents}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          enrolledStudents: e.target.value,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Seat Capacity
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={300}
                                      value={editRosterDraft.capacity}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          capacity: e.target.value,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Teachers Count
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={50}
                                      value={
                                        hasLiveDirectory
                                          ? String(editRosterDraft.assignedTeacherIds.length)
                                          : editRosterDraft.teachers
                                      }
                                      disabled={hasLiveDirectory}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          teachers: e.target.value,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white disabled:bg-[#F1F5F9]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Faculty Lead
                                    </label>
                                    <input
                                      type="text"
                                      value={editRosterDraft.facultyLead}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          facultyLead: e.target.value,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                      Curriculum Focus
                                    </label>
                                    <input
                                      type="text"
                                      value={editRosterDraft.curriculumFocus}
                                      onChange={(e) =>
                                        setEditRosterDraft((p) => ({
                                          ...p,
                                          curriculumFocus: e.target.value,
                                        }))
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                                    />
                                  </div>
                                </div>

                                {activeTeachers.length > 0 && (
                                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E5E9] space-y-2">
                                    <div className="text-[11px] font-semibold text-[#111315]">
                                      Assigned Teachers for {editRosterDraft.gradeLabel || row.gradeLabel}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                                      {activeTeachers.map((teacher) => {
                                        const checked =
                                          editRosterDraft.assignedTeacherIds.includes(teacher.id);
                                        return (
                                          <label
                                            key={teacher.id}
                                            className="inline-flex items-center gap-2 text-[11px] text-[#334155] cursor-pointer p-1 rounded hover:bg-white"
                                          >
                                            <input
                                              type="checkbox"
                                              checked={checked}
                                              onChange={(e) => {
                                                setEditRosterDraft((prev) => ({
                                                  ...prev,
                                                  assignedTeacherIds: e.target.checked
                                                    ? [...prev.assignedTeacherIds, teacher.id]
                                                    : prev.assignedTeacherIds.filter(
                                                        (id) => id !== teacher.id
                                                      ),
                                                }));
                                              }}
                                            />
                                            <span className="truncate">
                                              <strong>{teacher.fullName}</strong> (
                                              {teacher.assignedGradeLabel})
                                            </span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingRosterId(null)}
                                    className="px-3 py-1.5 rounded-md text-xs font-semibold border border-[#DCE0E6] bg-white text-[#525866] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSavingRoster}
                                    onClick={async () => {
                                      setIsSavingRoster(true);
                                      setRosterFeedback(null);
                                      const res = await onEditEnrollmentRow(academicYear, row.id, {
                                        gradeLabel: editRosterDraft.gradeLabel.trim(),
                                        division: editRosterDraft.division,
                                        enrolledStudents:
                                          Number(editRosterDraft.enrolledStudents) || 0,
                                        capacity: Number(editRosterDraft.capacity) || row.capacity,
                                        teachers: hasLiveDirectory
                                          ? editRosterDraft.assignedTeacherIds.length
                                          : Number(editRosterDraft.teachers) || 0,
                                        sections: Number(editRosterDraft.sections) || 1,
                                        facultyLead: editRosterDraft.facultyLead.trim(),
                                        curriculumFocus: editRosterDraft.curriculumFocus.trim(),
                                        assignedTeacherIds: hasLiveDirectory
                                          ? editRosterDraft.assignedTeacherIds
                                          : undefined,
                                      });
                                      setIsSavingRoster(false);
                                      if (!res.ok) {
                                        setRosterFeedback({
                                          kind: 'error',
                                          message:
                                            res.error || 'Could not update grade-level row.',
                                        });
                                        return;
                                      }
                                      setEditingRosterId(null);
                                      setRosterFeedback({
                                        kind: 'success',
                                        message: `Updated "${editRosterDraft.gradeLabel.trim()}" in Grade-Level Enrollment & Teacher Roster.`,
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#047857] text-white hover:bg-[#065F46] cursor-pointer disabled:opacity-60"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{isSavingRoster ? 'Saving...' : 'Save Changes'}</span>
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Live Database-Synced School Faculty & Staff Directory */}
        {staffRecords.length > 0 && (
          <div className="bg-white/95 backdrop-blur-xs rounded-xl border border-[#D2DFD7] overflow-hidden shadow-xs">
            <div className="px-6 py-4 bg-gradient-to-r from-[#ECFDF5]/90 via-white to-[#EFF6FF]/90 border-b border-[#DCE6E0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#111315]">
                  Active Faculty &amp; Staff Directory
                </h3>
                <p className="text-xs text-[#525866]">
                  Live personnel roster synced directly from the AO-II School Database.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#0B291E]">
                {staffRecords.filter((s) => s.role === 'Teacher').length} Teachers ·{' '}
                {staffRecords.length} Total Personnel
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
              {staffRecords.map((staff) => (
                <div
                  key={staff.id}
                  className="rounded-xl border border-[#E2EAE5] bg-[#F9FBFA] p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#15803D]">{staff.role}</span>
                      <span className="text-[#525866]">{staff.employmentStatus}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#111315]">{staff.fullName}</div>
                    <div className="text-xs text-[#525866]">{staff.title}</div>
                  </div>
                  <div className="pt-2 border-t border-[#E2EAE5] text-[11px] text-[#525866] space-y-0.5">
                    <div className="font-medium text-[#111315]">{staff.assignedGradeLabel}</div>
                    <div>
                      {staff.department} · {staff.room}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
