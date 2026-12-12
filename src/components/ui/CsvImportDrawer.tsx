import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  bulkImportSessions,
  type BulkSessionImportResult,
} from '@/api/client';
import type { HallRecord, HallStatus } from '@/api/types';
import {
  downloadSampleCsv,
  parseSessionsCsv,
  type CsvParseResult,
} from '@/utils/sessionCsv';
import { Button } from './Button';
import { Drawer } from './Drawer';
import { StatusPill } from './StatusPill';
import { useToast } from './Toast';

export interface CsvImportDrawerProps {
  open: boolean;
  eventId: string;
  defaultDate: string;
  halls: Array<Pick<HallRecord | HallStatus, 'id' | 'code' | 'name'>>;
  onClose: () => void;
  onImported: (result: BulkSessionImportResult) => Promise<void>;
}

export function CsvImportDrawer({
  open,
  eventId,
  defaultDate,
  halls,
  onClose,
  onImported,
}: CsvImportDrawerProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string>('');
  const [csvText, setCsvText] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const [importing, setImporting] = useState(false);

  const parsed: CsvParseResult | null = useMemo(() => {
    if (!csvText) return null;
    return parseSessionsCsv(csvText, {
      defaultDate,
      existingHalls: halls,
    });
  }, [csvText, defaultDate, halls]);

  const resetState = () => {
    setFileName('');
    setCsvText('');
    setDragActive(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const readFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      showToast('Please select a .csv file');
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void readFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void readFile(file);
  };

  const handleImport = async () => {
    if (!parsed || parsed.validRows.length === 0) return;
    setImporting(true);
    try {
      const result = await bulkImportSessions(
        eventId,
        parsed.validRows.map((row) => ({
          title: row.title,
          hall_id: row.matchedHallId,
          hall_name: row.resolvedHallName,
          category: row.category,
          date: row.date,
          start_time: row.startTime,
          duration_minutes: row.durationMinutes,
          description: row.description,
          participants: row.participants,
        })),
      );
      resetState();
      onClose();
      await onImported(result);
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSample = () => {
    downloadSampleCsv(defaultDate, halls);
    showToast('Downloaded sample.csv');
  };

  return (
    <Drawer
      open={open}
      eyebrow="BULK SCHEDULE IMPORT"
      title="Import sessions from CSV"
      onClose={handleClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!parsed || parsed.validRows.length === 0 || importing}
            onClick={() => void handleImport()}
          >
            {importing
              ? 'Importing...'
              : parsed && parsed.validRows.length > 0
                ? `Import ${parsed.validRows.length} ${
                    parsed.validRows.length === 1 ? 'session' : 'sessions'
                  }`
                : 'Import sessions'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Format & sample.csv card */}
        <div className="bg-sand rounded-lg border border-ink-25 p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="type-eyebrow text-ink-45">CSV TEMPLATE</p>
              <p className="mt-1 text-caption text-ink">
                Upload all sessions for your event in one file instead of adding them one by one.
              </p>
            </div>
          </div>

          <p className="text-caption text-ink-60 leading-[18px]">
            Required columns: <span className="font-medium text-ink">title</span>,{' '}
            <span className="font-medium text-ink">start_time</span> (HH:MM). Optional:{' '}
            <span className="font-medium text-ink">hall</span>,{' '}
            <span className="font-medium text-ink">category</span>,{' '}
            <span className="font-medium text-ink">date</span> (YYYY-MM-DD),{' '}
            <span className="font-medium text-ink">duration_minutes</span>,{' '}
            <span className="font-medium text-ink">description</span>,{' '}
            <span className="font-medium text-ink">participants</span> (semicolon-separated).
          </p>

          <div className="pt-1 flex items-center gap-2">
            <Button
              variant="surface"
              className="h-9 min-h-touch px-3.5 text-caption"
              onClick={handleDownloadSample}
            >
              Download sample.csv
            </Button>
          </div>
        </div>

        {/* File picker / dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`rounded-lg border border-dashed p-5 text-center transition-colors duration-fast ${
            dragActive ? 'border-ink bg-sand-50' : 'border-ink-25 bg-bg'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            aria-label="Upload CSV file"
            onChange={handleFileChange}
            className="sr-only"
          />

          <p className="type-eyebrow text-ink-45">
            {fileName ? 'SELECTED FILE' : 'CHOOSE CSV FILE'}
          </p>
          <p className="mt-1.5 text-body-medium text-ink truncate">
            {fileName || 'Drop a .csv file here or browse from your device'}
          </p>

          <div className="mt-3 flex items-center justify-center gap-2">
            <Button
              variant="secondary"
              className="h-9 min-h-touch px-4 text-caption"
              onClick={() => fileInputRef.current?.click()}
            >
              {fileName ? 'Choose another file' : 'Select .csv file'}
            </Button>
            {fileName && (
              <Button
                variant="ghost"
                className="h-9 min-h-touch px-3 text-caption"
                onClick={resetState}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Parsed results & preview */}
        {parsed && (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-ink-25 bg-sand p-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusPill
                  variant={parsed.validRows.length > 0 ? 'pass' : 'fail'}
                  label={`${parsed.validRows.length} ready`}
                />
                {parsed.errors.length > 0 && (
                  <StatusPill
                    variant="clash"
                    label={`${parsed.errors.length} ${
                      parsed.errors.length === 1 ? 'issue' : 'issues'
                    }`}
                  />
                )}
              </div>
              {parsed.newHallNames.length > 0 && (
                <span className="text-caption text-ink-60">
                  Will create {parsed.newHallNames.length}{' '}
                  {parsed.newHallNames.length === 1 ? 'new hall' : 'new halls'}
                </span>
              )}
            </div>

            {parsed.errors.length > 0 && (
              <div className="rounded-lg border border-ink bg-bg overflow-hidden">
                <div className="px-3.5 py-2 border-b border-ink-15 bg-sand-50 type-eyebrow text-ink-45">
                  ROWS SKIPPED ({parsed.errors.length})
                </div>
                <div className="max-h-[160px] overflow-y-auto divide-y divide-ink-15">
                  {parsed.errors.map((err) => (
                    <div key={`${err.rowNumber}-${err.message}`} className="px-3.5 py-2.5">
                      <p className="text-caption font-medium text-ink">
                        Row {err.rowNumber}
                        {err.title ? ` · ${err.title}` : ''}
                      </p>
                      <p className="text-caption text-ink-60">{err.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {parsed.validRows.length > 0 && (
              <div className="rounded-lg border border-ink-25 bg-bg overflow-hidden">
                <div className="px-3.5 py-2 border-b border-ink-25 bg-sand-50 type-eyebrow text-ink-45 flex items-center justify-between">
                  <span>PREVIEW ({parsed.validRows.length})</span>
                  <span>HALL & LENGTH</span>
                </div>
                <div className="max-h-[260px] overflow-y-auto divide-y divide-ink-15">
                  {parsed.validRows.map((row) => (
                    <div
                      key={`${row.rowNumber}-${row.title}`}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-body-medium text-ink truncate">
                          <span className="tabular-nums text-ink-60 mr-2">
                            {row.startTime}
                          </span>
                          {row.title}
                        </p>
                        <p className="text-caption text-ink-60 truncate tabular-nums">
                          {row.date} · {row.category}
                          {row.participants.length > 0
                            ? ` · ${row.participants.length} invited`
                            : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {row.willCreateHall && (
                          <StatusPill variant="changed" label="New hall" />
                        )}
                        <span className="text-caption text-ink-60 tabular-nums">
                          {row.resolvedHallName} · {row.durationMinutes}m
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}
