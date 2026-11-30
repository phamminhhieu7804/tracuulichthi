import type { ExamNote, ExamRecord } from '../types/exam';
import { getCountdownStatus } from '../utils/countdown';

interface ExamCardProps {
  record: ExamRecord;
  note: ExamNote | undefined;
  onOpenNote: (record: ExamRecord) => void;
}

/**
 * Displays complete exam metadata, chronological countdown badge, and personal note preview.
 */
export function ExamCard({ record, note, onOpenNote }: ExamCardProps) {
  const countdown = getCountdownStatus(record.examDateISO);
  const isPinned = Boolean(note?.isPinned);

  return (
    <article className={`exam-card ${countdown.urgency === 'past' ? 'is-past' : ''}`}>
      <div className="exam-card-top">
        <div className="exam-datetime-group">
          <span className={`badge badge-${countdown.urgency}`}>{countdown.label}</span>
          <span className="mono-meta">
            {record.examDateRaw || 'Chưa rõ ngày'}
            {record.examTimeRaw ? ` • ${record.examTimeRaw}` : ''}
          </span>
        </div>

        <button
          type="button"
          className={isPinned ? 'btn btn-secondary' : 'btn btn-ghost'}
          onClick={() => onOpenNote(record)}
        >
          {isPinned ? '★ Đã note' : '+ Note'}
        </button>
      </div>

      <h2 className="exam-heading">
        {record.subjectCode ? (
          <span className="exam-code">{record.subjectCode}</span>
        ) : null}
        <span>{record.subjectName}</span>
      </h2>

      <dl className="exam-details">
        <div className="detail-row">
          <dt>Địa điểm</dt>
          <dd>{record.location || '—'}</dd>
        </div>
        <div className="detail-row">
          <dt>Phòng thi</dt>
          <dd>{record.rooms || '—'}</dd>
        </div>
        <div className="detail-row">
          <dt>Khối thi &amp; Hình thức</dt>
          <dd>{record.blockAndFormat || '—'}</dd>
        </div>
      </dl>

      {note && (note.personalRoom || note.content) ? (
        <div className="note-preview">
          {note.personalRoom ? (
            <div className="note-preview-room">Phòng của tôi: {note.personalRoom}</div>
          ) : null}
          {note.content ? <div>Ghi chú: {note.content}</div> : null}
        </div>
      ) : null}
    </article>
  );
}
