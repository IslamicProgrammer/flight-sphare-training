# Модуль VII — Личное дело

Новый раздел в админке. Доступ: admin, training_manager, auditor.

## Навигация
- Добавить пункт `VII. Личное дело` в `AppLayout.tsx` (после KPI), иконка `Folder`.
- Маршруты в `App.tsx`:
  - `/personal-file` → список пилотов
  - `/personal-file/:source/:id` → карточка одного пилота (`source = airbus | boeing`)

## 1. Список пилотов (`PersonalFile.tsx`)
- Поиск по ФИО / таб. номер.
- Табы **Airbus / Boeing** (как в Модуле 1).
- Сетка карточек: ФИО, должность, таб.№, тип ВС, бейдж со статусом документов (берём из `pilot_documents_*`: красный если есть просроченные, янтарный — истекает в 30 дней, зелёный — ок). Клик → детальная.

## 2. Детальная карточка (`PersonalFileDetail.tsx`)
Шапка: ФИО, должность, таб.№, тип ВС, кнопка «Назад».

### 2.1. Документы и даты (из Модуля 1)
Красивая таблица: документ · номер · выдан · действителен до · статус (просрочен / истекает / актуален). Источник — соответствующая запись `pilot_documents_airbus|boeing`, столбцы как в `DOC_COLS_AIRBUS/BOEING`.

### 2.2. План подготовки
Roadmap-блок: ближайшие запланированные подготовки/проверки (по датам истечения documents → авто-генерация плана: «КПК ЛС истекает 12.03 → запланировать SIM Check»). Используем те же даты, демо-логика.

### 2.3. Статистика по формам (Модуль 3)
- Из набора форм Модуля 3 (`AnalyticsModule.FORMS`) показываем **только те, по которым у человека есть хотя бы одна запись** (для демо — детерминированный mock по hash(ФИО+formId), чтобы у одних было больше, у других меньше).
- На каждую форму карточка: число попыток, pass/fail, средний балл, мини-бар по секциям.
- Две кнопки под карточкой:
  - **«Посмотреть в сравнении»** → открывает диалог с таблицей попыток (дата · экзаменатор · итог · оценки секций), стилистика как в `ExamReport`.
  - **«Все формы этого типа»** → переход в `/analytics-module/form-analytics?form=<id>` (уже существующий маршрут).

### 2.4. Документы (PDF)
- Загрузка PDF: трудовой договор, медкнижка, копии лицензий и т.п.
- Хранение: Supabase Storage, бакет `personal-files` (создать публичный бакет миграцией + RLS на storage.objects «public can manage»).
- Таблица `personal_file_documents`: `id, source, pilot_id, title, file_path, mime_type, uploaded_at` + RLS public CRUD (соответствует текущему шаблону остальных таблиц).
- UI: список загруженных PDF (название, дата, размер, открыть/скачать/удалить) + dropzone «Загрузить PDF».

### 2.5. KPI (Модуль 6) по пилоту
4 вкладки внутри блока: **Time · Routes · 3×3 · FFS · Отпуск**.
- Time — выборка из `kpi_time_records` по ФИО, помесячная таблица + сумма.
- Routes — последние полёты из `kpi_flights` по ФИО (дата, рейс, маршрут, ВС, налёт).
- 3×3 — `kpi_three_by_three_records` по ФИО (взлёты/посадки помесячно).
- FFS — `ffs_records` + `ffs_future_records` по ФИО (тип, грейд, действует до).
- Отпуск — `emarket_settings` + расчёт через `vacationRules` (используем уже существующую логику).

## Технические заметки
- Подбор записи по `full_name` (тримминг + lower-case), как в KPI-модуле.
- Карточки документов используют tokens из дизайн-системы (`text-foreground`, `bg-card`, `border-border`).
- Mock-данные форм генерируются детерминированно через простой хеш ФИО → seed для PRNG.
- Никаких изменений в существующих модулях (только добавление новых файлов + один пункт меню + 2 маршрута + 1 миграция).

## Файлы
- new: `src/pages/PersonalFile.tsx`
- new: `src/pages/PersonalFileDetail.tsx`
- new: `src/components/personal-file/DocumentsTable.tsx`
- new: `src/components/personal-file/FormsStatsBlock.tsx`
- new: `src/components/personal-file/PdfDocumentsBlock.tsx`
- new: `src/components/personal-file/KpiPersonalBlock.tsx`
- edit: `src/App.tsx` (2 маршрута)
- edit: `src/components/AppLayout.tsx` (пункт меню)
- migration: бакет `personal-files` + таблица `personal_file_documents` с RLS
