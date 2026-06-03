import {
  User, TrainingProgram, ProgramModule, ProgramTopic, TrainingGroup,
  ScheduledLesson, UserTopicAssignment, TrainingSession, QualificationCheck,
  AuditLog, Test, TestQuestion, TestAttempt, Notification, AutomationRule,
  WorkflowTask, TestAssignment, ReferenceItem,
  TopicStatus, TopicCategory, LessonType, ControlType, TrainingType,
} from '@/types';

const instructorNames = ['Козлова И.А.', 'Федорова Е.В.', 'Петров А.С.', 'Сидоров М.К.', 'Белова Н.П.'];

export const users: User[] = [
  { id: '1', employeeNumber: 'ADM-001', fullName: 'Петров Алексей Сергеевич', firstName: 'Алексей', lastName: 'Петров', email: 'admin@competence.local', phone: '+7 (495) 123-4567', role: 'admin', personnelType: 'Управление', position: 'Начальник УТЦ', department: 'УТЦ', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: null, groupId: null, hireDate: '2018-03-15', trainingStartDate: null, trainingEndDate: null, qualificationStatus: 'active', active: true },
  { id: '2', employeeNumber: 'TM-001', fullName: 'Иванова Мария Дмитриевна', firstName: 'Мария', lastName: 'Иванова', email: 'training@competence.local', phone: '+7 (495) 123-4568', role: 'training_manager', personnelType: 'Методический отдел', position: 'Методист', department: 'УТЦ', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: null, groupId: null, hireDate: '2019-06-01', trainingStartDate: null, trainingEndDate: null, qualificationStatus: 'active', active: true },
  { id: '3', employeeNumber: 'INS-001', fullName: 'Козлова Ирина Андреевна', firstName: 'Ирина', lastName: 'Козлова', email: 'instructor@competence.local', phone: '+7 (495) 123-4569', role: 'instructor', personnelType: 'Инструкторский состав', position: 'Старший инструктор', department: 'УТЦ', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: null, groupId: null, hireDate: '2017-01-10', trainingStartDate: null, trainingEndDate: null, qualificationStatus: 'active', active: true },
  { id: '4', employeeNumber: 'INS-002', fullName: 'Федорова Елена Викторовна', firstName: 'Елена', lastName: 'Федорова', email: 'fedorova@competence.local', phone: '+7 (495) 123-4570', role: 'instructor', personnelType: 'Инструкторский состав', position: 'Инструктор', department: 'УТЦ', baseLocation: 'Москва (SVO)', aircraftType: 'B737', assignedProgramId: null, groupId: null, hireDate: '2019-08-20', trainingStartDate: null, trainingEndDate: null, qualificationStatus: 'active', active: true },
  { id: '5', employeeNumber: 'INS-003', fullName: 'Сидоров Михаил Константинович', firstName: 'Михаил', lastName: 'Сидоров', email: 'sidorov@competence.local', phone: '+7 (495) 123-4571', role: 'instructor', personnelType: 'Инструкторский состав', position: 'Инструктор', department: 'УТЦ', baseLocation: 'Санкт-Петербург (LED)', aircraftType: 'A320', assignedProgramId: null, groupId: null, hireDate: '2020-02-15', trainingStartDate: null, trainingEndDate: null, qualificationStatus: 'active', active: true },
  { id: '6', employeeNumber: 'PLT-001', fullName: 'Волков Дмитрий Игоревич', firstName: 'Дмитрий', lastName: 'Волков', email: 'cadet@competence.local', phone: '+7 (495) 234-5678', role: 'cadet', personnelType: 'Летный состав', position: 'Второй пилот', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-1', groupId: 'grp-1', hireDate: '2023-01-10', trainingStartDate: '2025-01-15', trainingEndDate: '2025-07-15', qualificationStatus: 'in_training', active: true },
  { id: '7', employeeNumber: 'PLT-002', fullName: 'Новиков Сергей Павлович', firstName: 'Сергей', lastName: 'Новиков', email: 'novikov@competence.local', phone: '+7 (495) 234-5679', role: 'cadet', personnelType: 'Летный состав', position: 'Курсант', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-1', groupId: 'grp-1', hireDate: '2024-06-01', trainingStartDate: '2025-01-15', trainingEndDate: '2025-07-15', qualificationStatus: 'in_training', active: true },
  { id: '8', employeeNumber: 'PLT-003', fullName: 'Морозова Анна Владимировна', firstName: 'Анна', lastName: 'Морозова', email: 'morozova@competence.local', phone: '+7 (495) 234-5680', role: 'cadet', personnelType: 'Летный состав', position: 'Второй пилот', department: 'Летная служба', baseLocation: 'Санкт-Петербург (LED)', aircraftType: 'B737', assignedProgramId: 'prog-2', groupId: 'grp-2', hireDate: '2022-09-15', trainingStartDate: '2025-02-01', trainingEndDate: '2025-08-01', qualificationStatus: 'in_training', active: true },
  { id: '9', employeeNumber: 'PLT-004', fullName: 'Соколов Михаил Андреевич', firstName: 'Михаил', lastName: 'Соколов', email: 'sokolov@competence.local', phone: '+7 (495) 234-5681', role: 'cadet', personnelType: 'Летный состав', position: 'КВС', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-3', groupId: 'grp-3', hireDate: '2019-03-01', trainingStartDate: '2025-03-01', trainingEndDate: '2025-06-30', qualificationStatus: 'active', active: true },
  { id: '10', employeeNumber: 'PLT-005', fullName: 'Кузнецов Павел Олегович', firstName: 'Павел', lastName: 'Кузнецов', email: 'kuznetsov@competence.local', phone: '+7 (495) 234-5682', role: 'cadet', personnelType: 'Летный состав', position: 'Курсант', department: 'Летная служба', baseLocation: 'Санкт-Петербург (LED)', aircraftType: 'B737', assignedProgramId: 'prog-2', groupId: 'grp-2', hireDate: '2024-08-01', trainingStartDate: '2025-02-01', trainingEndDate: '2025-08-01', qualificationStatus: 'in_training', active: true },
  { id: '11', employeeNumber: 'PLT-006', fullName: 'Лебедева Ольга Николаевна', firstName: 'Ольга', lastName: 'Лебедева', email: 'lebedeva@competence.local', phone: '+7 (495) 234-5683', role: 'cadet', personnelType: 'Летный состав', position: 'Второй пилот', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-1', groupId: 'grp-1', hireDate: '2023-05-20', trainingStartDate: '2025-01-15', trainingEndDate: '2025-07-15', qualificationStatus: 'pending_review', active: true },
  { id: '12', employeeNumber: 'PLT-007', fullName: 'Егоров Виктор Александрович', firstName: 'Виктор', lastName: 'Егоров', email: 'egorov@competence.local', phone: '+7 (495) 234-5684', role: 'cadet', personnelType: 'Летный состав', position: 'Курсант', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-4', groupId: 'grp-4', hireDate: '2024-09-01', trainingStartDate: '2025-04-01', trainingEndDate: '2025-10-01', qualificationStatus: 'in_training', active: true },
  { id: '13', employeeNumber: 'PLT-008', fullName: 'Романова Татьяна Сергеевна', firstName: 'Татьяна', lastName: 'Романова', email: 'romanova@competence.local', phone: '+7 (495) 234-5685', role: 'cadet', personnelType: 'Летный состав', position: 'Второй пилот', department: 'Летная служба', baseLocation: 'Санкт-Петербург (LED)', aircraftType: 'B737', assignedProgramId: 'prog-2', groupId: 'grp-5', hireDate: '2022-11-10', trainingStartDate: '2025-03-01', trainingEndDate: '2025-09-01', qualificationStatus: 'incomplete', active: true },
  { id: '14', employeeNumber: 'PLT-009', fullName: 'Андреев Николай Петрович', firstName: 'Николай', lastName: 'Андреев', email: 'andreev@competence.local', phone: '+7 (495) 234-5686', role: 'cadet', personnelType: 'Летный состав', position: 'КВС', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-3', groupId: 'grp-3', hireDate: '2018-07-01', trainingStartDate: '2025-03-01', trainingEndDate: '2025-06-30', qualificationStatus: 'active', active: true },
  { id: '15', employeeNumber: 'PLT-010', fullName: 'Захарова Юлия Дмитриевна', firstName: 'Юлия', lastName: 'Захарова', email: 'zakharova@competence.local', phone: '+7 (495) 234-5687', role: 'cadet', personnelType: 'Летный состав', position: 'Курсант', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-1', groupId: 'grp-4', hireDate: '2024-10-01', trainingStartDate: '2025-04-01', trainingEndDate: '2025-10-01', qualificationStatus: 'in_training', active: true },
  { id: '16', employeeNumber: 'PLT-011', fullName: 'Титов Артем Валерьевич', firstName: 'Артем', lastName: 'Титов', email: 'titov@competence.local', phone: '+7 (495) 234-5688', role: 'cadet', personnelType: 'Летный состав', position: 'Второй пилот', department: 'Летная служба', baseLocation: 'Санкт-Петербург (LED)', aircraftType: 'B737', assignedProgramId: 'prog-5', groupId: 'grp-5', hireDate: '2023-02-15', trainingStartDate: '2025-03-01', trainingEndDate: '2025-09-01', qualificationStatus: 'in_training', active: true },
  { id: '17', employeeNumber: 'PLT-012', fullName: 'Белова Наталья Петровна', firstName: 'Наталья', lastName: 'Белова', email: 'belova@competence.local', phone: '+7 (495) 234-5689', role: 'cadet', personnelType: 'Летный состав', position: 'Курсант', department: 'Летная служба', baseLocation: 'Москва (SVO)', aircraftType: 'A320', assignedProgramId: 'prog-1', groupId: 'grp-1', hireDate: '2024-11-01', trainingStartDate: '2025-01-15', trainingEndDate: '2025-07-15', qualificationStatus: 'in_training', active: true },
  { id: '18', employeeNumber: 'AUD-001', fullName: 'Смирнов Олег Иванович', firstName: 'Олег', lastName: 'Смирнов', email: 'smirnov@competence.local', phone: '+7 (495) 345-6789', role: 'auditor', personnelType: 'Руководство', position: 'Зам. директора по БП', department: 'Безопасность полетов', baseLocation: 'Москва (SVO)', aircraftType: '', assignedProgramId: null, groupId: null, hireDate: '2016-05-01', trainingStartDate: null, trainingEndDate: null, qualificationStatus: 'active', active: true },
];

export const trainingPrograms: TrainingProgram[] = [
  { id: 'prog-1', code: 'A320-INIT-2025', name: 'A320 Initial Type Rating', description: 'Первоначальная подготовка на тип A320', trainingType: 'initial', personnelCategory: 'Летный состав', aircraftType: 'A320', totalHours: 240, theoryHours: 100, simulatorHours: 80, practiceHours: 60, isMandatory: true, version: '3.1', approvalDate: '2025-01-10', active: true, ownerId: '2', notes: '', modulesCount: 6, status: 'active', startDate: '2025-01-15', endDate: '2025-07-15' },
  { id: 'prog-2', code: 'B737-INIT-2025', name: 'B737 Initial Type Rating', description: 'Первоначальная подготовка на тип B737', trainingType: 'initial', personnelCategory: 'Летный состав', aircraftType: 'B737', totalHours: 230, theoryHours: 95, simulatorHours: 75, practiceHours: 60, isMandatory: true, version: '2.4', approvalDate: '2025-01-05', active: true, ownerId: '2', notes: '', modulesCount: 6, status: 'active', startDate: '2025-02-01', endDate: '2025-08-01' },
  { id: 'prog-3', code: 'A320-REC-2025', name: 'A320 Recurrent Training', description: 'Периодическая подготовка A320', trainingType: 'recurrent', personnelCategory: 'Летный состав', aircraftType: 'A320', totalHours: 48, theoryHours: 16, simulatorHours: 24, practiceHours: 8, isMandatory: true, version: '5.0', approvalDate: '2025-02-20', active: true, ownerId: '2', notes: '', modulesCount: 4, status: 'active', startDate: '2025-03-01', endDate: '2025-06-30' },
  { id: 'prog-4', code: 'CRM-REC-2025', name: 'CRM Recurrent Program', description: 'Периодическая подготовка CRM', trainingType: 'recurrent', personnelCategory: 'Весь летный состав', aircraftType: 'Все', totalHours: 24, theoryHours: 16, simulatorHours: 4, practiceHours: 4, isMandatory: true, version: '2.1', approvalDate: '2025-03-01', active: true, ownerId: '2', notes: '', modulesCount: 3, status: 'active', startDate: '2025-04-01', endDate: '2025-10-01' },
  { id: 'prog-5', code: 'B737-REC-2025', name: 'B737 Recurrent Training', description: 'Периодическая подготовка B737', trainingType: 'recurrent', personnelCategory: 'Летный состав', aircraftType: 'B737', totalHours: 48, theoryHours: 16, simulatorHours: 24, practiceHours: 8, isMandatory: true, version: '4.2', approvalDate: '2025-02-15', active: true, ownerId: '2', notes: '', modulesCount: 4, status: 'active', startDate: '2025-03-01', endDate: '2025-09-01' },
  { id: 'prog-6', code: 'EMG-DRILL-2025', name: 'Emergency Procedures Drill', description: 'Тренировка аварийных процедур', trainingType: 'refresher', personnelCategory: 'Весь летный состав', aircraftType: 'Все', totalHours: 16, theoryHours: 8, simulatorHours: 8, practiceHours: 0, isMandatory: true, version: '1.3', approvalDate: '2025-01-20', active: true, ownerId: '2', notes: '', modulesCount: 2, status: 'active', startDate: '2025-02-01', endDate: '2025-12-31' },
];

export const programModules: ProgramModule[] = [
  { id: 'mod-1', programId: 'prog-1', code: 'M1', title: 'Общая теоретическая подготовка', orderNo: 1, totalHours: 40 },
  { id: 'mod-2', programId: 'prog-1', code: 'M2', title: 'Системы самолета A320', orderNo: 2, totalHours: 40 },
  { id: 'mod-3', programId: 'prog-1', code: 'M3', title: 'Стандартные рабочие процедуры (SOP)', orderNo: 3, totalHours: 30 },
  { id: 'mod-4', programId: 'prog-1', code: 'M4', title: 'Тренажерная подготовка', orderNo: 4, totalHours: 60 },
  { id: 'mod-5', programId: 'prog-1', code: 'M5', title: 'Аварийные процедуры', orderNo: 5, totalHours: 30 },
  { id: 'mod-6', programId: 'prog-1', code: 'M6', title: 'Линейная подготовка (LIFUS)', orderNo: 6, totalHours: 40 },
  { id: 'mod-7', programId: 'prog-3', code: 'R1', title: 'Обновление знаний', orderNo: 1, totalHours: 16 },
  { id: 'mod-8', programId: 'prog-3', code: 'R2', title: 'Тренажерные сессии', orderNo: 2, totalHours: 24 },
  { id: 'mod-9', programId: 'prog-3', code: 'R3', title: 'Проверка навыков', orderNo: 3, totalHours: 4 },
  { id: 'mod-10', programId: 'prog-3', code: 'R4', title: 'CRM / Human Factors', orderNo: 4, totalHours: 4 },
];

const topicTemplates: Array<{ code: string; title: string; category: TopicCategory; lessonType: LessonType; hours: number; controlType: ControlType; required: boolean; passScore: number }> = [
  { code: 'GEN-001', title: 'Авиационное законодательство', category: 'regulations', lessonType: 'theory', hours: 4, controlType: 'test', required: true, passScore: 75 },
  { code: 'GEN-002', title: 'Метеорология в авиации', category: 'theory', lessonType: 'theory', hours: 6, controlType: 'test', required: true, passScore: 75 },
  { code: 'GEN-003', title: 'Навигация и использование FMS', category: 'navigation', lessonType: 'theory', hours: 8, controlType: 'exam', required: true, passScore: 80 },
  { code: 'GEN-004', title: 'Аэродинамика и лётные ограничения', category: 'theory', lessonType: 'theory', hours: 6, controlType: 'test', required: true, passScore: 75 },
  { code: 'GEN-005', title: 'Human Factors и утомление', category: 'human_factors', lessonType: 'theory', hours: 4, controlType: 'test', required: true, passScore: 70 },
  { code: 'SOP-001', title: 'Предполётная подготовка', category: 'sop', lessonType: 'briefing', hours: 2, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'SOP-002', title: 'Нормальные процедуры (Normal Operations)', category: 'sop', lessonType: 'theory', hours: 8, controlType: 'exam', required: true, passScore: 80 },
  { code: 'SOP-003', title: 'Нештатные процедуры (Abnormal)', category: 'sop', lessonType: 'theory', hours: 6, controlType: 'exam', required: true, passScore: 80 },
  { code: 'SYS-001', title: 'Двигательная установка', category: 'technical', lessonType: 'theory', hours: 6, controlType: 'test', required: true, passScore: 75 },
  { code: 'SYS-002', title: 'Гидравлическая система', category: 'technical', lessonType: 'theory', hours: 4, controlType: 'test', required: true, passScore: 75 },
  { code: 'SYS-003', title: 'Электрическая система', category: 'technical', lessonType: 'theory', hours: 4, controlType: 'test', required: true, passScore: 75 },
  { code: 'SYS-004', title: 'Система кондиционирования и наддува', category: 'technical', lessonType: 'theory', hours: 3, controlType: 'test', required: true, passScore: 75 },
  { code: 'SYS-005', title: 'Топливная система', category: 'technical', lessonType: 'theory', hours: 3, controlType: 'test', required: true, passScore: 75 },
  { code: 'SYS-006', title: 'Автопилот и FBW', category: 'technical', lessonType: 'theory', hours: 6, controlType: 'exam', required: true, passScore: 80 },
  { code: 'CRM-001', title: 'Управление ресурсами экипажа (CRM)', category: 'crm', lessonType: 'theory', hours: 4, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'CRM-002', title: 'Принятие решений в экипаже', category: 'crm', lessonType: 'briefing', hours: 3, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'CRM-003', title: 'Коммуникации в экипаже', category: 'communication', lessonType: 'theory', hours: 2, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'EMG-001', title: 'Отказ двигателя на взлёте', category: 'emergency', lessonType: 'simulator', hours: 4, controlType: 'instructor_eval', required: true, passScore: 80 },
  { code: 'EMG-002', title: 'Пожар в воздухе', category: 'emergency', lessonType: 'simulator', hours: 4, controlType: 'instructor_eval', required: true, passScore: 80 },
  { code: 'EMG-003', title: 'Разгерметизация', category: 'emergency', lessonType: 'simulator', hours: 3, controlType: 'instructor_eval', required: true, passScore: 80 },
  { code: 'EMG-004', title: 'Эвакуация и выживание', category: 'emergency', lessonType: 'practice', hours: 4, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'EMG-005', title: 'TCAS / GPWS', category: 'safety', lessonType: 'theory', hours: 3, controlType: 'test', required: true, passScore: 80 },
  { code: 'SIM-001', title: 'Тренажер: взлёт и набор высоты', category: 'simulator', lessonType: 'simulator', hours: 4, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'SIM-002', title: 'Тренажер: заход и посадка (CAT I/II/III)', category: 'simulator', lessonType: 'simulator', hours: 6, controlType: 'instructor_eval', required: true, passScore: 75 },
  { code: 'SIM-003', title: 'Тренажер: уход на второй круг', category: 'simulator', lessonType: 'simulator', hours: 3, controlType: 'instructor_eval', required: true, passScore: 75 },
  { code: 'SIM-004', title: 'Тренажер: боковой ветер', category: 'simulator', lessonType: 'simulator', hours: 3, controlType: 'instructor_eval', required: true, passScore: 75 },
  { code: 'SIM-005', title: 'Тренажер: LOFT сценарий', category: 'simulator', lessonType: 'simulator', hours: 4, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'LT-001', title: 'Line Training: Фаза 1', category: 'line_training', lessonType: 'practice', hours: 20, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'LT-002', title: 'Line Training: Фаза 2', category: 'line_training', lessonType: 'practice', hours: 20, controlType: 'instructor_eval', required: true, passScore: 70 },
  { code: 'LT-003', title: 'Line Check', category: 'line_training', lessonType: 'check', hours: 4, controlType: 'exam', required: true, passScore: 80 },
  { code: 'MED-001', title: 'Авиационная медицина и утомление', category: 'medical', lessonType: 'theory', hours: 2, controlType: 'test', required: false, passScore: 70 },
  { code: 'SAF-001', title: 'Система управления безопасностью (SMS)', category: 'safety', lessonType: 'theory', hours: 3, controlType: 'test', required: true, passScore: 75 },
  { code: 'SAF-002', title: 'Опасные грузы (DGR)', category: 'safety', lessonType: 'cbt', hours: 2, controlType: 'test', required: true, passScore: 75 },
  { code: 'SAF-003', title: 'Авиационная безопасность (AVSEC)', category: 'safety', lessonType: 'cbt', hours: 2, controlType: 'test', required: true, passScore: 75 },
  { code: 'COM-001', title: 'Радиообмен (фразеология ICAO)', category: 'communication', lessonType: 'theory', hours: 4, controlType: 'exam', required: true, passScore: 80 },
];

export const programTopics: ProgramTopic[] = topicTemplates.map((t, i) => ({
  id: `topic-${i + 1}`,
  moduleId: i < 5 ? 'mod-1' : i < 10 ? 'mod-2' : i < 14 ? 'mod-3' : i < 17 ? 'mod-4' : `mod-${(i % 6) + 1}`,
  programId: 'prog-1',
  code: t.code,
  title: t.title,
  description: '',
  category: t.category,
  lessonType: t.lessonType,
  plannedHours: t.hours,
  controlType: t.controlType,
  isRequired: t.required,
  orderNo: i + 1,
  passScore: t.passScore,
}));

export const trainingGroups: TrainingGroup[] = [
  { id: 'grp-1', name: 'A320-INIT-G1', programId: 'prog-1', aircraftType: 'A320', startDate: '2025-01-15', endDate: '2025-07-15', curatorId: '3', status: 'active', studentsCount: 4 },
  { id: 'grp-2', name: 'B737-INIT-G1', programId: 'prog-2', aircraftType: 'B737', startDate: '2025-02-01', endDate: '2025-08-01', curatorId: '4', status: 'active', studentsCount: 3 },
  { id: 'grp-3', name: 'A320-REC-G1', programId: 'prog-3', aircraftType: 'A320', startDate: '2025-03-01', endDate: '2025-06-30', curatorId: '3', status: 'active', studentsCount: 2 },
  { id: 'grp-4', name: 'CRM-REC-G1', programId: 'prog-4', aircraftType: 'Все', startDate: '2025-04-01', endDate: '2025-10-01', curatorId: '5', status: 'forming', studentsCount: 2 },
  { id: 'grp-5', name: 'B737-REC-G1', programId: 'prog-5', aircraftType: 'B737', startDate: '2025-03-01', endDate: '2025-09-01', curatorId: '4', status: 'active', studentsCount: 2 },
  { id: 'grp-6', name: 'EMG-DRILL-G1', programId: 'prog-6', aircraftType: 'Все', startDate: '2025-02-01', endDate: '2025-12-31', curatorId: '3', status: 'active', studentsCount: 6 },
  { id: 'grp-7', name: 'A320-INIT-G2', programId: 'prog-1', aircraftType: 'A320', startDate: '2025-06-01', endDate: '2025-12-01', curatorId: '5', status: 'forming', studentsCount: 0 },
  { id: 'grp-8', name: 'B737-INIT-G2', programId: 'prog-2', aircraftType: 'B737', startDate: '2025-07-01', endDate: '2026-01-01', curatorId: '4', status: 'forming', studentsCount: 0 },
];

export const scheduledLessons: ScheduledLesson[] = [
  { id: 'les-1', groupId: 'grp-1', topicId: 'topic-1', lessonDate: '2025-04-14', startTime: '09:00', endTime: '13:00', location: 'Аудитория 101', simulatorCode: '', instructorId: '3', status: 'planned', completionComment: '' },
  { id: 'les-2', groupId: 'grp-1', topicId: 'topic-2', lessonDate: '2025-04-15', startTime: '09:00', endTime: '15:00', location: 'Аудитория 102', simulatorCode: '', instructorId: '3', status: 'planned', completionComment: '' },
  { id: 'les-3', groupId: 'grp-1', topicId: 'topic-9', lessonDate: '2025-04-16', startTime: '09:00', endTime: '15:00', location: 'Аудитория 201', simulatorCode: '', instructorId: '5', status: 'confirmed', completionComment: '' },
  { id: 'les-4', groupId: 'grp-1', topicId: 'topic-18', lessonDate: '2025-04-17', startTime: '14:00', endTime: '18:00', location: 'Тренажерный зал', simulatorCode: 'FFS-A320-01', instructorId: '3', status: 'planned', completionComment: '' },
  { id: 'les-5', groupId: 'grp-2', topicId: 'topic-1', lessonDate: '2025-04-14', startTime: '14:00', endTime: '18:00', location: 'Аудитория 103', simulatorCode: '', instructorId: '4', status: 'confirmed', completionComment: '' },
  { id: 'les-6', groupId: 'grp-2', topicId: 'topic-6', lessonDate: '2025-04-15', startTime: '09:00', endTime: '11:00', location: 'Аудитория 103', simulatorCode: '', instructorId: '4', status: 'planned', completionComment: '' },
  { id: 'les-7', groupId: 'grp-3', topicId: 'topic-7', lessonDate: '2025-04-14', startTime: '10:00', endTime: '18:00', location: 'Аудитория 301', simulatorCode: '', instructorId: '5', status: 'completed', completionComment: 'Занятие проведено в полном объеме' },
  { id: 'les-8', groupId: 'grp-1', topicId: 'topic-23', lessonDate: '2025-04-18', startTime: '08:00', endTime: '12:00', location: 'Тренажерный зал', simulatorCode: 'FFS-A320-01', instructorId: '3', status: 'planned', completionComment: '' },
  { id: 'les-9', groupId: 'grp-2', topicId: 'topic-24', lessonDate: '2025-04-18', startTime: '14:00', endTime: '20:00', location: 'Тренажерный зал', simulatorCode: 'FFS-B737-01', instructorId: '4', status: 'planned', completionComment: '' },
  { id: 'les-10', groupId: 'grp-1', topicId: 'topic-15', lessonDate: '2025-04-10', startTime: '09:00', endTime: '13:00', location: 'Аудитория 201', simulatorCode: '', instructorId: '5', status: 'completed', completionComment: 'Завершено успешно' },
  { id: 'les-11', groupId: 'grp-3', topicId: 'topic-22', lessonDate: '2025-04-11', startTime: '09:00', endTime: '12:00', location: 'Аудитория 102', simulatorCode: '', instructorId: '3', status: 'completed', completionComment: '' },
  { id: 'les-12', groupId: 'grp-5', topicId: 'topic-1', lessonDate: '2025-04-16', startTime: '09:00', endTime: '13:00', location: 'Аудитория 104', simulatorCode: '', instructorId: '4', status: 'planned', completionComment: '' },
  { id: 'les-13', groupId: 'grp-1', topicId: 'topic-3', lessonDate: '2025-04-21', startTime: '09:00', endTime: '17:00', location: 'Аудитория 101', simulatorCode: '', instructorId: '3', status: 'planned', completionComment: '' },
  { id: 'les-14', groupId: 'grp-1', topicId: 'topic-4', lessonDate: '2025-04-22', startTime: '09:00', endTime: '15:00', location: 'Аудитория 101', simulatorCode: '', instructorId: '5', status: 'planned', completionComment: '' },
  { id: 'les-15', groupId: 'grp-2', topicId: 'topic-9', lessonDate: '2025-04-17', startTime: '09:00', endTime: '15:00', location: 'Аудитория 201', simulatorCode: '', instructorId: '4', status: 'planned', completionComment: '' },
  { id: 'les-16', groupId: 'grp-1', topicId: 'topic-19', lessonDate: '2025-04-23', startTime: '14:00', endTime: '18:00', location: 'Тренажерный зал', simulatorCode: 'FFS-A320-01', instructorId: '3', status: 'planned', completionComment: '' },
  { id: 'les-17', groupId: 'grp-3', topicId: 'topic-15', lessonDate: '2025-04-21', startTime: '09:00', endTime: '13:00', location: 'Аудитория 301', simulatorCode: '', instructorId: '5', status: 'planned', completionComment: '' },
  { id: 'les-18', groupId: 'grp-5', topicId: 'topic-7', lessonDate: '2025-04-22', startTime: '09:00', endTime: '17:00', location: 'Аудитория 104', simulatorCode: '', instructorId: '4', status: 'planned', completionComment: '' },
  { id: 'les-19', groupId: 'grp-1', topicId: 'topic-5', lessonDate: '2025-04-24', startTime: '09:00', endTime: '13:00', location: 'Аудитория 201', simulatorCode: '', instructorId: '5', status: 'planned', completionComment: '' },
  { id: 'les-20', groupId: 'grp-2', topicId: 'topic-15', lessonDate: '2025-04-21', startTime: '14:00', endTime: '18:00', location: 'Аудитория 103', simulatorCode: '', instructorId: '4', status: 'planned', completionComment: '' },
  { id: 'les-21', groupId: 'grp-1', topicId: 'topic-25', lessonDate: '2025-04-28', startTime: '08:00', endTime: '12:00', location: 'Тренажерный зал', simulatorCode: 'FFS-A320-01', instructorId: '3', status: 'planned', completionComment: '' },
  { id: 'les-22', groupId: 'grp-2', topicId: 'topic-18', lessonDate: '2025-04-23', startTime: '14:00', endTime: '18:00', location: 'Тренажерный зал', simulatorCode: 'FFS-B737-01', instructorId: '4', status: 'planned', completionComment: '' },
  { id: 'les-23', groupId: 'grp-6', topicId: 'topic-18', lessonDate: '2025-04-25', startTime: '09:00', endTime: '13:00', location: 'Тренажерный зал', simulatorCode: 'FFS-A320-01', instructorId: '3', status: 'planned', completionComment: '' },
];

// Generate assignments
const cadetIds = users.filter(u => u.role === 'cadet').map(u => u.id);
const statusOptions: TopicStatus[] = ['not_started', 'assigned', 'in_progress', 'completed', 'failed', 'needs_review'];

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function generateAssignments(): UserTopicAssignment[] {
  const result: UserTopicAssignment[] = [];
  let id = 1;
  let seed = 42;
  for (const userId of cadetIds) {
    const user = users.find(u => u.id === userId)!;
    const numTopics = Math.min(programTopics.length, 20 + Math.floor(seededRandom(seed++) * 15));
    for (let i = 0; i < numTopics; i++) {
      const topic = programTopics[i];
      const r = seededRandom(seed++);
      const status: TopicStatus = r < 0.25 ? 'completed' : r < 0.4 ? 'in_progress' : r < 0.5 ? 'assigned' : r < 0.6 ? 'needs_review' : r < 0.65 ? 'failed' : 'not_started';
      const hasDate = status !== 'not_started' && status !== 'assigned';
      const month = Math.floor(seededRandom(seed++) * 4) + 1;
      const day = Math.floor(seededRandom(seed++) * 28) + 1;
      const instrIdx = Math.floor(seededRandom(seed++) * 3) + 3;
      const instr = users[instrIdx];
      result.push({
        id: `assign-${id++}`,
        userId,
        topicId: topic.id,
        programId: user.assignedProgramId || 'prog-1',
        assignedDate: `2025-01-${String(Math.floor(seededRandom(seed++) * 28) + 1).padStart(2, '0')}`,
        dueDate: `2025-07-${String(Math.floor(seededRandom(seed++) * 28) + 1).padStart(2, '0')}`,
        status,
        plannedHours: topic.plannedHours,
        actualHours: status === 'completed' ? topic.plannedHours + Math.floor(seededRandom(seed++) * 3) - 1 : status === 'in_progress' ? Math.floor(seededRandom(seed++) * topic.plannedHours) : null,
        completionDate: status === 'completed' ? `2025-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null,
        instructorId: hasDate ? instr?.id || '3' : null,
        validatorId: status === 'completed' && seededRandom(seed++) > 0.3 ? '3' : null,
        score: status === 'completed' ? Math.floor(seededRandom(seed++) * 25) + 75 : status === 'failed' ? Math.floor(seededRandom(seed++) * 30) + 30 : null,
        result: status === 'completed' ? 'pass' : status === 'failed' ? 'fail' : status === 'needs_review' ? 'review' : null,
        attemptNo: status === 'failed' ? 2 : 1,
        location: hasDate ? (topic.lessonType === 'simulator' ? 'Тренажерный зал' : 'Аудитория 101') : '',
        simulatorCode: topic.lessonType === 'simulator' && hasDate ? 'FFS-A320-01' : '',
        evidenceType: status === 'completed' ? 'Instructor sign-off' : '',
        evidenceNumber: status === 'completed' ? `DOC-${String(id).padStart(4, '0')}` : '',
        instructorComment: status === 'failed' ? 'Необходима пересдача' : status === 'completed' ? 'Хороший результат' : '',
        internalNote: '',
        validated: status === 'completed' && seededRandom(seed++) > 0.3,
        validationDate: status === 'completed' ? `2025-${String(month).padStart(2, '0')}-${String(Math.min(day + 2, 28)).padStart(2, '0')}` : null,
        createdAt: '2025-01-15',
        updatedAt: hasDate ? `2025-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '2025-01-15',
      });
    }
  }
  return result;
}

export const userAssignments: UserTopicAssignment[] = generateAssignments();

export const trainingSessions: TrainingSession[] = [
  { id: 'ts-1', userId: '6', topicId: 'topic-23', sessionType: 'FFS', sessionName: 'Simulator Session 1', scenarioName: 'Normal takeoff and climb', sessionDate: '2025-03-10', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Хорошая координация', validated: true },
  { id: 'ts-2', userId: '6', topicId: 'topic-24', sessionType: 'FFS', sessionName: 'Simulator Session 2', scenarioName: 'ILS CAT II approach', sessionDate: '2025-03-15', startTime: '08:00', endTime: '14:00', durationHours: 6, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Точный заход', validated: true },
  { id: 'ts-3', userId: '7', topicId: 'topic-23', sessionType: 'FFS', sessionName: 'Simulator Session 1', scenarioName: 'Normal takeoff and climb', sessionDate: '2025-03-12', startTime: '14:00', endTime: '18:00', durationHours: 4, instructorId: '5', simulatorCode: 'FFS-A320-01', result: 'pass', comment: '', validated: true },
  { id: 'ts-4', userId: '8', topicId: 'topic-24', sessionType: 'FFS', sessionName: 'Simulator Session 2', scenarioName: 'ILS CAT I approach, crosswind', sessionDate: '2025-03-18', startTime: '08:00', endTime: '14:00', durationHours: 6, instructorId: '4', simulatorCode: 'FFS-B737-01', result: 'incomplete', comment: 'Нужна дополнительная тренировка', validated: false },
  { id: 'ts-5', userId: '9', topicId: 'topic-25', sessionType: 'FFS', sessionName: 'LOFT Scenario', scenarioName: 'LOFT: SVO-LED с отказом двигателя', sessionDate: '2025-03-20', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Отличная работа экипажа', validated: true },
  { id: 'ts-6', userId: '6', topicId: 'topic-18', sessionType: 'FFS', sessionName: 'Emergency: Engine failure', scenarioName: 'Отказ двигателя на взлёте V1', sessionDate: '2025-03-22', startTime: '14:00', endTime: '18:00', durationHours: 4, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Правильные действия', validated: true },
  { id: 'ts-7', userId: '10', topicId: 'topic-23', sessionType: 'FFS', sessionName: 'Simulator Session 1', scenarioName: 'Normal operations', sessionDate: '2025-03-25', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '4', simulatorCode: 'FFS-B737-01', result: 'pass', comment: '', validated: false },
  { id: 'ts-8', userId: '11', topicId: 'topic-19', sessionType: 'FFS', sessionName: 'Emergency: Fire in air', scenarioName: 'Пожар в грузовом отсеке', sessionDate: '2025-04-01', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '5', simulatorCode: 'FFS-A320-01', result: 'pass', comment: '', validated: true },
  { id: 'ts-9', userId: '12', topicId: 'topic-23', sessionType: 'FTD', sessionName: 'Procedure Trainer 1', scenarioName: 'Normal procedures review', sessionDate: '2025-04-03', startTime: '09:00', endTime: '12:00', durationHours: 3, instructorId: '5', simulatorCode: 'FTD-A320-01', result: 'pass', comment: '', validated: false },
  { id: 'ts-10', userId: '6', topicId: 'topic-27', sessionType: 'FFS', sessionName: 'LOFT сессия', scenarioName: 'LOFT: полный рейс SVO-IST', sessionDate: '2025-04-05', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Превосходная работа', validated: true },
  { id: 'ts-11', userId: '13', topicId: 'topic-24', sessionType: 'FFS', sessionName: 'Simulator Session 2', scenarioName: 'ILS CAT II, low visibility', sessionDate: '2025-04-07', startTime: '14:00', endTime: '20:00', durationHours: 6, instructorId: '4', simulatorCode: 'FFS-B737-01', result: 'fail', comment: 'Нестабилизированный заход', validated: false },
  { id: 'ts-12', userId: '7', topicId: 'topic-18', sessionType: 'FFS', sessionName: 'Emergency drill', scenarioName: 'Отказ двигателя в наборе', sessionDate: '2025-04-08', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: '', validated: true },
  { id: 'ts-13', userId: '14', topicId: 'topic-25', sessionType: 'FFS', sessionName: 'LOFT Scenario', scenarioName: 'LOFT: маршрут с погодными отклонениями', sessionDate: '2025-04-09', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '5', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Хорошее CRM', validated: true },
  { id: 'ts-14', userId: '16', topicId: 'topic-23', sessionType: 'FFS', sessionName: 'Simulator Session 1', scenarioName: 'Normal takeoff and climb', sessionDate: '2025-04-10', startTime: '14:00', endTime: '18:00', durationHours: 4, instructorId: '4', simulatorCode: 'FFS-B737-01', result: 'pass', comment: '', validated: false },
  { id: 'ts-15', userId: '6', topicId: 'topic-20', sessionType: 'Emergency Drill', sessionName: 'Тренировка деком пресс', scenarioName: 'Rapid decompression FL380', sessionDate: '2025-04-11', startTime: '09:00', endTime: '12:00', durationHours: 3, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Правильная последовательность действий', validated: true },
  { id: 'ts-16', userId: '8', topicId: 'topic-18', sessionType: 'FFS', sessionName: 'Emergency: Engine failure', scenarioName: 'Отказ двигателя ниже V1', sessionDate: '2025-04-12', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '4', simulatorCode: 'FFS-B737-01', result: 'pass', comment: 'Верное решение о прекращении взлёта', validated: true },
  { id: 'ts-17', userId: '15', topicId: 'topic-23', sessionType: 'FFS', sessionName: 'Simulator Session 1', scenarioName: 'Normal procedures', sessionDate: '2025-04-12', startTime: '14:00', endTime: '18:00', durationHours: 4, instructorId: '5', simulatorCode: 'FFS-A320-01', result: 'pass', comment: '', validated: false },
  { id: 'ts-18', userId: '17', topicId: 'topic-23', sessionType: 'FTD', sessionName: 'Procedure Trainer', scenarioName: 'Cockpit preparation and normal procedures', sessionDate: '2025-04-12', startTime: '09:00', endTime: '12:00', durationHours: 3, instructorId: '3', simulatorCode: 'FTD-A320-01', result: 'pass', comment: '', validated: false },
  { id: 'ts-19', userId: '9', topicId: 'topic-18', sessionType: 'FFS', sessionName: 'Emergency Procedures', scenarioName: 'Двойной отказ двигателя', sessionDate: '2025-04-14', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Выполнено на высоком уровне', validated: true },
  { id: 'ts-20', userId: '10', topicId: 'topic-24', sessionType: 'FFS', sessionName: 'Simulator Session 2', scenarioName: 'ILS approach + go-around', sessionDate: '2025-04-14', startTime: '14:00', endTime: '20:00', durationHours: 6, instructorId: '4', simulatorCode: 'FFS-B737-01', result: 'pass', comment: '', validated: false },
  { id: 'ts-21', userId: '6', topicId: 'topic-28', sessionType: 'Line Training', sessionName: 'Line Training Phase 1 - Leg 1', scenarioName: 'SVO-LED рейс', sessionDate: '2025-04-15', startTime: '06:00', endTime: '10:00', durationHours: 4, instructorId: '3', simulatorCode: '', result: 'pass', comment: 'Первый линейный полёт, хорошая подготовка', validated: true },
  { id: 'ts-22', userId: '6', topicId: 'topic-28', sessionType: 'Line Training', sessionName: 'Line Training Phase 1 - Leg 2', scenarioName: 'LED-SVO обратный рейс', sessionDate: '2025-04-15', startTime: '12:00', endTime: '16:00', durationHours: 4, instructorId: '3', simulatorCode: '', result: 'pass', comment: 'Уверенное пилотирование', validated: true },
  // Additional sessions for Volkov (id=6) for demo
  { id: 'ts-23', userId: '6', topicId: 'topic-25', sessionType: 'FFS', sessionName: 'Тренажер: уход на 2й круг', scenarioName: 'Go-around при нестабилизированном заходе', sessionDate: '2025-03-28', startTime: '08:00', endTime: '11:00', durationHours: 3, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Правильное решение об уходе', validated: true },
  { id: 'ts-24', userId: '6', topicId: 'topic-26', sessionType: 'FFS', sessionName: 'Тренажер: боковой ветер', scenarioName: 'Crosswind 25kt, gusty conditions', sessionDate: '2025-04-02', startTime: '14:00', endTime: '17:00', durationHours: 3, instructorId: '5', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Хорошая техника в сложных условиях', validated: true },
  { id: 'ts-25', userId: '6', topicId: 'topic-19', sessionType: 'FFS', sessionName: 'Emergency: Пожар в воздухе', scenarioName: 'Пожар двигателя на эшелоне', sessionDate: '2025-04-08', startTime: '08:00', endTime: '12:00', durationHours: 4, instructorId: '3', simulatorCode: 'FFS-A320-01', result: 'pass', comment: 'Быстрая реакция, правильный чеклист', validated: true },
  { id: 'ts-26', userId: '6', topicId: 'topic-29', sessionType: 'Line Training', sessionName: 'Line Training Phase 2 - Leg 1', scenarioName: 'SVO-AER рейс с пассажирами', sessionDate: '2025-04-20', startTime: '07:00', endTime: '11:00', durationHours: 4, instructorId: '3', simulatorCode: '', result: 'pass', comment: 'Уверенный линейный полёт', validated: false },
  { id: 'ts-27', userId: '6', topicId: 'topic-1', sessionType: 'Теория', sessionName: 'Авиационное законодательство', scenarioName: 'Лекция + семинар', sessionDate: '2025-02-10', startTime: '09:00', endTime: '13:00', durationHours: 4, instructorId: '5', simulatorCode: '', result: 'pass', comment: 'Активное участие', validated: true },
  { id: 'ts-28', userId: '6', topicId: 'topic-2', sessionType: 'Теория', sessionName: 'Метеорология в авиации', scenarioName: 'Лекция: METAR, TAF, SIGMET', sessionDate: '2025-02-15', startTime: '09:00', endTime: '15:00', durationHours: 6, instructorId: '5', simulatorCode: '', result: 'pass', comment: 'Хорошее понимание материала', validated: true },
  { id: 'ts-29', userId: '6', topicId: 'topic-9', sessionType: 'Теория', sessionName: 'Двигательная установка A320', scenarioName: 'CFM56 / PW: устройство, ограничения', sessionDate: '2025-02-20', startTime: '09:00', endTime: '15:00', durationHours: 6, instructorId: '3', simulatorCode: '', result: 'pass', comment: '', validated: true },
];

export const qualificationChecks: QualificationCheck[] = [
  { id: 'qc-1', userId: '6', checkType: 'Skill Check', checkDate: '2025-03-28', validUntil: '2026-03-28', examinerId: '3', result: 'pass', status: 'valid', documentNumber: 'SC-2025-001', comment: '' },
  { id: 'qc-2', userId: '7', checkType: 'Skill Check', checkDate: '2025-03-30', validUntil: '2026-03-30', examinerId: '5', result: 'pass', status: 'valid', documentNumber: 'SC-2025-002', comment: '' },
  { id: 'qc-3', userId: '8', checkType: 'Line Check', checkDate: '2025-02-15', validUntil: '2026-02-15', examinerId: '4', result: 'pass', status: 'valid', documentNumber: 'LC-2025-001', comment: '' },
  { id: 'qc-4', userId: '9', checkType: 'OPC', checkDate: '2025-04-05', validUntil: '2025-10-05', examinerId: '3', result: 'pass', status: 'valid', documentNumber: 'OPC-2025-001', comment: '' },
  { id: 'qc-5', userId: '9', checkType: 'LPC', checkDate: '2025-04-06', validUntil: '2026-04-06', examinerId: '3', result: 'pass', status: 'valid', documentNumber: 'LPC-2025-001', comment: '' },
  { id: 'qc-6', userId: '6', checkType: 'Medical Check', checkDate: '2025-01-20', validUntil: '2026-01-20', examinerId: '', result: 'pass', status: 'valid', documentNumber: 'MED-2025-001', comment: 'Class 1 valid' },
  { id: 'qc-7', userId: '14', checkType: 'OPC', checkDate: '2025-04-01', validUntil: '2025-10-01', examinerId: '5', result: 'pass', status: 'valid', documentNumber: 'OPC-2025-002', comment: '' },
  { id: 'qc-8', userId: '14', checkType: 'LPC', checkDate: '2024-11-15', validUntil: '2025-05-15', examinerId: '3', result: 'pass', status: 'expiring', documentNumber: 'LPC-2024-003', comment: 'Истекает через месяц' },
  { id: 'qc-9', userId: '13', checkType: 'Competency Review', checkDate: '2025-03-01', validUntil: '2025-09-01', examinerId: '4', result: 'pending', status: 'pending', documentNumber: '', comment: 'Ожидает завершения курса' },
  { id: 'qc-10', userId: '11', checkType: 'Medical Check', checkDate: '2024-06-15', validUntil: '2025-06-15', examinerId: '', result: 'pass', status: 'expiring', documentNumber: 'MED-2024-015', comment: '' },
  { id: 'qc-11', userId: '16', checkType: 'Recurrent Check', checkDate: '2025-01-10', validUntil: '2026-01-10', examinerId: '4', result: 'pass', status: 'valid', documentNumber: 'RC-2025-001', comment: '' },
  { id: 'qc-12', userId: '10', checkType: 'Skill Check', checkDate: '2025-03-15', validUntil: '2026-03-15', examinerId: '4', result: 'pass', status: 'valid', documentNumber: 'SC-2025-003', comment: '' },
  { id: 'qc-13', userId: '12', checkType: 'Medical Check', checkDate: '2025-02-01', validUntil: '2026-02-01', examinerId: '', result: 'pass', status: 'valid', documentNumber: 'MED-2025-005', comment: 'Class 1 valid' },
  { id: 'qc-14', userId: '15', checkType: 'Medical Check', checkDate: '2025-03-10', validUntil: '2026-03-10', examinerId: '', result: 'pass', status: 'valid', documentNumber: 'MED-2025-008', comment: 'Class 1 valid' },
  { id: 'qc-15', userId: '17', checkType: 'Medical Check', checkDate: '2024-12-15', validUntil: '2025-12-15', examinerId: '', result: 'pass', status: 'valid', documentNumber: 'MED-2024-022', comment: '' },
];

export const auditLogs: AuditLog[] = [
  { id: 'al-1', entityType: 'UserTopicAssignment', entityId: 'assign-1', actionType: 'update', fieldName: 'status', oldValue: 'in_progress', newValue: 'completed', changedBy: 'Козлова И.А.', changedAt: '2025-03-10T14:30:00', comment: 'Тема завершена после тренажерной сессии' },
  { id: 'al-2', entityType: 'UserTopicAssignment', entityId: 'assign-1', actionType: 'update', fieldName: 'score', oldValue: '', newValue: '92', changedBy: 'Козлова И.А.', changedAt: '2025-03-10T14:30:00', comment: '' },
  { id: 'al-3', entityType: 'UserTopicAssignment', entityId: 'assign-1', actionType: 'update', fieldName: 'validated', oldValue: 'false', newValue: 'true', changedBy: 'Козлова И.А.', changedAt: '2025-03-12T09:00:00', comment: 'Валидировано после проверки' },
  { id: 'al-4', entityType: 'TrainingSession', entityId: 'ts-4', actionType: 'update', fieldName: 'result', oldValue: 'incomplete', newValue: 'incomplete', changedBy: 'Федорова Е.В.', changedAt: '2025-03-18T15:00:00', comment: 'Назначена дополнительная сессия' },
  { id: 'al-5', entityType: 'QualificationCheck', entityId: 'qc-1', actionType: 'create', fieldName: '', oldValue: '', newValue: 'Skill Check created', changedBy: 'Козлова И.А.', changedAt: '2025-03-28T16:00:00', comment: 'Проверка навыков пройдена' },
  { id: 'al-6', entityType: 'UserTopicAssignment', entityId: 'assign-5', actionType: 'update', fieldName: 'status', oldValue: 'assigned', newValue: 'in_progress', changedBy: 'Сидоров М.К.', changedAt: '2025-04-01T10:00:00', comment: '' },
  { id: 'al-7', entityType: 'TrainingProgram', entityId: 'prog-1', actionType: 'update', fieldName: 'version', oldValue: '3.0', newValue: '3.1', changedBy: 'Иванова М.Д.', changedAt: '2025-01-10T09:00:00', comment: 'Обновление программы' },
  { id: 'al-8', entityType: 'UserTopicAssignment', entityId: 'assign-15', actionType: 'update', fieldName: 'status', oldValue: 'in_progress', newValue: 'failed', changedBy: 'Федорова Е.В.', changedAt: '2025-04-07T16:00:00', comment: 'Нестабилизированный заход' },
];

export const tests: Test[] = [
  { id: 'test-1', code: 'TST-GEN-001', title: 'Авиационное законодательство', description: 'Тест по основам авиационного права', category: 'Теоретический тест', programId: 'prog-1', aircraftType: 'Все', language: 'Русский', passScore: 75, timeLimitMinutes: 45, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 30, status: 'published' },
  { id: 'test-2', code: 'TST-MET-001', title: 'Метеорология в авиации', description: 'Тест по авиационной метеорологии', category: 'Теоретический тест', programId: 'prog-1', aircraftType: 'Все', language: 'Русский', passScore: 75, timeLimitMinutes: 60, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 40, status: 'published' },
  { id: 'test-3', code: 'TST-NAV-001', title: 'Навигация и FMS', description: 'Экзамен по навигации и работе с FMS', category: 'Экзамен', programId: 'prog-1', aircraftType: 'A320', language: 'Русский', passScore: 80, timeLimitMinutes: 90, maxAttempts: 2, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: false, requiresProctoring: true, questionsCount: 50, status: 'published' },
  { id: 'test-4', code: 'TST-SOP-001', title: 'SOP A320 Normal Procedures', description: 'Тест по стандартным процедурам A320', category: 'Тест по SOP', programId: 'prog-1', aircraftType: 'A320', language: 'Русский', passScore: 80, timeLimitMinutes: 60, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 35, status: 'published' },
  { id: 'test-5', code: 'TST-CRM-001', title: 'CRM Fundamentals', description: 'Тест по управлению ресурсами экипажа', category: 'Тест по CRM', programId: null, aircraftType: 'Все', language: 'Русский', passScore: 70, timeLimitMinutes: 30, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 20, status: 'published' },
  { id: 'test-6', code: 'TST-EMG-001', title: 'Аварийные процедуры', description: 'Тест по аварийным процедурам', category: 'Тест по безопасности', programId: 'prog-1', aircraftType: 'A320', language: 'Русский', passScore: 85, timeLimitMinutes: 45, maxAttempts: 2, shuffleQuestions: false, shuffleAnswers: true, active: true, selfStudyAvailable: false, requiresProctoring: true, questionsCount: 25, status: 'published' },
  { id: 'test-7', code: 'TST-SYS-001', title: 'Системы A320', description: 'Комплексный экзамен по системам A320', category: 'Экзамен', programId: 'prog-1', aircraftType: 'A320', language: 'Русский', passScore: 80, timeLimitMinutes: 120, maxAttempts: 2, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: false, requiresProctoring: true, questionsCount: 60, status: 'published' },
  { id: 'test-8', code: 'TST-DGR-001', title: 'Опасные грузы (DGR)', description: 'Тест по правилам перевозки опасных грузов', category: 'Тест по безопасности', programId: null, aircraftType: 'Все', language: 'Русский', passScore: 75, timeLimitMinutes: 30, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 20, status: 'published' },
  { id: 'test-9', code: 'TST-SEC-001', title: 'Авиационная безопасность (AVSEC)', description: 'Тест по авиационной безопасности', category: 'Тест по безопасности', programId: null, aircraftType: 'Все', language: 'Русский', passScore: 75, timeLimitMinutes: 30, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 25, status: 'published' },
  { id: 'test-10', code: 'TST-B737-SOP', title: 'SOP B737 Normal Procedures', description: 'Тест по стандартным процедурам B737', category: 'Тест по SOP', programId: 'prog-2', aircraftType: 'B737', language: 'Русский', passScore: 80, timeLimitMinutes: 60, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 35, status: 'published' },
  { id: 'test-11', code: 'TST-HF-001', title: 'Human Factors', description: 'Тест по человеческому фактору', category: 'Теоретический тест', programId: null, aircraftType: 'Все', language: 'Русский', passScore: 70, timeLimitMinutes: 30, maxAttempts: 3, shuffleQuestions: true, shuffleAnswers: true, active: true, selfStudyAvailable: true, requiresProctoring: false, questionsCount: 20, status: 'published' },
  { id: 'test-12', code: 'TST-COM-001', title: 'Радиообмен ICAO', description: 'Экзамен по фразеологии радиообмена', category: 'Экзамен', programId: null, aircraftType: 'Все', language: 'English', passScore: 80, timeLimitMinutes: 45, maxAttempts: 2, shuffleQuestions: false, shuffleAnswers: false, active: true, selfStudyAvailable: false, requiresProctoring: true, questionsCount: 30, status: 'published' },
];

export const testAttempts: TestAttempt[] = [
  { id: 'ta-1', testId: 'test-1', testTitle: 'Авиационное законодательство', userId: '6', userName: 'Волков Д.И.', assignmentId: '', startedAt: '2025-02-10T09:00:00', submittedAt: '2025-02-10T09:38:00', score: 82, percentage: 82, passed: true, durationMinutes: 38, attemptNo: 1, reviewedBy: 'Козлова И.А.', reviewComment: '' },
  { id: 'ta-2', testId: 'test-2', testTitle: 'Метеорология в авиации', userId: '6', userName: 'Волков Д.И.', assignmentId: '', startedAt: '2025-02-15T10:00:00', submittedAt: '2025-02-15T10:52:00', score: 78, percentage: 78, passed: true, durationMinutes: 52, attemptNo: 1, reviewedBy: 'Козлова И.А.', reviewComment: '' },
  { id: 'ta-3', testId: 'test-4', testTitle: 'SOP A320 Normal Procedures', userId: '6', userName: 'Волков Д.И.', assignmentId: '', startedAt: '2025-03-05T09:00:00', submittedAt: '2025-03-05T09:55:00', score: 88, percentage: 88, passed: true, durationMinutes: 55, attemptNo: 1, reviewedBy: 'Козлова И.А.', reviewComment: 'Отлично' },
  { id: 'ta-4', testId: 'test-1', testTitle: 'Авиационное законодательство', userId: '7', userName: 'Новиков С.П.', assignmentId: '', startedAt: '2025-02-10T09:00:00', submittedAt: '2025-02-10T09:40:00', score: 68, percentage: 68, passed: false, durationMinutes: 40, attemptNo: 1, reviewedBy: 'Козлова И.А.', reviewComment: 'Недостаточно. Пересдача.' },
  { id: 'ta-5', testId: 'test-1', testTitle: 'Авиационное законодательство', userId: '7', userName: 'Новиков С.П.', assignmentId: '', startedAt: '2025-02-20T09:00:00', submittedAt: '2025-02-20T09:35:00', score: 79, percentage: 79, passed: true, durationMinutes: 35, attemptNo: 2, reviewedBy: 'Козлова И.А.', reviewComment: '' },
  { id: 'ta-6', testId: 'test-5', testTitle: 'CRM Fundamentals', userId: '8', userName: 'Морозова А.В.', assignmentId: '', startedAt: '2025-03-01T14:00:00', submittedAt: '2025-03-01T14:25:00', score: 85, percentage: 85, passed: true, durationMinutes: 25, attemptNo: 1, reviewedBy: 'Федорова Е.В.', reviewComment: '' },
  { id: 'ta-7', testId: 'test-6', testTitle: 'Аварийные процедуры', userId: '9', userName: 'Соколов М.А.', assignmentId: '', startedAt: '2025-04-01T09:00:00', submittedAt: '2025-04-01T09:42:00', score: 92, percentage: 92, passed: true, durationMinutes: 42, attemptNo: 1, reviewedBy: 'Козлова И.А.', reviewComment: 'Отличный результат' },
  { id: 'ta-8', testId: 'test-7', testTitle: 'Системы A320', userId: '6', userName: 'Волков Д.И.', assignmentId: '', startedAt: '2025-03-20T09:00:00', submittedAt: '2025-03-20T10:45:00', score: 85, percentage: 85, passed: true, durationMinutes: 105, attemptNo: 1, reviewedBy: 'Сидоров М.К.', reviewComment: '' },
  { id: 'ta-9', testId: 'test-8', testTitle: 'Опасные грузы (DGR)', userId: '10', userName: 'Кузнецов П.О.', assignmentId: '', startedAt: '2025-03-10T14:00:00', submittedAt: '2025-03-10T14:28:00', score: 80, percentage: 80, passed: true, durationMinutes: 28, attemptNo: 1, reviewedBy: 'Федорова Е.В.', reviewComment: '' },
  { id: 'ta-10', testId: 'test-3', testTitle: 'Навигация и FMS', userId: '6', userName: 'Волков Д.И.', assignmentId: '', startedAt: '2025-04-05T09:00:00', submittedAt: '2025-04-05T10:25:00', score: 86, percentage: 86, passed: true, durationMinutes: 85, attemptNo: 1, reviewedBy: 'Козлова И.А.', reviewComment: '' },
  { id: 'ta-11', testId: 'test-5', testTitle: 'CRM Fundamentals', userId: '11', userName: 'Лебедева О.Н.', assignmentId: '', startedAt: '2025-03-15T09:00:00', submittedAt: '2025-03-15T09:22:00', score: 90, percentage: 90, passed: true, durationMinutes: 22, attemptNo: 1, reviewedBy: 'Сидоров М.К.', reviewComment: '' },
  { id: 'ta-12', testId: 'test-9', testTitle: 'Авиационная безопасность (AVSEC)', userId: '12', userName: 'Егоров В.А.', assignmentId: '', startedAt: '2025-04-08T14:00:00', submittedAt: '2025-04-08T14:26:00', score: 76, percentage: 76, passed: true, durationMinutes: 26, attemptNo: 1, reviewedBy: 'Козлова И.А.', reviewComment: '' },
];

export const notifications: Notification[] = [
  { id: 'n-1', type: 'expiring_check', title: 'Истекает срок LPC', message: 'LPC для Андреева Н.П. истекает 15.05.2025', recipientUserId: '1', recipientName: 'Петров А.С.', priority: 'high', status: 'unread', relatedEntityType: 'QualificationCheck', relatedEntityId: 'qc-8', createdAt: '2025-04-10T08:00:00', readAt: null },
  { id: 'n-2', type: 'overdue_topic', title: 'Просрочена обязательная тема', message: 'Тема "Навигация и FMS" просрочена для Новикова С.П.', recipientUserId: '3', recipientName: 'Козлова И.А.', priority: 'high', status: 'unread', relatedEntityType: 'UserTopicAssignment', relatedEntityId: 'assign-5', createdAt: '2025-04-09T10:00:00', readAt: null },
  { id: 'n-3', type: 'failed_test', title: 'Тест не пройден', message: 'Морозова А.В. не прошла тест по системам B737', recipientUserId: '4', recipientName: 'Федорова Е.В.', priority: 'medium', status: 'read', relatedEntityType: 'TestAttempt', relatedEntityId: 'ta-6', createdAt: '2025-04-08T15:00:00', readAt: '2025-04-08T16:30:00' },
  { id: 'n-4', type: 'validation_required', title: 'Требуется валидация', message: '5 записей прохождения тем ожидают валидации', recipientUserId: '3', recipientName: 'Козлова И.А.', priority: 'medium', status: 'unread', relatedEntityType: 'UserTopicAssignment', relatedEntityId: '', createdAt: '2025-04-10T09:00:00', readAt: null },
  { id: 'n-5', type: 'new_training', title: 'Назначено обучение', message: 'Вам назначена программа CRM Recurrent 2025', recipientUserId: '12', recipientName: 'Егоров В.А.', priority: 'medium', status: 'unread', relatedEntityType: 'TrainingProgram', relatedEntityId: 'prog-4', createdAt: '2025-04-07T08:00:00', readAt: null },
  { id: 'n-6', type: 'schedule_change', title: 'Изменение расписания', message: 'Занятие по SOP перенесено на 21.04', recipientUserId: '6', recipientName: 'Волков Д.И.', priority: 'low', status: 'read', relatedEntityType: 'ScheduledLesson', relatedEntityId: 'les-6', createdAt: '2025-04-06T14:00:00', readAt: '2025-04-06T15:00:00' },
  { id: 'n-7', type: 'program_completed', title: 'Программа завершена', message: 'Соколов М.А. завершил программу A320 Recurrent', recipientUserId: '2', recipientName: 'Иванова М.Д.', priority: 'low', status: 'read', relatedEntityType: 'TrainingProgram', relatedEntityId: 'prog-3', createdAt: '2025-04-05T17:00:00', readAt: '2025-04-06T08:00:00' },
  { id: 'n-8', type: 'expiring_check', title: 'Истекает Medical Check', message: 'Medical Check для Лебедевой О.Н. истекает 15.06.2025', recipientUserId: '1', recipientName: 'Петров А.С.', priority: 'medium', status: 'unread', relatedEntityType: 'QualificationCheck', relatedEntityId: 'qc-10', createdAt: '2025-04-10T08:00:00', readAt: null },
  { id: 'n-9', type: 'validation_required', title: 'Тренировка не валидирована', message: 'Тренажерная сессия Кузнецова П.О. ожидает валидации 3+ дней', recipientUserId: '4', recipientName: 'Федорова Е.В.', priority: 'medium', status: 'unread', relatedEntityType: 'TrainingSession', relatedEntityId: 'ts-7', createdAt: '2025-04-10T08:00:00', readAt: null },
  { id: 'n-10', type: 'new_training', title: 'Новая тренажерная сессия', message: 'Назначена тренажерная сессия на 17.04', recipientUserId: '6', recipientName: 'Волков Д.И.', priority: 'low', status: 'unread', relatedEntityType: 'ScheduledLesson', relatedEntityId: 'les-4', createdAt: '2025-04-10T10:00:00', readAt: null },
  { id: 'n-11', type: 'overdue_topic', title: 'Просрочена тема по CRM', message: 'CRM Fundamentals просрочена для Романовой Т.С.', recipientUserId: '4', recipientName: 'Федорова Е.В.', priority: 'high', status: 'unread', relatedEntityType: 'UserTopicAssignment', relatedEntityId: '', createdAt: '2025-04-11T08:00:00', readAt: null },
  { id: 'n-12', type: 'failed_test', title: 'Тренажерная сессия не зачтена', message: 'Романова Т.С.: нестабилизированный заход на FFS', recipientUserId: '4', recipientName: 'Федорова Е.В.', priority: 'high', status: 'unread', relatedEntityType: 'TrainingSession', relatedEntityId: 'ts-11', createdAt: '2025-04-07T16:00:00', readAt: null },
  { id: 'n-13', type: 'expiring_check', title: 'Предстоящая проверка OPC', message: 'OPC для Соколова М.А. запланирован на 05.10.2025', recipientUserId: '3', recipientName: 'Козлова И.А.', priority: 'low', status: 'read', relatedEntityType: 'QualificationCheck', relatedEntityId: 'qc-4', createdAt: '2025-04-05T08:00:00', readAt: '2025-04-05T10:00:00' },
  { id: 'n-14', type: 'validation_required', title: 'Line Training не валидирован', message: 'Line Training Phase 1 для Волкова Д.И. ожидает финальной валидации', recipientUserId: '3', recipientName: 'Козлова И.А.', priority: 'medium', status: 'unread', relatedEntityType: 'TrainingSession', relatedEntityId: 'ts-21', createdAt: '2025-04-12T08:00:00', readAt: null },
  { id: 'n-15', type: 'schedule_change', title: 'Новое занятие в расписании', message: 'Добавлено занятие EMG-DRILL для группы EMG-DRILL-G1 на 25.04', recipientUserId: '6', recipientName: 'Волков Д.И.', priority: 'low', status: 'unread', relatedEntityType: 'ScheduledLesson', relatedEntityId: 'les-23', createdAt: '2025-04-12T09:00:00', readAt: null },
  { id: 'n-16', type: 'new_training', title: 'Назначена Emergency Drill', message: 'Вам назначена программа Emergency Procedures Drill', recipientUserId: '15', recipientName: 'Захарова Ю.Д.', priority: 'medium', status: 'unread', relatedEntityType: 'TrainingProgram', relatedEntityId: 'prog-6', createdAt: '2025-04-11T08:00:00', readAt: null },
];

export const automationRules: AutomationRule[] = [
  { id: 'rule-1', name: 'Уведомление об истечении допуска', description: 'За 30 дней до окончания допуска отправить уведомление', triggerType: 'schedule', condition: 'validUntil <= today + 30 days', action: 'send_notification', recipientType: 'admin + instructor', active: true, checkFrequency: 'daily', lastRun: '2025-04-12T06:00:00' },
  { id: 'rule-2', name: 'Пометить просроченные темы', description: 'Если обязательная тема не завершена до дедлайна — пометить overdue', triggerType: 'schedule', condition: 'dueDate < today AND status != completed', action: 'mark_overdue', recipientType: 'instructor', active: true, checkFrequency: 'daily', lastRun: '2025-04-12T06:00:00' },
  { id: 'rule-3', name: 'Пересдача после провала теста', description: 'Если тест провален — назначить пересдачу через 7 дней', triggerType: 'event', condition: 'test.passed = false', action: 'schedule_retake', recipientType: 'student', active: true, checkFrequency: 'on_event', lastRun: '2025-04-08T15:00:00' },
  { id: 'rule-4', name: 'Напоминание о невалидированных записях', description: 'Если тема завершена, но не валидирована 3 дня', triggerType: 'schedule', condition: 'status = completed AND validated = false AND updatedAt <= today - 3', action: 'send_notification', recipientType: 'instructor', active: true, checkFrequency: 'daily', lastRun: '2025-04-12T06:00:00' },
  { id: 'rule-5', name: 'Завершение программы', description: 'Если все обязательные темы завершены — изменить статус подготовки', triggerType: 'event', condition: 'all required topics completed', action: 'update_qualification_status', recipientType: 'training_manager', active: true, checkFrequency: 'on_event', lastRun: '2025-04-05T17:00:00' },
  { id: 'rule-6', name: 'Уведомление о Medical Check', description: 'За 60 дней до истечения медицинского заключения', triggerType: 'schedule', condition: 'checkType = Medical AND validUntil <= today + 60', action: 'send_notification', recipientType: 'admin + pilot', active: true, checkFrequency: 'weekly', lastRun: '2025-04-07T06:00:00' },
  { id: 'rule-7', name: 'Auto-assign recurrent training', description: 'За 90 дней до окончания периодической подготовки назначить recurrent', triggerType: 'schedule', condition: 'trainingEndDate <= today + 90', action: 'assign_program', recipientType: 'training_manager', active: false, checkFrequency: 'weekly', lastRun: null },
];

export const workflowTasks: WorkflowTask[] = [
  { id: 'wt-1', taskType: 'Validate topic completion', entityType: 'UserTopicAssignment', entityId: 'assign-3', entityName: 'Навигация и FMS — Волков Д.И.', assignedTo: '3', assignedToName: 'Козлова И.А.', dueDate: '2025-04-15', priority: 'high', status: 'pending', comment: 'Ожидает валидации после экзамена', createdAt: '2025-04-10T09:00:00' },
  { id: 'wt-2', taskType: 'Review failed test', entityType: 'TestAttempt', entityId: 'ta-4', entityName: 'Законодательство — Новиков С.П. (попытка 1)', assignedTo: '3', assignedToName: 'Козлова И.А.', dueDate: '2025-04-12', priority: 'medium', status: 'completed', comment: 'Назначена пересдача', createdAt: '2025-02-10T15:00:00' },
  { id: 'wt-3', taskType: 'Approve schedule changes', entityType: 'ScheduledLesson', entityId: 'les-6', entityName: 'SOP — Группа B737-INIT-G1', assignedTo: '2', assignedToName: 'Иванова М.Д.', dueDate: '2025-04-14', priority: 'low', status: 'completed', comment: 'Перенос согласован', createdAt: '2025-04-06T14:00:00' },
  { id: 'wt-4', taskType: 'Confirm qualification status', entityType: 'User', entityId: '9', entityName: 'Соколов М.А. — A320 Recurrent', assignedTo: '2', assignedToName: 'Иванова М.Д.', dueDate: '2025-04-20', priority: 'medium', status: 'pending', comment: 'Проверить завершение всех модулей', createdAt: '2025-04-05T17:00:00' },
  { id: 'wt-5', taskType: 'Upload evidence document', entityType: 'QualificationCheck', entityId: 'qc-1', entityName: 'Skill Check — Волков Д.И.', assignedTo: '3', assignedToName: 'Козлова И.А.', dueDate: '2025-04-15', priority: 'low', status: 'pending', comment: 'Загрузить скан протокола проверки', createdAt: '2025-03-28T17:00:00' },
  { id: 'wt-6', taskType: 'Validate topic completion', entityType: 'TrainingSession', entityId: 'ts-7', entityName: 'Simulator Session 1 — Кузнецов П.О.', assignedTo: '4', assignedToName: 'Федорова Е.В.', dueDate: '2025-04-14', priority: 'medium', status: 'pending', comment: 'Валидировать результат тренажера', createdAt: '2025-03-25T15:00:00' },
  { id: 'wt-7', taskType: 'Review failed test', entityType: 'TrainingSession', entityId: 'ts-11', entityName: 'FFS Session — Романова Т.С.', assignedTo: '4', assignedToName: 'Федорова Е.В.', dueDate: '2025-04-14', priority: 'high', status: 'pending', comment: 'Проанализировать нестабилизированный заход, назначить доп. сессию', createdAt: '2025-04-07T16:00:00' },
  { id: 'wt-8', taskType: 'Confirm qualification status', entityType: 'User', entityId: '11', entityName: 'Лебедева О.Н. — Pending Review', assignedTo: '3', assignedToName: 'Козлова И.А.', dueDate: '2025-04-18', priority: 'medium', status: 'in_progress', comment: 'Проверяются оставшиеся темы', createdAt: '2025-04-08T09:00:00' },
  { id: 'wt-9', taskType: 'Upload evidence document', entityType: 'QualificationCheck', entityId: 'qc-4', entityName: 'OPC — Соколов М.А.', assignedTo: '3', assignedToName: 'Козлова И.А.', dueDate: '2025-04-20', priority: 'low', status: 'pending', comment: 'Загрузить протокол OPC', createdAt: '2025-04-05T17:00:00' },
  { id: 'wt-10', taskType: 'Validate topic completion', entityType: 'UserTopicAssignment', entityId: '', entityName: 'Emergency procedures — Лебедева О.Н.', assignedTo: '5', assignedToName: 'Сидоров М.К.', dueDate: '2025-04-16', priority: 'medium', status: 'pending', comment: 'Подтвердить прохождение аварийных процедур', createdAt: '2025-04-01T12:00:00' },
  { id: 'wt-11', taskType: 'Review failed test', entityType: 'TrainingSession', entityId: 'ts-4', entityName: 'FFS B737 — Морозова А.В.', assignedTo: '4', assignedToName: 'Федорова Е.В.', dueDate: '2025-04-15', priority: 'high', status: 'in_progress', comment: 'Анализ результатов, планирование дополнительной сессии', createdAt: '2025-03-18T16:00:00' },
];

export const references: Record<string, ReferenceItem[]> = {
  aircraftTypes: [
    { id: 'ac-1', code: 'A320', name: 'Airbus A320', description: 'A320 family (A318/A319/A320/A321)', active: true },
    { id: 'ac-2', code: 'B737', name: 'Boeing 737', description: 'B737 NG / MAX', active: true },
    { id: 'ac-3', code: 'A330', name: 'Airbus A330', description: 'A330-200/300', active: false },
  ],
  locations: [
    { id: 'loc-1', code: 'SVO', name: 'Москва (Шереметьево)', description: 'Основная база', active: true },
    { id: 'loc-2', code: 'LED', name: 'Санкт-Петербург (Пулково)', description: 'Филиал', active: true },
    { id: 'loc-3', code: 'VKO', name: 'Москва (Внуково)', description: 'Дополнительная база', active: true },
  ],
  simulators: [
    { id: 'sim-1', code: 'FFS-A320-01', name: 'Full Flight Simulator A320 #1', description: 'CAE 7000XR, Level D', active: true },
    { id: 'sim-2', code: 'FFS-B737-01', name: 'Full Flight Simulator B737 #1', description: 'L3Harris RealitySeven, Level D', active: true },
    { id: 'sim-3', code: 'FTD-A320-01', name: 'Flight Training Device A320', description: 'Level 2 FTD', active: true },
    { id: 'sim-4', code: 'FFS-A320-02', name: 'Full Flight Simulator A320 #2', description: 'CAE 7000XR, Level D (установка)', active: false },
  ],
  classrooms: [
    { id: 'cls-1', code: 'AUD-101', name: 'Аудитория 101', description: 'Лекционный зал, 40 мест', active: true },
    { id: 'cls-2', code: 'AUD-102', name: 'Аудитория 102', description: 'Учебный класс, 20 мест', active: true },
    { id: 'cls-3', code: 'AUD-103', name: 'Аудитория 103', description: 'Учебный класс, 20 мест', active: true },
    { id: 'cls-4', code: 'AUD-201', name: 'Аудитория 201', description: 'Компьютерный класс CBT, 15 мест', active: true },
    { id: 'cls-5', code: 'AUD-301', name: 'Аудитория 301', description: 'Конференц-зал, 60 мест', active: true },
  ],
  departments: [
    { id: 'dep-1', code: 'UTC', name: 'УТЦ', description: 'Учебно-тренировочный центр', active: true },
    { id: 'dep-2', code: 'FLT', name: 'Летная служба', description: 'Летная служба авиакомпании', active: true },
    { id: 'dep-3', code: 'SAF', name: 'Безопасность полетов', description: 'Отдел безопасности полетов', active: true },
    { id: 'dep-4', code: 'QA', name: 'Контроль качества', description: 'Отдел контроля качества', active: true },
  ],
};

// Legacy compat
export const topics = programTopics;
