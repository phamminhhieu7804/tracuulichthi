import { useEffect, useState } from 'react';
import type { ExamNote, ExamRecord } from '../types/exam';

interface NoteModalProps {
  record: ExamRecord;
  existingNote: ExamNote | undefined;
  notifyEnabled: boolean;
  onSave: (note: ExamNote) => void;
  onRemove: (examId: string) => void;
  onEnableNotifications: () => Promise<boolean>;
  onClose: () => void;
}

const REMIND_OPTIONS = [
  { days: 0, label: 'Đúng ngày thi' },
  { days: 1, label: 'Trước 1 ngày' },
  { days: 3, label: 'Trước 3 ngày' },
  { days: 7, label: 'Trước 7 ngày' },
];

function toggleDayOption(current: number[], day: number): number[] {
  return current.includes(day)
    ? current.filter((item) => item !== day)
    : [...current, day].sort((a, b) => b - a);
}

interface ReminderSelectorProps {
  remindDays: number[];
  notifyEnabled: boolean;
  onToggleDay: (day: number) => void;
  onEnableNotifications: () => Promise<boolean>;
}

function ReminderSelector({
  remindDays,
  notifyEnabled,
  onToggleDay,
  onEnableNotifications,
}: ReminderSelectorProps) {
  return (
    <>
      <div className="field-group">
        <span className="field-label">Mốc thông báo nhắc ngày</span>
        <div className="reminder-chips">
          {REMIND_OPTIONS.map((opt) => {
            const selected = remindDays.includes(opt.days);
            return (
              <button
                key={opt.days}
                type="button"
                className={`chip-btn ${selected ? 'is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => onToggleDay(opt.days)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
      {!notifyEnabled && typeof window !== 'undefined' && 'Notification' in window ? (
        <div className="field-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void onEnableNotifications()}
          >
            Cho phép trình duyệt gửi thông báo
          </button>
        </div>
      ) : null}
    </>
  );
}

interface NoteFieldsProps {
  isPinned: boolean;
  personalRoom: string;
  content: string;
  onPinnedChange: (val: boolean) => void;
  onRoomChange: (val: string) => void;
  onContentChange: (val: string) => void;
}

function NoteFields({
  isPinned,
  personalRoom,
  content,
  onPinnedChange,
  onRoomChange,
  onContentChange,
}: NoteFieldsProps) {
  return (
    <>
      <div className="field-group">
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={isPinned}
            onChange={(event) => onPinnedChange(event.target.checked)}
          />
          <span>Ghim vào &ldquo;Lịch thi của tôi&rdquo; và nhắc ngày thi</span>
        </label>
      </div>
      <div className="field-group">
        <label htmlFor="personal-room-input" className="field-label">
          Phòng thi cụ thể của bạn (tùy chọn)
        </label>
        <input
          id="personal-room-input"
          type="text"
          className="field-input"
          value={personalRoom}
          placeholder="Ví dụ: Tòa G - Phòng 414"
          onChange={(event) => onRoomChange(event.target.value)}
        />
      </div>
      <div className="field-group">
        <label htmlFor="note-content-input" className="field-label">
          Ghi chú cá nhân
        </label>
        <textarea
          id="note-content-input"
          rows={3}
          className="field-textarea"
          value={content}
          placeholder="Ví dụ: Mang bút chì 2B, thẻ sinh viên, máy tính bỏ túi..."
          onChange={(event) => onContentChange(event.target.value)}
        />
      </div>
    </>
  );
}

/**
 * Modal dialog for editing personal exam room, notes, pin state, and day reminders.
 */
export function NoteModal({
  record,
  existingNote,
  notifyEnabled,
  onSave,
  onRemove,
  onEnableNotifications,
  onClose,
}: NoteModalProps) {
  const [isPinned, setIsPinned] = useState(existingNote?.isPinned ?? true);
  const [personalRoom, setPersonalRoom] = useState(existingNote?.personalRoom ?? '');
  const [content, setContent] = useState(existingNote?.content ?? '');
  const [remindDays, setRemindDays] = useState<number[]>(
    existingNote?.remindDaysBefore ?? [3, 1, 0]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave({
      examId: record.id,
      isPinned,
      personalRoom: personalRoom.trim(),
      content: content.trim(),
      remindDaysBefore: remindDays,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form className="modal-panel" onSubmit={handleSubmit}>
        <h2 id="note-modal-title" className="modal-title">
          Note lịch thi: {record.subjectCode}
        </h2>
        <p className="modal-subtitle">
          {record.subjectName} — {record.examDateRaw} ({record.examTimeRaw})
        </p>
        <NoteFields
          isPinned={isPinned}
          personalRoom={personalRoom}
          content={content}
          onPinnedChange={setIsPinned}
          onRoomChange={setPersonalRoom}
          onContentChange={setContent}
        />
        <ReminderSelector
          remindDays={remindDays}
          notifyEnabled={notifyEnabled}
          onToggleDay={(day) => setRemindDays((prev) => toggleDayOption(prev, day))}
          onEnableNotifications={onEnableNotifications}
        />
        <div className="modal-footer">
          {existingNote ? (
            <button
              type="button"
              className="btn btn-danger-ghost"
              onClick={() => {
                onRemove(record.id);
                onClose();
              }}
            >
              Xóa note
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary">
            Lưu ghi chú
          </button>
        </div>
      </form>
    </div>
  );
}
