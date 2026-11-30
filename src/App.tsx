import { useState } from 'react';
import { ExamCard } from './components/ExamCard';
import { HeaderBar } from './components/HeaderBar';
import { IosInstallModal } from './components/IosInstallModal';
import { NoteModal } from './components/NoteModal';
import { ReminderBanner } from './components/ReminderBanner';
import { SearchToolbar } from './components/SearchToolbar';
import { UploadDropzone } from './components/UploadDropzone';
import { useExamSchedule } from './hooks/useExamSchedule';
import { useExamSearch } from './hooks/useExamSearch';
import { useNotifications, type UpcomingReminder } from './hooks/useNotifications';
import { usePwaInstall } from './hooks/usePwaInstall';
import type { ExamNote, ExamRecord, FilterTab } from './types/exam';
import { buildIcsContent, downloadIcsFile } from './utils/icsExporter';

interface ScheduleViewProps {
  visibleRecords: ExamRecord[];
  totalCount: number;
  pinnedCount: number;
  notes: Record<string, ExamNote>;
  query: string;
  activeTab: FilterTab;
  uploadError: string | null;
  reminders: UpcomingReminder[];
  notifyEnabled: boolean;
  onQueryChange: (value: string) => void;
  onTabChange: (tab: FilterTab) => void;
  onExportIcs: () => void;
  onEnableNotifications: () => Promise<boolean>;
  onOpenNote: (record: ExamRecord) => void;
}

function ScheduleView({
  visibleRecords,
  totalCount,
  pinnedCount,
  notes,
  query,
  activeTab,
  uploadError,
  reminders,
  notifyEnabled,
  onQueryChange,
  onTabChange,
  onExportIcs,
  onEnableNotifications,
  onOpenNote,
}: ScheduleViewProps) {
  const emptyMessage =
    activeTab === 'pinned' && pinnedCount === 0
      ? 'Bạn chưa note môn thi nào. Bấm "+ Note" ở môn bạn thi để lưu và nhận nhắc lịch.'
      : 'Không tìm thấy môn thi nào khớp với từ khóa tìm kiếm.';

  return (
    <>
      <ReminderBanner
        reminders={reminders}
        notifyEnabled={notifyEnabled}
        onEnableNotifications={onEnableNotifications}
      />
      <SearchToolbar
        query={query}
        activeTab={activeTab}
        totalCount={totalCount}
        pinnedCount={pinnedCount}
        onQueryChange={onQueryChange}
        onTabChange={onTabChange}
        onExportIcs={onExportIcs}
      />
      {uploadError ? (
        <p className="error-text" role="alert">
          {uploadError}
        </p>
      ) : null}
      <p className="result-count" aria-live="polite">
        {activeTab === 'pinned'
          ? `Đang hiển thị ${visibleRecords.length}/${pinnedCount} môn trong Lịch thi của tôi (sắp xếp ngày thi trước lên đầu)`
          : `Hiển thị ${visibleRecords.length} môn thi (sắp xếp ngày thi trước lên đầu)`}
      </p>
      {visibleRecords.length === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <section className="exam-list" aria-label="Danh sách lịch thi">
          {visibleRecords.map((record) => (
            <ExamCard
              key={record.id}
              record={record}
              note={notes[record.id]}
              onOpenNote={onOpenNote}
            />
          ))}
        </section>
      )}
    </>
  );
}

/**
 * Root application coordinating Excel schedule import, search, chronological view, notes, and PWA install.
 */
export function App() {
  const schedule = useExamSchedule();
  const pwa = usePwaInstall();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [editingExam, setEditingExam] = useState<ExamRecord | null>(null);

  const records = schedule.summary?.records ?? [];
  const { visibleRecords, pinnedRecords, pinnedCount } = useExamSearch(
    records,
    schedule.notes,
    query,
    activeTab
  );
  const { upcomingReminders, notifyEnabled, enableBrowserNotifications } =
    useNotifications(records, schedule.notes);

  return (
    <div className="app-shell">
      <HeaderBar
        fileName={schedule.summary?.fileName ?? null}
        totalCount={records.length}
        hasSourceUrl={Boolean(schedule.summary?.sourceUrl)}
        isParsing={schedule.isParsing}
        canInstall={pwa.canInstall}
        onInstallApp={() => void pwa.triggerInstall()}
        onRefreshUrl={() => void schedule.refreshFromUrl()}
        onReplaceFile={schedule.importFile}
        onResetToUpload={() => {
          schedule.clearSchedule();
          setQuery('');
          setActiveTab('all');
        }}
      />
      {pwa.isOffline ? (
        <p className="offline-pill" role="status">
          Đang ngoại tuyến — Dữ liệu đã lưu vẫn tra cứu bình thường
        </p>
      ) : null}
      <main>
        {!schedule.summary ? (
          <UploadDropzone
            isParsing={schedule.isParsing}
            error={schedule.uploadError}
            onSelectFile={schedule.importFile}
            onImportUrl={schedule.importFromUrl}
          />
        ) : (
          <ScheduleView
            visibleRecords={visibleRecords}
            totalCount={records.length}
            pinnedCount={pinnedCount}
            notes={schedule.notes}
            query={query}
            activeTab={activeTab}
            uploadError={schedule.uploadError}
            reminders={upcomingReminders}
            notifyEnabled={notifyEnabled}
            onQueryChange={setQuery}
            onTabChange={(tab) => {
              setActiveTab(tab);
              setQuery('');
            }}
            onExportIcs={() =>
              downloadIcsFile(buildIcsContent(pinnedRecords, schedule.notes))
            }
            onEnableNotifications={enableBrowserNotifications}
            onOpenNote={setEditingExam}
          />
        )}
      </main>
      {editingExam ? (
        <NoteModal
          record={editingExam}
          existingNote={schedule.notes[editingExam.id]}
          notifyEnabled={notifyEnabled}
          onSave={schedule.saveNote}
          onRemove={schedule.removeNote}
          onEnableNotifications={enableBrowserNotifications}
          onClose={() => setEditingExam(null)}
        />
      ) : null}
      {pwa.showIosGuide ? <IosInstallModal onClose={pwa.closeIosGuide} /> : null}
    </div>
  );
}
